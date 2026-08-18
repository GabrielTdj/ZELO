import { test, expect } from '@playwright/test';
import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { POST as whatsappWebhookPOST } from '../../src/app/api/whatsapp/webhook/route';
import { GET as instagramWebhookGET, POST as instagramWebhookPOST } from '../../src/app/api/webhooks/instagram/route';
import { GET as metaLeadAdsGET, POST as metaLeadAdsPOST } from '../../src/app/api/webhooks/meta-lead-ads/route';
import { POST as googleLeadAdsPOST } from '../../src/app/api/webhooks/google-lead-ads/route';
import { POST as mercadopagoPOST } from '../../src/app/api/webhooks/mercadopago/route';
import { isSafeUrl } from '../../src/lib/security';
import { normalizePhoneNumber } from '../../src/lib/phone-normalizer';

test.describe('Multi-Channel Webhooks Resilience & HMAC Guardian', () => {
  const evoSecret = 'zelo_evolution_secret_test';
  const metaSecret = 'zelo_meta_app_secret_test_123';
  const googleSecret = 'zelo_google_ads_secret_test';
  const mpSecret = 'zelo_mp_webhook_secret_test';

  process.env.EVOLUTION_WEBHOOK_SECRET = evoSecret;
  process.env.META_APP_SECRET = metaSecret;
  process.env.META_VERIFY_TOKEN = 'zelo_meta_verify_token';
  process.env.GOOGLE_ADS_WEBHOOK_SECRET = googleSecret;
  process.env.MERCADOPAGO_WEBHOOK_SECRET = mpSecret;

  // 1. WhatsApp Evolution API Webhook Tests
  test('WhatsApp Webhook rejects missing x-evolution-secret with 401', async () => {
    const req = new NextRequest('http://127.0.0.1:3000/api/whatsapp/webhook?slug=zelo-demo', {
      method: 'POST',
      body: JSON.stringify({ data: { message: { conversation: 'Olá' } } }),
    });
    const res = await whatsappWebhookPOST(req);
    expect(res.status).toBe(401);
  });

  test('WhatsApp Webhook accepts valid x-evolution-secret and processes incoming lead message', async () => {
    const payload = {
      data: {
        key: {
          remoteJid: '5511999887766@s.whatsapp.net',
          fromMe: false,
        },
        message: {
          conversation: 'Olá! Gostaria de saber mais sobre a clínica.',
        },
      },
    };

    const req = new NextRequest('http://127.0.0.1:3000/api/whatsapp/webhook?slug=zelo-demo', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-evolution-secret': evoSecret,
      },
      body: JSON.stringify(payload),
    });

    const res = await whatsappWebhookPOST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.reply).toBeDefined();
  });

  // 2. Instagram Webhook Tests (GET Challenge + POST HMAC SHA-256)
  test('Instagram Webhook GET verifies hub.challenge properly', async () => {
    const req = new NextRequest(
      'http://127.0.0.1:3000/api/webhooks/instagram?hub.mode=subscribe&hub.verify_token=zelo_meta_verify_token&hub.challenge=123456789'
    );
    const res = await instagramWebhookGET(req);
    expect(res.status).toBe(200);
    const challengeText = await res.text();
    expect(challengeText).toBe('123456789');
  });

  test('Instagram Webhook POST rejects invalid HMAC signature with 401', async () => {
    const rawBody = JSON.stringify({ object: 'instagram', entry: [] });
    const req = new NextRequest('http://127.0.0.1:3000/api/webhooks/instagram?slug=zelo-demo', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-hub-signature-256': 'sha256=invalid_signature_hash',
      },
      body: rawBody,
    });

    const res = await instagramWebhookPOST(req);
    expect(res.status).toBe(401);
  });

  test('Instagram Webhook POST processes valid HMAC message event', async () => {
    const payload = {
      object: 'instagram',
      entry: [
        {
          id: '123456',
          time: Date.now(),
          messaging: [
            {
              sender: { id: 'ig_user_12345' },
              recipient: { id: 'ig_page_99999' },
              message: { text: 'Olá, qual o valor da consulta?' },
            },
          ],
        },
      ],
    };

    const rawBody = JSON.stringify(payload);
    const signature = 'sha256=' + crypto.createHmac('sha256', metaSecret).update(rawBody).digest('hex');

    const req = new NextRequest('http://127.0.0.1:3000/api/webhooks/instagram?slug=zelo-demo', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-hub-signature-256': signature,
      },
      body: rawBody,
    });

    const res = await instagramWebhookPOST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.reply).toBeDefined();
  });

  // 3. Meta Lead Ads Webhook Tests
  test('Meta Lead Ads Webhook GET verifies challenge', async () => {
    const req = new NextRequest(
      'http://127.0.0.1:3000/api/webhooks/meta-lead-ads?hub.mode=subscribe&hub.verify_token=zelo_meta_verify_token&hub.challenge=987654321'
    );
    const res = await metaLeadAdsGET(req);
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toBe('987654321');
  });

  test('Meta Lead Ads Webhook POST processes lead with LatAm phone normalization', async () => {
    const payload = {
      object: 'page',
      entry: [
        {
          id: 'page_123',
          changes: [
            {
              field: 'leadgen',
              value: {
                ad_id: 'ad_555',
                form_id: 'form_777',
                leadgen_id: 'leadgen_999',
                lead_name: 'Gabriel Teste',
                lead_phone: '+55 11 98888-7766',
                email: 'gabriel@exemplo.com',
              },
            },
          ],
        },
      ],
    };

    const rawBody = JSON.stringify(payload);
    const signature = 'sha256=' + crypto.createHmac('sha256', metaSecret).update(rawBody).digest('hex');

    const req = new NextRequest('http://127.0.0.1:3000/api/webhooks/meta-lead-ads?slug=zelo-demo', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-hub-signature-256': signature,
      },
      body: rawBody,
    });

    const res = await metaLeadAdsPOST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.lead_phone).toBe('5511988887766');
  });

  // 4. Google Lead Ads Webhook Tests
  test('Google Lead Ads Webhook validates google_key authentication', async () => {
    const payload = {
      google_key: 'wrong_key',
      lead_id: 'goog_123',
      user_column_data: [
        { column_id: 'FULL_NAME', string_value: 'Carlos Gomez' },
        { column_id: 'PHONE_NUMBER', string_value: '+52 1 55 1234 5678' },
      ],
    };

    const req = new NextRequest('http://127.0.0.1:3000/api/webhooks/google-lead-ads?slug=zelo-demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const res = await googleLeadAdsPOST(req);
    expect(res.status).toBe(401);
  });

  test('Google Lead Ads Webhook successfully parses columns and triggers qualification', async () => {
    const payload = {
      google_key: googleSecret,
      lead_id: 'goog_456',
      user_column_data: [
        { column_id: 'FULL_NAME', string_value: 'Mariana Lopez' },
        { column_id: 'PHONE_NUMBER', string_value: '+54 9 11 2345 6789' },
        { column_id: 'EMAIL', string_value: 'mariana@exemplo.com' },
      ],
    };

    const req = new NextRequest('http://127.0.0.1:3000/api/webhooks/google-lead-ads?slug=zelo-demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const res = await googleLeadAdsPOST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.lead_name).toBe('Mariana Lopez');
  });

  // 5. Mercado Pago Webhook Tests
  test('Mercado Pago Webhook validates secret and processes payment approved', async () => {
    const payload = {
      type: 'payment.created',
      status: 'approved',
      data: {
        id: 'mp_pay_998877',
        status: 'approved',
        transaction_amount: 399,
        currency_id: 'BRL',
        metadata: {
          client_id: 'c1111111-1111-1111-1111-111111111111',
          tier: 'intermediate',
        },
      },
      payer: {
        first_name: 'Luciana',
        last_name: 'Silva',
        email: 'luciana@exemplo.com',
      },
    };

    const req = new NextRequest('http://127.0.0.1:3000/api/webhooks/mercadopago', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-evolution-secret': mpSecret,
      },
      body: JSON.stringify(payload),
    });

    const res = await mercadopagoPOST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.event).toBe('payment.approved');
  });

  // 6. Security Sanitization & SSRF Helper Assertions
  test('Security guardrails correctly block internal and private IP ranges', () => {
    expect(isSafeUrl('http://127.0.0.1/admin').safe).toBe(false);
    expect(isSafeUrl('http://169.254.169.254/latest/meta-data').safe).toBe(false);
    expect(isSafeUrl('http://192.168.1.1/router').safe).toBe(false);
    expect(isSafeUrl('http://10.0.0.1/private').safe).toBe(false);
    expect(isSafeUrl('https://graph.facebook.com/v19.0/me').safe).toBe(true);
    expect(isSafeUrl('https://api.mercadopago.com/v1/payments').safe).toBe(true);
  });

  test('LatAm phone normalizer strips carrier routing digits across Brazil, Mexico, Argentina', () => {
    expect(normalizePhoneNumber('+55 (11) 98888-7777')).toBe('5511988887777');
    expect(normalizePhoneNumber('+52 1 55 1234 5678')).toBe('525512345678');
    expect(normalizePhoneNumber('+54 9 11 2345 6789')).toBe('541123456789');
    expect(normalizePhoneNumber('+57 300 123 4567')).toBe('573001234567');
  });
});
