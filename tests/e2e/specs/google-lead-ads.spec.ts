import { test, expect } from '@playwright/test';

const leadPhone = '5511977776666';
const googleWebhookKeys = JSON.parse(process.env.GOOGLE_ADS_WEBHOOK_KEYS_JSON || '{}') as Record<string, string>;
const expectedSecret = googleWebhookKeys['zelo-demo'];

if (!expectedSecret) {
  throw new Error('The isolated E2E environment must configure the zelo-demo Google webhook key.');
}

test.describe('Google Lead Ads Webhook Integration', () => {
  test.describe.configure({ mode: 'serial' });

  test('Test 1.1: Webhook POST rejection with invalid secret key (401)', async ({ request }) => {
    const payload = {
      lead_id: 'google_lead_999',
      google_key: 'invalid_secret_key',
      user_column_data: [
        { column_id: 'FULL_NAME', string_value: 'Carlos Silva' },
        { column_id: 'PHONE_NUMBER', string_value: '+55 11 97777-6666' },
      ],
    };

    const res = await request.post('/api/webhooks/google-lead-ads?slug=zelo-demo', {
      data: payload,
    });

    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.error).toContain('inválida');
  });

  test('Test 2.1: Webhook POST receives native Google Lead Form payload and triggers AI WhatsApp message (<10s SLA)', async ({ request }, testInfo) => {
    const payload = {
      // A serial-suite retry replays this test against the same mock runtime.
      // Keep the provider event key unique so retry behavior is not mistaken
      // for the endpoint's legitimate idempotent duplicate response.
      lead_id: `google_lead_1001_retry_${testInfo.retry}`,
      form_id: 'form_g_5544',
      campaign_id: 'camp_g_8899',
      adgroup_id: 'adg_g_123',
      gclid: 'gclid_test_sample_xyz123',
      google_key: expectedSecret,
      user_column_data: [
        { column_id: 'FULL_NAME', column_name: 'Full Name', string_value: 'Carlos Silva' },
        { column_id: 'PHONE_NUMBER', column_name: 'User Phone', string_value: '+55 11 97777-6666' },
        { column_id: 'EMAIL', column_name: 'User Email', string_value: 'carlos.silva@example.com' },
      ],
    };

    const startTime = Date.now();
    const res = await request.post('/api/webhooks/google-lead-ads?slug=zelo-demo', {
      data: payload,
    });

    const duration = (Date.now() - startTime) / 1000;
    expect(duration).toBeLessThan(10); // SLA < 10s requirement

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.lead_phone).toBe(leadPhone);
    expect(body.lead_name).toBe('Carlos Silva');
    expect(body.reply).toBeTruthy();
  });

  test('Test 2.2: Verify lead session and Google Ads UTM/gclid attribution in chat_sessions', async ({ request }) => {
    const dbRes = await request.get('/api/mock-db?table=chat_sessions');
    expect(dbRes.status()).toBe(200);
    const dbData = await dbRes.json();
    const sessions = dbData.data || [];

    const session = sessions.find((s: any) => s.lead_phone === leadPhone);
    expect(session).toBeTruthy();

    expect(session.utm_source).toBe('google_ads');
    expect(session.utm_medium).toBe('cpc');
    expect(session.utm_campaign).toBe('campaign_camp_g_8899');
    expect(session.gclid).toBe('gclid_test_sample_xyz123');

    expect(session.state.source).toBe('google_lead_ads');
    expect(session.state.leadName).toBe('Carlos Silva');
    expect(session.state.form_id).toBe('form_g_5544');

    const history = session.history || [];
    expect(history.length).toBeGreaterThanOrEqual(2);
    expect(history[0].role).toBe('user');
    expect(history[1].role).toBe('model');
  });

  test('Test 2.3: Webhook POST rejects invalid phone number with 400', async ({ request }, testInfo) => {
    const invalidPayload = {
      lead_id: `google_lead_invalid_phone_retry_${testInfo.retry}`,
      google_key: expectedSecret,
      user_column_data: [
        { column_id: 'FULL_NAME', string_value: 'Sem Telefone' },
      ],
    };

    const res = await request.post('/api/webhooks/google-lead-ads?slug=zelo-demo', {
      data: invalidPayload,
    });

    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toContain('Telefone');
  });
});
