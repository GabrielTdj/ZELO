import { definePublicApiPolicy } from '@/lib/public-api-policy';

export const publicApiPolicy = definePublicApiPolicy({
  access: 'public',
  purpose: 'Fail-closed tombstone for the disabled Asaas webhook integration.',
  methods: ['POST'],
  effect: 'none',
  tenantBinding: 'none',
  rateLimitPerMinute: null,
});
