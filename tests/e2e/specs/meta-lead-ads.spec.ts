import { test, expect } from '@playwright/test';
import crypto from 'crypto';

const leadPhone = '5511988887777';
const verifyToken = process.env.META_VERIFY_TOKEN || 'zelo_meta_verify_token';
const metaAppSecret = process.env.META_APP_SECRET || '';

test.describe('Meta Lead Ads Webhook Integration', () => {
  test.describe.configure({ mode: 'serial' });

  test('Test 1.1: Webhook GET challenge verification with valid verify_token', async ({ request }) => {
    const challenge = 'challenge_code_123456';
    const res = await request.get(`/api/webhooks/meta-lead-ads?hub.mode=subscribe&hub.verify_token=${verifyToken}&hub.challenge=${challenge}`);

    expect(res.status()).toBe(200);
    const text = await res.text();
    expect(text).toBe(challenge);
  });

  test('Test 1.2: Webhook GET challenge verification rejection with invalid verify_token', async ({ request }) => {
    const res = await request.get(`/api/webhooks/meta-lead-ads?hub.mode=subscribe&hub.verify_token=invalid_token_xyz&hub.challenge=123`);

    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });

  test('Test 2.1: Webhook POST receives instant form payload and triggers AI WhatsApp message', async ({ request }) => {
    const payload = {
      object: 'page',
      entry: [
        {
          id: 'page_meta_123',
          time: Math.floor(Date.now() / 1000),
          changes: [
            {
              field: 'leadgen',
              value: {
                ad_id: 'ad_998877',
                form_id: 'form_112233',
                leadgen_id: 'leadgen_445566',
                page_id: 'page_meta_123',
                field_data: [
                  { name: 'full_name', values: ['Mariana Costa'] },
                  { name: 'phone_number', values: ['+55 11 98888-7777'] },
                  { name: 'email', values: ['mariana@example.com'] },
                  { name: 'utm_source', values: ['instagram_ads'] },
                  { name: 'utm_medium', values: ['cpc'] },
                  { name: 'utm_campaign', values: ['campanha_inverno'] }
                ]
              }
            }
          ]
        }
      ]
    };

    const rawBody = JSON.stringify(payload);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (metaAppSecret) {
      const hmac = crypto.createHmac('sha256', metaAppSecret);
      hmac.update(rawBody);
      headers['x-hub-signature-256'] = `sha256=${hmac.digest('hex')}`;
    }

    const startTime = Date.now();
    const res = await request.post('/api/webhooks/meta-lead-ads', {
      data: payload,
      headers,
    });

    const duration = (Date.now() - startTime) / 1000;
    expect(duration).toBeLessThan(10); // SLA < 10s requirement

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.lead_phone).toBe(leadPhone);
    expect(body.lead_name).toBe('Mariana Costa');
    expect(body.reply).toBeTruthy();
  });

  test('Test 2.2: Verify lead session and UTM attribution persistence in chat_sessions', async ({ request }) => {
    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    expect(dbRes.status()).toBe(200);
    const dbData = await dbRes.json();
    const sessions = dbData.data || [];

    const session = sessions.find((s: any) => s.lead_phone === leadPhone);
    expect(session).toBeTruthy();

    expect(session.utm_source).toBe('instagram_ads');
    expect(session.utm_medium).toBe('cpc');
    expect(session.utm_campaign).toBe('campanha_inverno');
    expect(session.fbclid).toBe('ad_998877');

    expect(session.state.source).toBe('meta_lead_ads');
    expect(session.state.leadName).toBe('Mariana Costa');
    expect(session.state.form_id).toBe('form_112233');

    const history = session.history || [];
    expect(history.length).toBeGreaterThanOrEqual(2);
    expect(history[0].role).toBe('user');
    expect(history[1].role).toBe('model');
  });

  test('Test 2.3: Webhook POST rejects invalid phone number with 400', async ({ request }) => {
    const invalidPayload = {
      entry: [
        {
          changes: [
            {
              value: {
                form_id: 'form_00',
                field_data: [
                  { name: 'full_name', values: ['Sem Telefone'] }
                ]
              }
            }
          ]
        }
      ]
    };

    const rawBody = JSON.stringify(invalidPayload);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (metaAppSecret) {
      headers['x-hub-signature-256'] = `sha256=${crypto
        .createHmac('sha256', metaAppSecret)
        .update(rawBody)
        .digest('hex')}`;
    }

    const res = await request.post('/api/webhooks/meta-lead-ads?slug=zelo-demo', {
      data: invalidPayload,
      headers,
    });

    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toContain('Telefone');
  });
});
