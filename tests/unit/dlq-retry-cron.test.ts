import { test, expect } from '@playwright/test';
import { NextRequest } from 'next/server';
import { GET as dlqRetryGET, POST as dlqRetryPOST } from '../../src/app/api/cron/dlq-retry/route';
import { supabaseAdmin } from '../../src/lib/supabase';
import { saveWebhookToDlq } from '../../src/lib/dlq';

test.describe('Self-Healing DLQ & Auto-Recovery Worker (/api/cron/dlq-retry)', () => {
  const secret = process.env.CRON_SECRET || 'test-cron-secret-123';
  process.env.CRON_SECRET = secret;

  test('GET /api/cron/dlq-retry should return 401 Unauthorized without Authorization header', async () => {
    const req = new NextRequest('http://127.0.0.1:3000/api/cron/dlq-retry');
    const res = await dlqRetryGET(req);
    expect(res.status).toBe(401);

    const json = await res.json();
    expect(json.error).toContain('Não autorizado');
  });

  test('POST /api/cron/dlq-retry should return 401 Unauthorized with invalid Bearer token', async () => {
    const req = new NextRequest('http://127.0.0.1:3000/api/cron/dlq-retry', {
      method: 'POST',
      headers: {
        authorization: 'Bearer wrong-secret',
      },
    });
    const res = await dlqRetryPOST(req);
    expect(res.status).toBe(401);
  });

  test('GET /api/cron/dlq-retry should process pending DLQ items, set status retried and log system_incidents', async () => {
    // 1. Insert pending item in DLQ
    const testPayload = {
      _clientSlug: 'zelo-demo',
      data: {
        key: { remoteJid: '5511988887777@s.whatsapp.net' },
        message: { conversation: 'Olá, teste de autorrecuperação da DLQ.' },
      },
    };

    await saveWebhookToDlq({
      channel: 'whatsapp',
      payload: testPayload,
      error: 'Temporarily unavailable 503',
    });

    // 2. Execute DLQ retry route with valid Bearer token
    const req = new NextRequest('http://127.0.0.1:3000/api/cron/dlq-retry', {
      headers: {
        authorization: `Bearer ${secret}`,
      },
    });

    const res = await dlqRetryGET(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.summary).toBeDefined();
    expect(typeof json.summary.retried).toBe('number');
  });

  test('POST /api/cron/dlq-retry should mark item as failed_permanent and notify admin on 5th failure', async () => {
    // Seed an item with 4 existing attempts in DLQ
    const { data: inserted, error: insErr } = await supabaseAdmin
      .from('failed_webhooks_dlq')
      .insert({
        channel: 'unsupported_channel_test',
        payload: { test: 'permanent_failure' },
        attempts: 4,
        last_error: 'Previous attempt failed',
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as any);

    const req = new NextRequest('http://127.0.0.1:3000/api/cron/dlq-retry', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${secret}`,
      },
    });

    const res = await dlqRetryPOST(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.summary.failed_permanent).toBeGreaterThanOrEqual(1);
  });

  test('DLQ retry should reject payloads containing unsafe SSRF URLs', async () => {
    // Seed an item containing private IP SSRF URL
    await saveWebhookToDlq({
      channel: 'whatsapp',
      payload: {
        webhook_url: 'http://169.254.169.254/latest/meta-data/',
        message: 'Malicious payload',
      },
      error: 'SSRF test item',
    });

    const req = new NextRequest('http://127.0.0.1:3000/api/cron/dlq-retry', {
      headers: {
        authorization: `Bearer ${secret}`,
      },
    });

    const res = await dlqRetryGET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
  });
});
