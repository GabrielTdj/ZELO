import { definePublicApiPolicy } from '@/lib/public-api-policy';

export const publicApiPolicy = definePublicApiPolicy({
  access: 'public',
  purpose: 'Tenant landing-page availability after validated slug and bounded time range.',
  methods: ['GET'],
  effect: 'provider-read',
  tenantBinding: 'validated-public-slug',
  rateLimitPerMinute: 30,
});
