export type DataRuntimeMode = 'test' | 'real' | 'pilot' | 'misconfigured';
export type TestRuntimeBoundary = 'not-requested' | 'isolated' | 'unsafe';

export interface TestBoundaryOptions {
  provider?: string;
}

type RuntimeEnvironment = Record<string, string | undefined>;

const PLACEHOLDER_URLS = new Set([
  'https://placeholder-supabase-url.supabase.co',
  'https://placeholder-url.supabase.co',
]);

const PLACEHOLDER_KEYS = new Set([
  'placeholder-anon-key',
  'placeholder-service-role-key',
]);

export function isPilotMode(env: RuntimeEnvironment = process.env): boolean {
  return env.ZELO_PILOT_MODE === 'true' || env.NEXT_PUBLIC_ZELO_PILOT_MODE === 'true';
}

export function hasRealSupabasePublicConfig(env: RuntimeEnvironment): boolean {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || PLACEHOLDER_URLS.has(url) || PLACEHOLDER_KEYS.has(key)) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}

export function resolveTestRuntimeBoundary(
  env: RuntimeEnvironment,
  providerOrOptions?: string | TestBoundaryOptions
): TestRuntimeBoundary {
  const provider = typeof providerOrOptions === 'string'
    ? providerOrOptions
    : providerOrOptions?.provider;

  if (isPilotMode(env) && provider === 'evolution') {
    return 'not-requested';
  }

  const requested = env.ZELO_TEST_MODE === 'true' || env.NEXT_PUBLIC_ZELO_TEST_MODE === 'true';
  if (!requested) return 'not-requested';
  const guarded = env.ZELO_TEST_NETWORK_GUARD === '1' || env.NEXT_PUBLIC_ZELO_TEST_NETWORK_GUARD === '1';
  if (env.NODE_ENV === 'production' || !guarded) return 'unsafe';
  return 'isolated';
}

export function isExplicitTestMode(env: RuntimeEnvironment): boolean {
  return resolveTestRuntimeBoundary(env) === 'isolated';
}

export function resolveDataRuntimeMode(env: RuntimeEnvironment): DataRuntimeMode {
  if (isExplicitTestMode(env)) return 'test';
  if (isPilotMode(env)) {
    return hasRealSupabasePublicConfig(env) ? 'pilot' : 'misconfigured';
  }
  return hasRealSupabasePublicConfig(env) ? 'real' : 'misconfigured';
}

export function hasRealSupabaseAdminConfig(env: RuntimeEnvironment): boolean {
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY;
  return hasRealSupabasePublicConfig(env) && Boolean(key && !PLACEHOLDER_KEYS.has(key));
}
