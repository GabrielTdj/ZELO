export type PublicApiEffect = 'none' | 'provider-read' | 'provider-write';
export type PublicTenantBinding = 'none' | 'validated-public-slug';

export interface PublicApiPolicy {
  access: 'public';
  purpose: string;
  methods: readonly ('GET' | 'POST')[];
  effect: PublicApiEffect;
  tenantBinding: PublicTenantBinding;
  rateLimitPerMinute: number | null;
}

/**
 * Declares and validates the exceptional contract for an unauthenticated API.
 * This is audit metadata, not authorization by itself; route tests must still
 * prove the corresponding validation, rate limiting and effect boundary.
 */
export function definePublicApiPolicy(policy: PublicApiPolicy): Readonly<PublicApiPolicy> {
  if (!policy.purpose.trim() || policy.methods.length === 0) {
    throw new Error('Public API policy requires an explicit purpose and method allowlist.');
  }
  if (policy.effect !== 'none' && policy.tenantBinding === 'none') {
    throw new Error('Public provider access requires an explicit tenant binding.');
  }
  if (policy.effect !== 'none' && (!policy.rateLimitPerMinute || policy.rateLimitPerMinute < 1)) {
    throw new Error('Public provider access requires a positive rate limit.');
  }
  return Object.freeze({ ...policy, methods: Object.freeze([...policy.methods]) });
}
