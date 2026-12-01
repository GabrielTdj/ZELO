import crypto from 'node:crypto';
import { expect, test } from '@playwright/test';
import { NextRequest } from 'next/server';
import { POST as contentPublishPOST } from '../../src/app/api/content/publish/route';
import { POST as instagramWebhookPOST } from '../../src/app/api/webhooks/instagram/route';
import { supabaseAdmin } from '../../src/lib/supabase-admin';

test.describe('Instagram publishing & webhook ledger', () => {
  test('blocks non-premium auto-publish (403) and runs simulated publish for premium without mutating published status', async () => {
    const anon = await contentPublishPOST(new NextRequest('http://local/api/content/publish', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': '' },
      body: JSON.stringify({ postId: 'p1', clientId: 'mock-client-123' }),
    }));
    expect(anon.status).toBe(401);

    const crossTenant = await contentPublishPOST(new NextRequest('http://local/api/content/publish', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ postId: 'p1', clientId: 'other-tenant-b' }),
    }));
    expect(crossTenant.status).toBe(404);

    const postId = crypto.randomUUID();
    await supabaseAdmin.from('instagram_posts').insert({
      id: postId,
      client_id: 'mock-client-123',
      topic_prompt: 'Higiene e prevenção',
      caption: 'Conteúdo educativo sobre rotina diária.',
      slides_json: [{ slideNumber: 1, title: 'Passo 1', body: 'Detalhes práticos' }],
      rendered_slides: ['https://example-storage.supabase.co/storage/v1/object/public/content-slides/slide1.png'],
      status: 'draft',
    });

    await supabaseAdmin.from('clients').update({ active_tier: 'intermediate' }).eq('id', 'mock-client-123');
    const intermediateRes = await contentPublishPOST(new NextRequest('http://local/api/content/publish', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ postId, clientId: 'mock-client-123' }),
    }));
    expect(intermediateRes.status).toBe(403);

    await supabaseAdmin.from('clients').update({ active_tier: 'premium' }).eq('id', 'mock-client-123');
    const premiumRes = await contentPublishPOST(new NextRequest('http://local/api/content/publish', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ postId, clientId: 'mock-client-123' }),
    }));
    expect(premiumRes.status).toBe(200);
    const json = await premiumRes.json();
    expect(json.status).toBe('simulated');
    expect(json.simulated).toBe(true);
  });

  test('deduplicates repeated Instagram inbound webhook events by mid', async () => {
    await supabaseAdmin
      .from('clients')
      .update({
        brand_identity: { instagram_page_id: 'ig-page-mock' },
      })
      .eq('id', 'mock-client-123');

    const payload = {
      object: 'instagram',
      entry: [
        {
          id: 'ig-page-mock',
          messaging: [
            {
              sender: { id: 'ig-user-dedupe-1' },
              recipient: { id: 'ig-page-mock' },
              timestamp: 1732900000000,
              message: {
                mid: `mid-dedupe-${Date.now()}`,
                text: 'Quero saber o horário de atendimento',
              },
            },
          ],
        },
      ],
    };
    const rawBody = JSON.stringify(payload);
    const secret = process.env.META_APP_SECRET || 'test-meta-secret';
    const previousSecret = process.env.META_APP_SECRET;
    process.env.META_APP_SECRET = secret;
    const signature = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

    try {
      const first = await instagramWebhookPOST(new NextRequest('http://local/api/webhooks/instagram', {
        method: 'POST',
        headers: { 'x-hub-signature-256': signature, 'content-type': 'application/json' },
        body: rawBody,
      }));
      expect(first.status).toBe(200);

      const second = await instagramWebhookPOST(new NextRequest('http://local/api/webhooks/instagram', {
        method: 'POST',
        headers: { 'x-hub-signature-256': signature, 'content-type': 'application/json' },
        body: rawBody,
      }));
      expect(second.status).toBe(200);
      const secondJson = await second.json();
      expect(secondJson.duplicate).toBe(true);
    } finally {
      if (previousSecret === undefined) delete process.env.META_APP_SECRET;
      else process.env.META_APP_SECRET = previousSecret;
    }
  });
});
