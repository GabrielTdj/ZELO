import { test, expect } from '@playwright/test';
import { sanitizeText, sanitizeData, withApiErrorHandler } from '../../src/lib/api-error-handler';
import { NextRequest } from 'next/server';

test.describe('Sentry PII & Secret Scrubber Tests', () => {
  test('should redact sensitive API keys and environment secret patterns', () => {
    const rawSecretText = 'Error executing with GEMINI_API_KEY AIzaSyD1234567890123456789012345678901 and Bearer secret_token_xyz';
    const sanitized = sanitizeText(rawSecretText);
    
    expect(sanitized).not.toContain('AIzaSyD1234567890123456789012345678901');
    expect(sanitized).not.toContain('Bearer secret_token_xyz');
    expect(sanitized).toContain('[REDACTED_SECRET]');
  });

  test('should anonymize LatAm and international phone numbers (LGPD compliance)', () => {
    const rawPhoneText = 'Lead contact phone is +5511999998888 or +5215512345678';
    const sanitized = sanitizeText(rawPhoneText);

    expect(sanitized).not.toContain('+5511999998888');
    expect(sanitized).not.toContain('+5215512345678');
    expect(sanitized).toContain('[ANONYMIZED_PHONE]');
  });

  test('should scrub sensitive object keys and message payloads in Sentry data', () => {
    const rawPayload = {
      phone: '+5511988887777',
      password: 'super_secret_password',
      message: 'Olá, gostaria de agendar um horário para amanhã',
      client_id: 'cli_123',
      meta: {
        authorization: 'Bearer token_abc_123',
        text: 'Mensagem privada do cliente',
      },
    };

    const scrubbed = sanitizeData(rawPayload);

    expect(scrubbed.phone).toBe('[ANONYMIZED_PHONE]');
    expect(scrubbed.password).toBe('[REDACTED_SECRET]');
    expect(scrubbed.message).toBe('[ANONYMIZED_MSG]');
    expect(scrubbed.meta.authorization).toBe('[REDACTED_SECRET]');
    expect(scrubbed.meta.text).toBe('[ANONYMIZED_MSG]');
    expect(scrubbed.client_id).toBe('cli_123');
  });
});

test.describe('withApiErrorHandler Wrapper Tests', () => {
  test('should pass through successful route response', async () => {
    const handler = async () => new Response(JSON.stringify({ ok: true }), { status: 200 });
    const wrapped = withApiErrorHandler(handler, { routeName: '/api/test' });

    const req = new NextRequest('http://localhost:3000/api/test');
    const res = await wrapped(req);

    expect(res.status).toBe(200);
  });

  test('should catch unhandled exceptions non-blockingly and return 500 JSON without exposing stack trace', async () => {
    const handler = async () => {
      throw new Error('Fatal database connection failed with secret GEMINI_API_KEY AIzaSyD1234567890123456789012345678901');
    };

    const wrapped = withApiErrorHandler(handler, { routeName: '/api/whatsapp/webhook', channel: 'whatsapp' });

    const req = new NextRequest('http://localhost:3000/api/whatsapp/webhook', { method: 'POST' });
    const res = await wrapped(req);

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe('Internal Server Error');
    expect(body.route).toBe('/api/whatsapp/webhook');
    expect(body.stack).toBeUndefined();
    expect(body.message).not.toContain('AIzaSyD1234567890123456789012345678901');
  });
});
