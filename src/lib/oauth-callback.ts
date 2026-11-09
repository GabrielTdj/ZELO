import type { Session, User } from '@supabase/supabase-js';
import { oauthDestination } from './oauth-policy';

export type OAuthFailure = 'provider_denied' | 'invalid_callback' | 'exchange_failed' | 'session_invalid' | 'profile_unavailable' | 'cleanup_failed';
export type OAuthCallbackResult =
  | { status: 'authenticated'; destination: string }
  | { status: 'failed'; reason: OAuthFailure };

export interface OAuthCallbackDependencies {
  exchange(code: string): Promise<{ data: { session: Pick<Session, 'access_token' | 'user'> | null }; error: unknown }>;
  getUser(): Promise<{ data: { user: Pick<User, 'id'> | null }; error: unknown }>;
  profile(id: string): Promise<{
    data: { id: string; role: string; client_id: string | null } | null;
    error: unknown;
  }>;
  clearSession(): Promise<{ error: unknown }>;
}

/** Completes only authentication. It never provisions a profile or records consent. */
export async function completeOAuthCallback(
  callbackUrl: string,
  dependencies: OAuthCallbackDependencies,
): Promise<OAuthCallbackResult> {
  let url: URL;
  try {
    url = new URL(callbackUrl);
  } catch {
    return { status: 'failed', reason: 'invalid_callback' };
  }

  const fragmentParams = url.hash.startsWith('#') ? new URLSearchParams(url.hash.slice(1)) : null;
  if (url.searchParams.has('error') || fragmentParams?.has('error')) {
    return { status: 'failed', reason: 'provider_denied' };
  }

  const codes = url.searchParams.getAll('code');
  const code = codes[0];
  const unexpectedQuery = [...url.searchParams.keys()].some(key => key !== 'code' && key !== 'next');
  if (url.pathname !== '/auth/callback' || url.hash || unexpectedQuery || codes.length !== 1 || !code ||
      code.length > 2048 || /\s/.test(code) || url.searchParams.getAll('next').length > 1) {
    return { status: 'failed', reason: 'invalid_callback' };
  }

  let sessionCreated = false;
  const fail = async (reason: OAuthFailure): Promise<OAuthCallbackResult> => {
    if (sessionCreated) {
      sessionCreated = false;
      try {
        const cleared = await dependencies.clearSession();
        if (cleared.error) return { status: 'failed', reason: 'cleanup_failed' };
      } catch {
        return { status: 'failed', reason: 'cleanup_failed' };
      }
    }
    return { status: 'failed', reason };
  };
  try {
    const exchanged = await dependencies.exchange(code);
    sessionCreated = Boolean(exchanged.data.session?.access_token && exchanged.data.session.user?.id);
    if (exchanged.error || !exchanged.data.session?.access_token || !exchanged.data.session.user?.id) {
      return await fail('exchange_failed');
    }
    const verified = await dependencies.getUser();
    if (verified.error || !verified.data.user || verified.data.user.id !== exchanged.data.session.user.id) {
      return await fail('session_invalid');
    }
    const profile = await dependencies.profile(verified.data.user.id);
    if (profile.error || !profile.data || profile.data.id !== verified.data.user.id ||
        !['user', 'admin'].includes(profile.data.role)) return await fail('profile_unavailable');
    return {
      status: 'authenticated',
      destination: oauthDestination(url.searchParams.get('next'), profile.data.client_id, profile.data.role),
    };
  } catch {
    // Do not serialize provider errors, callback codes, sessions, or profile data.
    return await fail(sessionCreated ? 'profile_unavailable' : 'exchange_failed');
  }
}
