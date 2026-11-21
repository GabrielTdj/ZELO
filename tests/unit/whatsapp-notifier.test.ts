import { test, expect } from '@playwright/test';
import { sendWhatsAppText, isEvolutionDisconnected } from '../../src/lib/whatsapp-notifier';

test.describe('WhatsApp Notifier & Evolution Real Integration (src/lib/whatsapp-notifier.ts)', () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  test.afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
  });

  test('blocks invalid phone numbers even in pilot mode without making network requests', async () => {
    process.env.ZELO_PILOT_MODE = 'true';
    process.env.EVOLUTION_API_URL = 'https://evolution-api-zsf2.onrender.com';
    process.env.EVOLUTION_API_KEY = 'secret-key';
    process.env.REAL_WHATSAPP = 'true';

    let fetchCalled = false;
    global.fetch = async () => {
      fetchCalled = true;
      return new Response(JSON.stringify({ status: 200 }));
    };

    // Invalid DDD 00
    const resultInvalidDdd = await sendWhatsAppText('5500999998888', 'Test message', 'zelo-demo');
    expect(resultInvalidDdd.status).toBe('failed');
    expect(resultInvalidDdd.provider).toBe('evolution');
    expect((resultInvalidDdd as any).error).toContain('Invalid Brazilian area code (DDD)');
    expect(fetchCalled).toBe(false);

    // Missing 9th digit in mobile
    const resultMissing9 = await sendWhatsAppText('5511899998888', 'Test message', 'zelo-demo');
    expect(resultMissing9.status).toBe('failed');
    expect((resultMissing9 as any).error).toContain('Brazilian mobile numbers must start with digit 9');
    expect(fetchCalled).toBe(false);

    // 12-digit Brazilian number missing 9th digit (obsolete mobile prefix 8)
    const resultMissing9thDigit8 = await sendWhatsAppText('551188888888', 'Test message', 'zelo-demo');
    expect(resultMissing9thDigit8.status).toBe('failed');
    expect(resultMissing9thDigit8.provider).toBe('evolution');
    expect((resultMissing9thDigit8 as any).error).toContain('Brazilian landlines must begin with 2, 3, 4, or 5 after DDD');
    expect(fetchCalled).toBe(false);

    // Too short
    const resultTooShort = await sendWhatsAppText('123', 'Test message', 'zelo-demo');
    expect(resultTooShort.status).toBe('failed');
    expect(fetchCalled).toBe(false);
  });

  test('normalizes Evolution API URL stripping trailing slashes and dispatches valid POST payload with apikey header', async () => {
    process.env.ZELO_PILOT_MODE = 'true';
    process.env.EVOLUTION_API_URL = 'https://evolution-api-zsf2.onrender.com///';
    process.env.EVOLUTION_API_KEY = 'test-pilot-apikey-99';
    process.env.REAL_WHATSAPP = 'true';

    let capturedUrl: string | undefined;
    let capturedOptions: any;

    global.fetch = async (url: any, options: any) => {
      capturedUrl = String(url);
      capturedOptions = options;
      return new Response(
        JSON.stringify({
          key: {
            remoteJid: '5511999998888@s.whatsapp.net',
            fromMe: true,
            id: 'EVO_MSG_PILOT_123',
          },
          status: 'PENDING',
        }),
        {
          status: 200,
          statusText: 'OK',
          headers: { 'Content-Type': 'application/json' },
        }
      );
    };

    const result = await sendWhatsAppText('5511999998888', 'Hello from pilot!', 'zelo-demo');
    expect(result.status).toBe('delivered');
    expect(result.provider).toBe('evolution');
    expect((result as any).providerMessageId).toBe('EVO_MSG_PILOT_123');

    // Verify URL was normalized (no double slash before /message)
    expect(capturedUrl).toBe('https://evolution-api-zsf2.onrender.com/message/sendText/zelo-demo');
    expect(capturedOptions?.method).toBe('POST');
    expect(capturedOptions?.headers?.apikey).toBe('test-pilot-apikey-99');
    expect(capturedOptions?.headers?.['Content-Type']).toBe('application/json');

    const parsedBody = JSON.parse(capturedOptions?.body);
    expect(parsedBody.number).toBe('5511999998888');
    expect(parsedBody.text).toBe('Hello from pilot!');
    expect(parsedBody.textMessage).toEqual({ text: 'Hello from pilot!' });
  });

  test('parses HTTP 200/201 response formats across Evolution API v1 and v2 formats', async () => {
    process.env.ZELO_PILOT_MODE = 'true';
    process.env.EVOLUTION_API_URL = 'https://evolution-api-zsf2.onrender.com';
    process.env.EVOLUTION_API_KEY = 'test-key';
    process.env.REAL_WHATSAPP = 'true';

    // Format 1: Evolution v2 nested under data.key.id
    global.fetch = async () => {
      return new Response(
        JSON.stringify({
          data: {
            key: { id: 'EVO_V2_NESTED_ID' },
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const resV2 = await sendWhatsAppText('5511999998888', 'V2 test', 'zelo-demo');
    expect(resV2.status).toBe('delivered');
    expect((resV2 as any).providerMessageId).toBe('EVO_V2_NESTED_ID');

    // Format 2: Direct messageId
    global.fetch = async () => {
      return new Response(
        JSON.stringify({
          messageId: 'EVO_DIRECT_MSG_ID',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const resDirect = await sendWhatsAppText('5511999998888', 'Direct test', 'zelo-demo');
    expect(resDirect.status).toBe('delivered');
    expect((resDirect as any).providerMessageId).toBe('EVO_DIRECT_MSG_ID');
  });

  test('detects disconnected Evolution instance across HTTP 400, 404, and 500 error formats', async () => {
    process.env.ZELO_PILOT_MODE = 'true';
    process.env.EVOLUTION_API_URL = 'https://evolution-api-zsf2.onrender.com';
    process.env.EVOLUTION_API_KEY = 'test-key';
    process.env.REAL_WHATSAPP = 'true';

    // 400 Bad Request with 'not connected'
    global.fetch = async () => {
      return new Response(
        JSON.stringify({
          status: 400,
          error: 'Bad Request',
          message: ['The "zelo-demo" is not connected'],
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const res1 = await sendWhatsAppText('5511999998888', 'Hello!', 'zelo-demo');
    expect(res1.status).toBe('failed');
    expect(res1.provider).toBe('evolution');
    expect((res1 as any).reason).toBe('INSTANCE_DISCONNECTED');

    // 404 Not Found with 'instance not found'
    global.fetch = async () => {
      return new Response(
        JSON.stringify({
          status: 404,
          error: 'Not Found',
          message: 'Instance not found',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const res2 = await sendWhatsAppText('5511999998888', 'Hello!', 'zelo-demo');
    expect(res2.status).toBe('failed');
    expect((res2 as any).reason).toBe('INSTANCE_DISCONNECTED');

    // 500 Internal Error with 'device_removed'
    global.fetch = async () => {
      return new Response(
        JSON.stringify({
          status: 500,
          error: 'Internal Server Error',
          message: 'device_removed by user',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const res3 = await sendWhatsAppText('5511999998888', 'Hello!', 'zelo-demo');
    expect(res3.status).toBe('failed');
    expect((res3 as any).reason).toBe('INSTANCE_DISCONNECTED');

    // 400 with QR code expired
    global.fetch = async () => {
      return new Response('QR code has expired. Please re-scan.', { status: 400 });
    };

    const res4 = await sendWhatsAppText('5511999998888', 'Hello!', 'zelo-demo');
    expect(res4.status).toBe('failed');
    expect((res4 as any).reason).toBe('INSTANCE_DISCONNECTED');
  });

  test('isEvolutionDisconnected helper unit checks for various disconnection strings', () => {
    expect(isEvolutionDisconnected(400, '{"message":["The \\"zelo-demo\\" is not connected"]}')).toBe(true);
    expect(isEvolutionDisconnected(404, '{"message":"instance not found"}')).toBe(true);
    expect(isEvolutionDisconnected(500, '{"error":"device_removed"}')).toBe(true);
    expect(isEvolutionDisconnected(400, '{"state":"close"}')).toBe(true);
    expect(isEvolutionDisconnected(400, '{"state":"connecting"}')).toBe(true);
    expect(isEvolutionDisconnected(400, 'qr code expired')).toBe(true);
    expect(isEvolutionDisconnected(500, 'connection closed unexpectedly')).toBe(true);

    // Unrelated errors should not be flagged as instance disconnected
    expect(isEvolutionDisconnected(500, '{"error":"Internal Database Error"}')).toBe(false);
    expect(isEvolutionDisconnected(400, '{"error":"Invalid payload format"}')).toBe(false);
  });

  test('falls back to simulated boundary when not in pilot mode and test mode is requested', async () => {
    delete process.env.ZELO_PILOT_MODE;
    delete process.env.NEXT_PUBLIC_ZELO_PILOT_MODE;
    process.env.ZELO_TEST_MODE = 'true';
    process.env.ZELO_TEST_NETWORK_GUARD = '1';
    process.env.EVOLUTION_API_URL = 'https://evolution-api-zsf2.onrender.com';
    process.env.EVOLUTION_API_KEY = 'test-key';

    let fetchCalled = false;
    global.fetch = async () => {
      fetchCalled = true;
      return new Response(JSON.stringify({ status: 200 }));
    };

    const result = await sendWhatsAppText('5511999998888', 'Test simulation', 'zelo-demo');
    expect(result.status).toBe('simulated');
    expect(result.provider).toBe('evolution');
    expect(fetchCalled).toBe(false);
  });
});
