import { definePublicApiPolicy } from '@/lib/public-api-policy';

export const publicApiPolicy = definePublicApiPolicy({
  access: 'public',
  purpose: 'Shallow process health for load balancers without provider or database access.',
  methods: ['GET'],
  effect: 'none',
  tenantBinding: 'none',
  rateLimitPerMinute: null,
});
