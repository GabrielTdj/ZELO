import { definePublicApiPolicy } from '@/lib/public-api-policy';

export const publicApiPolicy = definePublicApiPolicy({
  access: 'public',
  purpose: 'Tenant landing-page booking after slug, contact, time, conflict and idempotency validation.',
  methods: ['POST'],
  effect: 'provider-write',
  tenantBinding: 'validated-public-slug',
  rateLimitPerMinute: 10,
});
