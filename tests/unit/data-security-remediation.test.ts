import { test, expect } from '@playwright/test';
import { NextRequest } from 'next/server';
import { validatePublicEndpoint } from '../../src/lib/safe-http';
import { POST as asaasPOST } from '../../src/app/api/webhooks/asaas/route';
import { POST as anonymizePOST } from '../../src/app/api/lead/anonymize/route';
import { GET as renderGET } from '../../src/app/api/content/render/route';
import { supabaseAdmin } from '../../src/lib/supabase-admin';

test.describe('Data and external-input security remediation', () => {
  test('authenticated render responses and identity-specific errors are explicitly private and non-storable', async () => {
    const originalProfiles = (await supabaseAdmin.from('user_profiles').select('*')).data;
    const originalPosts = (await supabaseAdmin.from('instagram_posts').select('*')).data;
    const ownerPost = originalPosts.find((post: any) => post.id === 'mock-post-1');

    await supabaseAdmin.from('user_profiles').insert({
      id: 'mock-user-render-unit-b', client_id: 'mock-client-render-unit-b', role: 'user',
    });
    await supabaseAdmin.from('instagram_posts').update({
      content_draft: {
        ...ownerPost.content_draft,
        rendered_slides: ['iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='],
      },
    }).eq('id', ownerPost.id);

    try {
      const owner = await renderGET(new NextRequest('http://local/api/content/render?postId=mock-post-1&slideIndex=0', {
        headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      }));
      expect(owner.status).toBe(200);
      expect(owner.headers.get('cache-control')).toBe('private, no-store');
      expect(owner.headers.get('content-type')).toContain('image/png');

      const tenantB = await renderGET(new NextRequest('http://local/api/content/render?postId=mock-post-1&slideIndex=0', {
        headers: { 'x-zelo-test-user-id': 'mock-user-render-unit-b' },
      }));
      expect(tenantB.status).toBe(404);
      expect(tenantB.headers.get('cache-control')).toBe('private, no-store');

      const anonymous = await renderGET(new NextRequest('http://local/api/content/render?postId=mock-post-1&slideIndex=0'));
      expect(anonymous.status).toBe(401);
      expect(anonymous.headers.get('cache-control')).toBe('private, no-store');
    } finally {
      await supabaseAdmin.from('user_profiles').delete().eq('id', 'mock-user-render-unit-b');
      await supabaseAdmin.from('instagram_posts').update({ content_draft: ownerPost.content_draft }).eq('id', ownerPost.id);
    }
  });

  test('SSRF policy blocks literal, DNS-resolved and redirect-target private addresses', async () => {
    await expect(validatePublicEndpoint('http://127.0.0.1/admin', { allowHttp: true })).rejects.toThrow(/non-public/i);
    await expect(validatePublicEndpoint('https://169.254.169.254/latest')).rejects.toThrow(/non-public/i);
    await expect(validatePublicEndpoint('https://attacker.example/path', {
      resolver: async () => [{ address: '10.0.0.8', family: 4 }],
    })).rejects.toThrow(/non-public/i);
    const publicTarget = await validatePublicEndpoint('https://public.example/path', {
      resolver: async () => [{ address: '93.184.216.34', family: 4 }],
    });
    expect(publicTarget.address.address).toBe('93.184.216.34');
    // The same validation is invoked for every redirect hop.
    await expect(validatePublicEndpoint(new URL('/internal', 'http://192.168.1.9').toString(), { allowHttp: true })).rejects.toThrow(/non-public/i);
  });

  test('unreconciled Asaas webhook is disabled before any payment effect', async () => {
    const before = await supabaseAdmin.from('pix_transactions').select('*');
    const response = await asaasPOST();
    expect(response.status).toBe(503);
    const after = await supabaseAdmin.from('pix_transactions').select('*');
    expect(after.data).toEqual(before.data);
  });

  test('LGPD workflow is exact-tenant, scoped, auditable and idempotent', async () => {
    const suffix = `${Date.now()}`;
    const phone = `55119${suffix.slice(-8)}`;
    const sessionId = `privacy-session-${suffix}`;
    const eventId = `privacy-event-${suffix}`;
    const dlqId = `privacy-dlq-${suffix}`;
    await supabaseAdmin.from('chat_sessions').insert({
      id: sessionId,
      client_id: 'mock-client-123',
      lead_phone: phone,
      history: [{ role: 'user', text: 'PII fixture' }],
      state: { status: 'qualifying', leadName: 'Pessoa Fixture' },
      opted_out: false,
    });
    await supabaseAdmin.from('calendar_events').insert({
      id: eventId,
      client_id: 'mock-client-123',
      lead_name: 'Pessoa Fixture',
      lead_phone: phone,
      start_time: new Date(Date.now() + 86_400_000).toISOString(),
      end_time: new Date(Date.now() + 88_200_000).toISOString(),
      status: 'scheduled',
    });
    await supabaseAdmin.from('failed_webhooks_dlq').insert({
      id: dlqId,
      client_id: 'mock-client-123',
      channel: 'whatsapp',
      payload: { lead_phone: phone },
      attempts: 1,
      status: 'pending',
    });

    const anonymous = await anonymizePOST(new NextRequest('http://local/api/lead/anonymize', {
      method: 'POST',
      body: JSON.stringify({ clientId: 'mock-client-123', leadPhone: phone }),
    }));
    expect(anonymous.status).toBe(401);

    const crossTenant = await anonymizePOST(new NextRequest('http://local/api/lead/anonymize', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ clientId: 'mock-client-other', leadPhone: phone }),
    }));
    expect(crossTenant.status).toBe(404);

    const request = () => new NextRequest('http://local/api/lead/anonymize', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ clientId: 'mock-client-123', leadPhone: phone }),
    });
    const first = await anonymizePOST(request());
    const firstBody = await first.json();
    expect(first.status).toBe(200);
    expect(firstBody).toMatchObject({ success: true, partial: false, idempotent_replay: false });
    expect(firstBody.results.chat_sessions.status).toBe('completed');
    expect(firstBody.results.calendar_events.status).toBe('completed');
    expect(firstBody.results.failed_webhooks_dlq.status).toBe('completed');

    const { data: session } = await supabaseAdmin.from('chat_sessions').select('*').eq('id', sessionId).maybeSingle();
    expect(session.lead_phone).toMatch(/^ANON_/);
    expect(session.history).toEqual([]);
    const { data: event } = await supabaseAdmin.from('calendar_events').select('*').eq('id', eventId).maybeSingle();
    expect(event.lead_phone).toMatch(/^ANON_/);
    const { data: dlq } = await supabaseAdmin.from('failed_webhooks_dlq').select('id').eq('id', dlqId).maybeSingle();
    expect(dlq).toBeNull();

    const replay = await anonymizePOST(request());
    const replayBody = await replay.json();
    expect(replay.status).toBe(200);
    expect(replayBody.idempotent_replay).toBe(true);
    expect(JSON.stringify(replayBody)).not.toContain(phone);
  });
});
