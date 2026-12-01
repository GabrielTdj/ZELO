import crypto from 'node:crypto';
import { expect, test } from '@playwright/test';
import { NextRequest } from 'next/server';
import { GET as dlqGET, POST as dlqPOST } from '../../src/app/api/admin/dlq/route';
import { supabaseAdmin } from '../../src/lib/supabase-admin';

test.describe('Admin DLQ manual reconciliation boundaries', () => {
  test('enforces auth, admin role, cross-tenant isolation, and forbids auto-replay', async () => {
    const anon = await dlqGET(new NextRequest('http://local/api/admin/dlq?clientId=mock-client-123', {
      headers: { 'x-zelo-test-user-id': '' },
    }));
    expect(anon.status).toBe(401);

    const owner = await dlqGET(new NextRequest('http://local/api/admin/dlq?clientId=mock-client-123', {
      headers: { 'x-zelo-test-user-id': 'mock-user-google' },
    }));
    expect(owner.status).toBe(403);

    const crossTenant = await dlqGET(new NextRequest('http://local/api/admin/dlq?clientId=other-tenant-b', {
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
    }));
    expect(crossTenant.status).toBe(404);

    const dlqId = crypto.randomUUID();
    await supabaseAdmin.from('failed_webhooks_dlq').insert({
      id: dlqId,
      client_id: 'mock-client-123',
      channel: 'mercadopago',
      payload: { payment_id: 'mp-123' },
      attempts: 1,
      last_error: 'Signature timeout',
      status: 'pending',
    });

    const replayBlocked = await dlqPOST(new NextRequest('http://local/api/admin/dlq', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ clientId: 'mock-client-123', id: dlqId, decision: 'retried' }),
    }));
    expect(replayBlocked.status).toBe(400);

    const manualClose = await dlqPOST(new NextRequest('http://local/api/admin/dlq', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({
        clientId: 'mock-client-123',
        id: dlqId,
        decision: 'abandoned',
        note: 'Verificado manualmente no dashboard Mercado Pago',
      }),
    }));
    expect(manualClose.status).toBe(200);
    const json = await manualClose.json();
    expect(json.item.status).toBe('abandoned');
    expect(json.replayed).toBe(false);
  });
});
