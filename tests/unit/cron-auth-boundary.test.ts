import { expect, test } from '@playwright/test';
import { NextRequest } from 'next/server';
import { GET as dunningCheckGET } from '../../src/app/api/cron/dunning-check/route';
import { GET as winbackGET } from '../../src/app/api/cron/winback/route';
import { proxy } from '../../src/proxy';

test.describe('cron and global API authentication boundaries', () => {
  test('dunning check rejects missing, invalid and legacy fallback credentials', async () => {
    const missing = await dunningCheckGET(new NextRequest('http://local/api/cron/dunning-check'));
    expect(missing.status).toBe(401);

    const invalid = await dunningCheckGET(new NextRequest('http://local/api/cron/dunning-check', {
      headers: { authorization: 'Bearer wrong-secret' },
    }));
    expect(invalid.status).toBe(401);

    const legacyFallback = await dunningCheckGET(new NextRequest('http://local/api/cron/dunning-check', {
      headers: { authorization: 'Bearer zelo_cron_secret_2026' },
    }));
    expect(legacyFallback.status).toBe(401);
  });

  test('dunning check accepts only the configured cron secret', async () => {
    const secret = process.env.CRON_SECRET;
    expect(secret).toBeTruthy();

    const response = await dunningCheckGET(new NextRequest('http://local/api/cron/dunning-check', {
      headers: { authorization: `Bearer ${secret}` },
    }));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ success: true });
  });

  test('global win-back job rejects a regular user session', async () => {
    const response = await winbackGET(new NextRequest('http://local/api/cron/winback', {
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
    }));
    expect(response.status).toBe(401);
  });

  test('global proxy protects private APIs outside explicit test mode', () => {
    const env = process.env as Record<string, string | undefined>;
    const previousNodeEnv = env.NODE_ENV;
    const previousTestMode = env.ZELO_TEST_MODE;
    const previousPublicTestMode = env.NEXT_PUBLIC_ZELO_TEST_MODE;

    try {
      env.NODE_ENV = 'production';
      delete env.ZELO_TEST_MODE;
      delete env.NEXT_PUBLIC_ZELO_TEST_MODE;

      const response = proxy(new NextRequest('http://local/api/admin/preflight-status'));
      expect(response.status).toBe(401);
    } finally {
      if (previousNodeEnv === undefined) delete env.NODE_ENV;
      else env.NODE_ENV = previousNodeEnv;
      if (previousTestMode === undefined) delete env.ZELO_TEST_MODE;
      else env.ZELO_TEST_MODE = previousTestMode;
      if (previousPublicTestMode === undefined) delete env.NEXT_PUBLIC_ZELO_TEST_MODE;
      else env.NEXT_PUBLIC_ZELO_TEST_MODE = previousPublicTestMode;
    }
  });
});
