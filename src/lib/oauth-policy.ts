export const SOCIAL_PROVIDERS = ['google', 'azure', 'apple'] as const;
export type SocialProvider = typeof SOCIAL_PROVIDERS[number];

/** An invalid or missing deployment setting enables no social providers. */
export function configuredSocialProviders(value: string | undefined): SocialProvider[] {
  if (!value?.trim()) return [];
  const values = value.split(',').map(provider => provider.trim());
  if (values.some(value => !SOCIAL_PROVIDERS.some(provider => provider === value))) return [];
  return SOCIAL_PROVIDERS.filter(provider => values.includes(provider));
}

export function oauthDestination(next: string | null, clientId: string | null, role?: string): string {
  // Only application destinations, never login/callback loops or arbitrary origins.
  const origin = 'https://zelo.invalid';
  let target = new URL('/dashboard', origin);
  if (next && next.startsWith('/') && !/[\\\s]/.test(next) && !next.startsWith('//')) {
    try {
      const candidate = new URL(next, origin);
      const isDashboardDestination = /^\/dashboard(?:\/[a-z0-9-]+)*$/.test(candidate.pathname);
      const isAdminDestination = candidate.pathname === '/admin' && role === 'admin';
      if (candidate.origin === origin && (isDashboardDestination || isAdminDestination)) {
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

function isLoopbackHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

/**
 * Auth redirects may target the current local loopback app or the exact
 * configured application origin. Paths are added only by buildAuthRedirectUrl.
 */
export function isAllowedAuthOrigin(origin: string, configuredAppUrl?: string): boolean {
  try {
    const target = new URL(origin);
    if (target.username || target.password || target.pathname !== '/' || target.search || target.hash) return false;

    if (target.protocol === 'http:' && isLoopbackHost(target.hostname)) return true;
    if (target.protocol !== 'https:') return false;
    if (!configuredAppUrl) return false;

    const configured = new URL(configuredAppUrl);
    if (configured.username || configured.password || configured.pathname !== '/' || configured.search || configured.hash) return false;
    return configured.protocol === 'https:' && target.origin === configured.origin;
  } catch {
    return false;
  }
}

export function buildAuthRedirectUrl(
  origin: string,
  path: '/auth/callback' | '/auth/reset-password',
  configuredAppUrl = typeof process === 'undefined' ? undefined : process.env.NEXT_PUBLIC_APP_URL,
): string | null {
  if (!isAllowedAuthOrigin(origin, configuredAppUrl)) return null;
  try {
    const target = new URL(origin);
    return `${target.origin}${path}`;
  } catch {
    return null;
  }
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
