import { expect, test } from '@playwright/test';
import crypto from 'crypto';

const mercadoPagoWebhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
if (!mercadoPagoWebhookSecret) {
  throw new Error('The isolated E2E environment must configure MERCADOPAGO_WEBHOOK_SECRET.');
}

test.describe('Phase 2 payment integrity without provider network', () => {
  test('browser credential testing is fail-closed and never calls a provider', async ({ request }) => {
    const response = await request.post('/api/payment/test', {
      data: { gateway: 'mercadopago', apiKey: 'must-not-be-used' },
    });
    expect(response.status()).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      status: 'manual_review',
    });
  });

  test('checkout rejects unknown addons and persists an opaque simulated intent', async ({ request }) => {
    const invalid = await request.post('/api/checkout/mercadopago', {
      data: { clientId: 'mock-client-123', planTier: 'basic', addons: ['not-a-real-addon'] },
    });
    expect(invalid.status()).toBe(400);

    const response = await request.post('/api/checkout/mercadopago', {
      data: { clientId: 'mock-client-123', planTier: 'basic', currency: 'USD', addons: [] },
    });
    expect(response.status()).toBe(200);
    const checkout = await response.json();
    expect(checkout.status).toBe('simulated');
    expect(checkout.provider).toBe('mock');
    expect(checkout.currency).toBe('BRL');
    expect(checkout.amount).toBe(199);
    expect(checkout.checkoutIntentId).toMatch(/^[0-9a-f-]{36}$/i);

    const intentsResponse = await request.get('/api/mock-db?table=payment_checkout_intents');
    const intents = (await intentsResponse.json()).data as Array<Record<string, unknown>>;
    const intent = intents.find((row) => row.id === checkout.checkoutIntentId);
    expect(intent).toMatchObject({
      client_id: 'mock-client-123',
      plan_tier: 'basic',
      expected_amount: 199,
      currency: 'BRL',
      status: 'simulated',
    });
  });

  test('a signed forged approval cannot change plan without provider reconciliation', async ({ request }) => {
    const clientsBeforeResponse = await request.get('/api/mock-db?table=clients');
    const clientsBefore = (await clientsBeforeResponse.json()).data as Array<Record<string, unknown>>;
    const tierBefore = clientsBefore.find((client) => client.id === 'mock-client-123')?.active_tier;

    const dataId = '99887766';
    const requestId = 'e2e-request-1';
    const ts = String(Math.floor(Date.now() / 1000));
    const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
    const v1 = crypto.createHmac('sha256', mercadoPagoWebhookSecret).update(manifest).digest('hex');
    const response = await request.post(`/api/webhooks/mercadopago?data.id=${dataId}`, {
      headers: {
        'x-request-id': requestId,
        'x-signature': `ts=${ts},v1=${v1}`,
      },
      data: {
        type: 'payment',
        data: { id: dataId },
        status: 'approved',
        transaction_amount: 1,
        metadata: { client_id: 'mock-client-123', tier: 'premium' },
      },
    });
    expect(response.status()).toBe(502);

    const clientsAfterResponse = await request.get('/api/mock-db?table=clients');
    const clientsAfter = (await clientsAfterResponse.json()).data as Array<Record<string, unknown>>;
    expect(clientsAfter.find((client) => client.id === 'mock-client-123')?.active_tier).toBe(tierBefore);
  });
});
