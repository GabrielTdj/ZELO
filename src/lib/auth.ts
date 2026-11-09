'use client';

import { supabaseBrowser as supabase, isMockMode } from './supabase-browser';
import { Session } from '@supabase/supabase-js';

export interface UserProfile {
  id: string;
  client_id: string | null;
  role: 'user' | 'admin';
  created_at: string;
}

interface AppRouter {
  push(href: string): void;
  replace(href: string): void;
}

type RequestSession = Pick<Session, 'access_token' | 'user'>;

export function createAuthenticatedHeaders(
  session: RequestSession,
  testMode: boolean,
  initialHeaders?: HeadersInit,
): Headers {
  const headers = new Headers(initialHeaders);
  if (testMode) {
    headers.delete('authorization');
    headers.set('x-zelo-test-user-id', session.user.id);
  } else if (session.access_token) {
    headers.delete('x-zelo-test-user-id');
    headers.set('authorization', `Bearer ${session.access_token}`);
  } else {
    throw new Error('Token de sessão indisponível. Entre novamente.');
  }
  return headers;
}

export async function authenticatedFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session?.user) {
    throw new Error('Sessão autenticada indisponível. Entre novamente.');
  }

  const headers = createAuthenticatedHeaders(session, isMockMode, init.headers);
  return fetch(input, { ...init, headers });
}

/**
 * Validates the current session and fetches the user profile.
 * Redirects to /login if no valid session or profile exists.
 */
export async function checkAuthSession(router: AppRouter): Promise<{ session: Session; profile: UserProfile } | null> {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !session?.user?.id) {
      router.replace('/login');
      return null;
    }

    // getSession supplies the token used by the browser client; getUser is the
    // authoritative Auth check before a profile can authorize navigation.
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user || user.id !== session.user.id) {
      await supabase.auth.signOut({ scope: 'local' });
      router.replace('/login');
      return null;
    }

    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (error || !profile || profile.id !== user.id || !['user', 'admin'].includes(profile.role)) {
      console.error('Error fetching user profile:', error);
      // Clear session if profile is missing
      await supabase.auth.signOut({ scope: 'local' });
      router.replace('/login');
      return null;
    }

    return { session, profile: profile as UserProfile };
  } catch (err) {
    console.error('Auth session check failed:', err);
    router.replace('/login');
    return null;
  }
}
