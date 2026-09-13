import { definePublicApiPolicy } from '@/lib/public-api-policy';

export const publicApiPolicy = definePublicApiPolicy({
  access: 'public',
  purpose: 'Shallow process liveness without provider, database or repair effects.',
  methods: ['GET'],
  effect: 'none',
  tenantBinding: 'none',
  rateLimitPerMinute: null,
});
