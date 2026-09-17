import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import type { RecoveryClient } from './password-recovery';

/** Persist only the PKCE verifier between email request and callback tabs.
 * Auth access/refresh tokens remain in the private map of this single flow.
 */
export function createRecoverySdkClient(url: string, publicKey: string, verifierStorage: SupportedStorage, transport: typeof fetch = fetch): RecoveryClient {
  const storageKey = 'zelo-password-recovery-v1-' + new URL(url).hostname;
  const verifierKey = storageKey + '-code-verifier';
  const sessionStorage = new Map<string, string>();
  const sdk = createClient(url, publicKey, {
    auth: {
      flowType: 'pkce', detectSessionInUrl: false, autoRefreshToken: false, persistSession: true, storageKey,
      storage: {
        getItem: key => key === verifierKey ? verifierStorage.getItem(key) : sessionStorage.get(key) ?? null,
        setItem: (key, value) => key === verifierKey ? verifierStorage.setItem(key, value) : void sessionStorage.set(key, value),
        removeItem: key => key === verifierKey ? verifierStorage.removeItem(key) : void sessionStorage.delete(key),
      },
    },
    global: { fetch: transport },
  });
  return {
    mode: 'real',
    async request(email, redirectTo) { return sdk.auth.resetPasswordForEmail(email, { redirectTo }); },
    async exchange(code) {
      // Use the public event contract, not the SDK's private redirectType field.
      // Bind the event to this exchange's exact credential and actor; another
      // tab's broadcast or INITIAL_SESSION must not authorize this flow.
      const recoveryEvents = new Map<string, string>();
      const { data: { subscription } } = sdk.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY' && session) recoveryEvents.set(session.access_token, session.user.id);
      });
      try {
        const { data, error } = await sdk.auth.exchangeCodeForSession(code);
        const session = data.session;
        const recovery = session && recoveryEvents.get(session.access_token) === session.user.id;
        return { error, redirectType: recovery ? 'recovery' : null, session: session ? { userId: session.user.id, accessToken: session.access_token } : null };
      } finally { subscription.unsubscribe(); recoveryEvents.clear(); }
    },
    async verify(accessToken) {
      const { data, error } = await sdk.auth.getUser(accessToken);
      return { userId: data.user?.id ?? null, error };
    },
    async update(session, password) {
      const current = await sdk.auth.getSession();
      if (current.error || current.data.session?.user.id !== session.userId || current.data.session.access_token !== session.accessToken) {
        return { userId: null, error: { code: 'SESSION_CHANGED' } };
      }
      const { data, error } = await sdk.auth.updateUser({ password });
      return { userId: data.user?.id ?? null, error };
    },
    async clear() {
      try { return await sdk.auth.signOut({ scope: 'local' }); }
      finally { sessionStorage.clear(); }
    },
  };
}
