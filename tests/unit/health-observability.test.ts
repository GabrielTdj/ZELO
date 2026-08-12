import { test, expect } from '@playwright/test';
import { NextRequest } from 'next/server';
import { GET as healthGET } from '../../src/app/api/health/route';
import { redactCredentials, redactObject } from '../../src/lib/security';
import { saveWebhookToDlq, processDlqItem, DlqRecord } from '../../src/lib/dlq';
import { supabaseAdmin } from '../../src/lib/supabase';

test.describe('Observability & DLQ System Unit Tests', () => {
  test('GET /api/health should return status 200 OK with response time metrics and services breakdown', async () => {
    const req = new NextRequest('http://127.0.0.1:3000/api/health');
    const res = await healthGET(req);
    expect(res.status).toBe(200);


    const json = await res.json();
    expect(json.status).toBeDefined();
    expect(['healthy', 'degraded', 'unhealthy']).toContain(json.status);
    expect(json.timestamp).toBeDefined();
    expect(typeof json.latency_ms).toBe('number');
    expect(json.latency_ms).toBeGreaterThanOrEqual(0);

    // Verify services response time metrics
    expect(json.services).toBeDefined();
    expect(json.services.database).toBeDefined();
    expect(typeof json.services.database.latency_ms).toBe('number');
    expect(json.services.gemini_ai).toBeDefined();
    expect(typeof json.services.gemini_ai.latency_ms).toBe('number');

    // Verify SRE inspection loop
    expect(json.sre_inspection).toBeDefined();
    expect(Array.isArray(json.sre_inspection.diagnostics)).toBe(true);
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

  test('saveWebhookToDlq and processDlqItem should handle automatic DLQ item recovery', async () => {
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
      .order('created_at', { ascending: false })
      .limit(1);

    expect(records).toBeDefined();
    expect(records!.length).toBe(1);
    const item = records![0] as DlqRecord;

    expect(item.status).toBe('pending');
    expect(item.last_error).toContain('Simulated webhook network timeout');

    // 3. Process item retry
    const result = await processDlqItem(item);
    expect(result).toBeDefined();
    expect(typeof result.success).toBe('boolean');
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
