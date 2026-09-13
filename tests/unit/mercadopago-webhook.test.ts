import { expect, test } from '@playwright/test';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextRequest } from 'next/server';
import { POST } from '../../src/app/api/webhooks/mercadopago/route';
import { processPaymentApproved } from '../../src/lib/fiscal-subscription-agent';
import {
  buildPaymentEventKey,
  claimMercadoPagoEvent,
  fetchMercadoPagoPayment,
  parseCheckoutIntentReference,
  validateMercadoPagoSignature,
} from '../../src/lib/mercadopago';

const secret = 'mp_webhook_test_secret';
const dataId = '99887766';
const requestId = 'request-123';
const nowMs = Date.UTC(2026, 7, 20, 12, 0, 0);
const ts = String(Math.floor(nowMs / 1000));

function signatureFor(id = dataId, timestamp = ts): string {
  const manifest = `id:${id};request-id:${requestId};ts:${timestamp};`;
  const v1 = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  return `ts=${timestamp},v1=${v1}`;
}

test.describe('Mercado Pago contract fixtures and negative controls', () => {
  test('validates the documented manifest in constant-time compatible format', () => {
    expect(validateMercadoPagoSignature({
      xSignature: signatureFor(),
      xRequestId: requestId,
      dataId,
      secret,
      nowMs,
    })).toEqual({ valid: true, timestampMs: nowMs });
  });

  test('rejects missing, altered, and stale signatures', () => {
    expect(validateMercadoPagoSignature({ xSignature: null, xRequestId: requestId, dataId, secret, nowMs })).toEqual({
      valid: false,
      reason: 'missing_component',
    });
    expect(validateMercadoPagoSignature({
      xSignature: signatureFor(),
      xRequestId: 'altered-request',
      dataId,
      secret,
      nowMs,
    })).toEqual({ valid: false, reason: 'mismatch' });

    const oldTs = String(Math.floor((nowMs - 10 * 60_000) / 1000));
    expect(validateMercadoPagoSignature({
      xSignature: signatureFor(dataId, oldTs),
      xRequestId: requestId,
      dataId,
      secret,
      nowMs,
    })).toEqual({ valid: false, reason: 'stale' });
  });

  test('reconciles status, amount, currency and opaque reference from the provider fixture', async () => {
    const intentId = '75c42045-013a-4f25-9a46-51d5c3ec3783';
    let observedUrl = '';
    let observedAuthorization = '';
    const fixtureFetch: typeof fetch = async (input, init) => {
      observedUrl = String(input);
      observedAuthorization = String((init?.headers as Record<string, string>).Authorization);
      return new Response(JSON.stringify({
        id: Number(dataId),
        status: 'approved',
        status_detail: 'accredited',
        transaction_amount: 399,
        currency_id: 'BRL',
        external_reference: `zelo:${intentId}`,
        payer: { email: 'payer@example.test', first_name: 'Local', last_name: 'Fixture' },
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    };

    const payment = await fetchMercadoPagoPayment(dataId, 'APP_USR_local_fixture', fixtureFetch);
    expect(observedUrl).toBe(`https://api.mercadopago.com/v1/payments/${dataId}`);
    expect(observedAuthorization).toBe('Bearer APP_USR_local_fixture');
    expect(payment.status).toBe('approved');
    expect(payment.transactionAmount).toBe(399);
    expect(parseCheckoutIntentReference(payment.externalReference)).toBe(intentId);
    expect(buildPaymentEventKey(payment)).toBe(`payment:${dataId}:approved`);
  });

  test('rejects provider responses with a different payment ID or invalid amount', async () => {
    const invalidFetch: typeof fetch = async () => new Response(JSON.stringify({
      id: 123,
      status: 'approved',
      transaction_amount: -1,
      currency_id: 'BRL',
      external_reference: 'untrusted',
    }), { status: 200 });
    await expect(fetchMercadoPagoPayment(dataId, 'APP_USR_local_fixture', invalidFetch))
      .rejects.toThrow('semantic validation');
  });

  test('legacy shared-secret headers and forged body status cannot authorize the route', async () => {
    const originalSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
    process.env.MERCADOPAGO_WEBHOOK_SECRET = secret;
    try {
      const request = new NextRequest('http://127.0.0.1:3015/api/webhooks/mercadopago', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-mp-secret': secret },
        body: JSON.stringify({ type: 'payment', status: 'approved', data: { id: dataId } }),
      });
      const response = await POST(request);
      expect(response.status).toBe(401);
    } finally {
      process.env.MERCADOPAGO_WEBHOOK_SECRET = originalSecret;
    }
  });

  test('payment processing rejects a missing authorized client before any fallback', async () => {
    await expect(processPaymentApproved({
      paymentId: dataId,
      tier: 'premium',
      amount: 799,
      currency: 'BRL',
      status: 'approved',
    })).rejects.toThrow('no authorized client');
  });

  test('local migration has unique idempotency and removes global-row owner access', () => {
    const migrationPath = path.join(process.cwd(), 'supabase', 'migrations', '20260820_payment_integrity_and_global_rls.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');
    expect(sql).toContain('UNIQUE (provider, event_key)');
    expect(sql).not.toMatch(/client_id\s+IS\s+NULL\s+OR/i);
    expect(sql).toContain('client_id = private.get_user_client_id(auth.uid())');
    const bootstrapSql = fs.readFileSync(path.join(process.cwd(), 'schema.sql'), 'utf8');
    expect(bootstrapSql).not.toMatch(/client_id\s+IS\s+NULL\s+OR/i);
  });

  test('the route claim algorithm permits one effect for a repeated event', async () => {
    let record: { id: string; status: string } | null = null;
    let effectCount = 0;
    const dependencies = {
      find: async () => record,
      create: async () => {
        record = { id: 'event-1', status: 'processing' };
        return record;
      },
    };

    const first = await claimMercadoPagoEvent(dependencies);
    if (first.claimed) {
      effectCount += 1;
      record = { ...first.record, status: 'completed' };
    }
    const second = await claimMercadoPagoEvent(dependencies);
    if (second.claimed) effectCount += 1;

    expect(effectCount).toBe(1);
    expect(second).toMatchObject({ claimed: false, disposition: 'duplicate' });
  });
});
