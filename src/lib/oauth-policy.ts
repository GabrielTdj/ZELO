export const SOCIAL_PROVIDERS = ['google', 'azure', 'apple'] as const;
export type SocialProvider = typeof SOCIAL_PROVIDERS[number];

/** An invalid or missing deployment setting enables no social providers. */
export function configuredSocialProviders(value: string | undefined): SocialProvider[] {
  if (!value?.trim()) return [];
  const values = value.split(',').map(provider => provider.trim());
  if (values.some(value => !SOCIAL_PROVIDERS.some(provider => provider === value))) return [];
  return SOCIAL_PROVIDERS.filter(provider => values.includes(provider));
}

export function oauthDestination(next: string | null, clientId: string | null): string {
  // Only application destinations, never login/callback loops or arbitrary origins.
  const origin = 'https://zelo.invalid';
  let target = new URL('/dashboard', origin);
  if (next && next.startsWith('/') && !/[\\\s]/.test(next) && !next.startsWith('//')) {
    try {
      const candidate = new URL(next, origin);
      if (candidate.origin === origin && /^\/(dashboard(?:\/[a-z0-9-]+)*|admin)$/.test(candidate.pathname)) {
        target = candidate;
      }
    } catch {
      // Invalid navigation input cannot change the default application destination.
    }
  }
  target.hash = '';
  target.searchParams.delete('clientId');
  if (clientId && target.pathname.startsWith('/dashboard')) target.searchParams.set('clientId', clientId);
  return `${target.pathname}${target.search}`;
}

export function oauthAuthorizationUrl(url: string | null, supabaseUrl: string | undefined): string | null {
  if (!url || !supabaseUrl) return null;
  try {
    const target = new URL(url);
    const provider = new URL(supabaseUrl);
    if (target.protocol !== 'https:' || target.origin !== provider.origin ||
        target.pathname !== '/auth/v1/authorize' || target.username || target.password) return null;
    return target.href;
  } catch {
    return null;
  }
}
