import { expect, test } from '@playwright/test';
import { NextRequest } from 'next/server';
import { definePublicApiPolicy } from '../../src/lib/public-api-policy';
import { POST as book } from '../../src/app/api/calendar/book/route';
import { publicApiPolicy as bookingPolicy } from '../../src/app/api/calendar/book/policy';
import { GET as freebusy } from '../../src/app/api/calendar/freebusy/route';
import { publicApiPolicy as freebusyPolicy } from '../../src/app/api/calendar/freebusy/policy';
import { GET as health } from '../../src/app/api/health/route';
import { publicApiPolicy as healthPolicy } from '../../src/app/api/health/policy';
import { GET as healthz } from '../../src/app/api/healthz/route';
import { publicApiPolicy as healthzPolicy } from '../../src/app/api/healthz/policy';
import { POST as asaas } from '../../src/app/api/webhooks/asaas/route';
import { publicApiPolicy as asaasPolicy } from '../../src/app/api/webhooks/asaas/policy';

test.describe('explicit public API policy', () => {
  test('rejects provider access without tenant binding and rate limiting', () => {
    expect(() => definePublicApiPolicy({
      access: 'public',
      purpose: 'invalid fixture',
      methods: ['GET'],
      effect: 'provider-read',
      tenantBinding: 'none',
      rateLimitPerMinute: null,
    })).toThrow(/tenant binding/i);
  });

  test('public routes expose bounded contracts', () => {
    expect(bookingPolicy).toMatchObject({ effect: 'provider-write', tenantBinding: 'validated-public-slug', rateLimitPerMinute: 10 });
    expect(freebusyPolicy).toMatchObject({ effect: 'provider-read', tenantBinding: 'validated-public-slug', rateLimitPerMinute: 30 });
    expect(healthPolicy).toMatchObject({ effect: 'none', tenantBinding: 'none' });
    expect(healthzPolicy).toMatchObject({ effect: 'none', tenantBinding: 'none' });
    expect(asaasPolicy).toMatchObject({ effect: 'none', tenantBinding: 'none' });
  });

  test('health routes remain shallow and the disabled webhook remains fail-closed', async () => {
    for (const handler of [health, healthz]) {
      const response = await handler(new NextRequest('http://127.0.0.1:3000/api/health'));
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({ status: 'ok', check: 'shallow', external_dependencies: 'not_checked' });
    }
    const disabled = await asaas();
    expect(disabled.status).toBe(503);
    await expect(disabled.json()).resolves.toMatchObject({ retryable: false });
  });

  test('calendar endpoints reject invalid public inputs before tenant or provider access', async () => {
    const invalidBooking = await book(new NextRequest('http://127.0.0.1:3000/api/calendar/book', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '192.0.2.44' },
      body: JSON.stringify({ slug: '../other-tenant', name: 'A', phone: '1', email: 'bad', slotStart: 'bad', slotEnd: 'bad' }),
    }));
    expect(invalidBooking.status).toBe(400);

    const invalidFreebusy = await freebusy(new NextRequest('http://127.0.0.1:3000/api/calendar/freebusy?slug=../other-tenant', {
      headers: { 'x-forwarded-for': '192.0.2.45' },
    }));
    expect(invalidFreebusy.status).toBe(400);
  });
});
