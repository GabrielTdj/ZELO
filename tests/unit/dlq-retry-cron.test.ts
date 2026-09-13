import { test, expect } from '@playwright/test';
import { NextRequest } from 'next/server';
import { GET as dlqRetryGET, POST as dlqRetryPOST } from '../../src/app/api/cron/dlq-retry/route';
import { supabaseAdmin } from '../../src/lib/supabase-admin';
import { saveWebhookToDlq } from '../../src/lib/dlq';

test.describe('DLQ manual-reconciliation boundary', () => {
  const secret = process.env.CRON_SECRET || 'test-cron-secret-123';
  process.env.CRON_SECRET = secret;

  test('rejects missing and invalid cron authentication', async () => {
    expect((await dlqRetryGET(new NextRequest('http://local/api/cron/dlq-retry'))).status).toBe(401);
    expect((await dlqRetryPOST(new NextRequest('http://local/api/cron/dlq-retry', {
      method: 'POST',
      headers: { authorization: 'Bearer wrong-secret' },
    }))).status).toBe(401);
  });

  test('inspects pending items without replaying or mutating them', async () => {
    await saveWebhookToDlq({
      clientId: 'mock-client-123',
      channel: 'whatsapp',
      payload: { data: { message: { conversation: 'fixture' } } },
      error: 'Provider timeout fixture',
    });
    const { data: before } = await supabaseAdmin.from('failed_webhooks_dlq').select('*').eq('status', 'pending');
    const response = await dlqRetryGET(new NextRequest('http://local/api/cron/dlq-retry', {
      headers: { authorization: `Bearer ${secret}` },
    }));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body).toMatchObject({ success: true, action: 'manual_reconciliation_required' });
    expect(body.summary.retried).toBe(0);
    expect(body.summary.requires_manual_reconciliation).toBeGreaterThan(0);
    const { data: after } = await supabaseAdmin.from('failed_webhooks_dlq').select('*').eq('status', 'pending');
    expect(after).toEqual(before);
  });
});
