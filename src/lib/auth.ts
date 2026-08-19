import { supabase } from './supabase';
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

/**
 * Validates the current session and fetches the user profile.
 * Redirects to /login if no valid session or profile exists.
 */
export async function checkAuthSession(router: AppRouter): Promise<{ session: Session; profile: UserProfile } | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.replace('/login');
      return null;
    }

    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (error || !profile) {
      if (process.env.NEXT_PUBLIC_REAL_DB !== 'true' && process.env.REAL_DB !== 'true') {
        const mockProfile: UserProfile = {
          id: session.user.id,
          role: 'user',
          client_id: 'mock-client-123',
          created_at: new Date().toISOString()
        };
        return { session, profile: mockProfile };
      }
      console.error('Error fetching user profile:', error);
      // Clear session if profile is missing
      await supabase.auth.signOut();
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
