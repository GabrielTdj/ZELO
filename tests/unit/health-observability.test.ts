import { test, expect } from '@playwright/test';
import { NextRequest } from 'next/server';
import { GET as healthGET } from '../../src/app/api/health/route';
import { redactCredentials, redactObject } from '../../src/lib/security';
import { saveWebhookToDlq, processDlqItem, DlqRecord } from '../../src/lib/dlq';
import { supabaseAdmin } from '../../src/lib/supabase-admin';

test.describe('Observability & DLQ System Unit Tests', () => {
  test('GET /api/health is shallow and cannot trigger provider, database or SRE effects', async () => {
    const req = new NextRequest('http://127.0.0.1:3000/api/health');
    const res = await healthGET(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.status).toBe('ok');
    expect(json.check).toBe('shallow');
    expect(json.external_dependencies).toBe('not_checked');
    expect(json.timestamp).toBeDefined();
    expect(json.services).toBeUndefined();
    expect(json.sre_inspection).toBeUndefined();
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  test('redactCredentials should sanitize sensitive API keys, Bearer tokens, and secrets from logs', () => {
    const rawSecret = 'AIzaSyA1234567890abcdef_secret_key';
    process.env.GEMINI_API_KEY = rawSecret;

    const logText = `Failed to call Gemini API with key ${rawSecret} and Authorization: Bearer eyJhbGciOiJIUzI1Ni... secret=my_super_secret_token`;
    const sanitized = redactCredentials(logText);

    expect(sanitized).not.toContain(rawSecret);
    expect(sanitized).not.toContain('Bearer eyJhbGciOiJIUzI1Ni...');
    expect(sanitized).toContain('[REDACTED]');
  });

  test('redactObject should recursively sanitize error objects and dictionaries', () => {
    const errorObj = {
      message: 'Failed connection with Bearer super_secret_jwt_token_12345',
      api_key: 'secret_value_9999',
      details: {
        token: 'secret_token_val',
        user: 'admin',
      },
    };

    const sanitized = redactObject(errorObj);
    expect(sanitized.api_key).toBe('[REDACTED]');
    expect(sanitized.details.token).toBe('[REDACTED]');
    expect(sanitized.details.user).toBe('admin');
    expect(sanitized.message).toContain('[REDACTED]');
  });

  test('saveWebhookToDlq quarantines the item and high-risk replay requires manual reconciliation', async () => {
    // 1. Insert failed item into failed_webhooks_dlq
    const testPayload = {
      _clientSlug: 'zelo-demo',
      data: {
        key: { remoteJid: '5511999998888@s.whatsapp.net' },
        message: { conversation: 'Olá, gostaria de agendar uma consulta.' },
      },
    };

    await saveWebhookToDlq({
      channel: 'whatsapp',
      payload: testPayload,
      error: 'Simulated webhook network timeout',
    });

    // 2. Fetch created item from Supabase mock database
    const { data: records } = await supabaseAdmin
      .from('failed_webhooks_dlq')
      .select('*')
      .eq('channel', 'whatsapp')
      .eq('last_error', 'Simulated webhook network timeout');

    expect(records).toBeDefined();
    expect(records!.length).toBeGreaterThanOrEqual(1);
    const item = records![records!.length - 1] as DlqRecord;

    expect(item.status).toBe('pending');
    expect(item.last_error).toContain('Simulated webhook network timeout');

    // 3. Automatic replay must remain blocked.
    const result = await processDlqItem(item);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/manual|never replayed/i);
  });

  test('processDlqItem should safely return error for unknown channels without throwing', async () => {
    const unknownItem: DlqRecord = {
      id: 'unknown-item-1',
      channel: 'unsupported_custom_channel',
      payload: {},
      attempts: 1,
      status: 'pending',
    };

    const result = await processDlqItem(unknownItem);
    expect(result.success).toBe(false);
    expect(result.error).toContain('Canal de webhook desconhecido');
  });
});
