import { buildAuthRedirectUrl } from './oauth-policy';

export type RecoveryError = { code?: string; status?: number } | null;
export type RecoverySession = { userId: string; accessToken: string };
export interface RecoveryClient {
  mode: 'real' | 'simulated';
  request(email: string, redirectTo: string): Promise<{ error: RecoveryError; simulatedLink?: string }>;
  exchange(code: string): Promise<{ session: RecoverySession | null; redirectType: string | null; error: RecoveryError }>;
  verify(accessToken: string): Promise<{ userId: string | null; error: RecoveryError }>;
  update(session: RecoverySession, password: string): Promise<{ userId: string | null; error: RecoveryError }>;
  clear(): Promise<{ error: RecoveryError }>;
}
export type RecoveryFailure = 'invalid_link' | 'exchange_failed' | 'wrong_flow' | 'session_invalid' | 'cleanup_failed';
export type RecoveryOpenResult = { status: 'ready' } | { status: 'failed'; reason: RecoveryFailure };
export type RecoveryUpdateResult =
  | { status: 'updated' | 'simulated'; cleanupFailed: boolean }
  | { status: 'invalid_password' | 'password_rejected' | 'session_invalid' | 'busy' | 'indeterminate' };

export function validRecoveryEmail(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
export function validRecoveryPassword(password: string, confirmation: string) {
  return password === confirmation && Array.from(password).length >= 12 && password.length <= 128;
}

export async function requestPasswordRecovery(client: RecoveryClient, email: string, origin: string) {
  const normalized = email.trim();
  if (!validRecoveryEmail(normalized)) return { status: 'invalid_email' as const };
  const redirectTo = buildAuthRedirectUrl(origin, '/auth/reset-password');
  if (!redirectTo) return { status: 'unavailable' as const };
  try {
    const result = await client.request(normalized, redirectTo);
    if (result.error) return { status: result.error.status === 429 ? 'rate_limited' as const : 'unavailable' as const };
    // Acknowledgement says nothing about account existence or email delivery.
    return { status: client.mode === 'simulated' ? 'simulated' as const : 'accepted' as const, simulatedLink: client.mode === 'simulated' ? result.simulatedLink : undefined };
  } catch { return { status: 'unavailable' as const }; }
}

/** Recovery capability stays in this closure; never in URL, React state or application session. */
export function createPasswordRecoveryFlow(client: RecoveryClient) {
  let grant: RecoverySession | null = null;
  let opening: Promise<RecoveryOpenResult> | null = null;
  let busy = false;
  async function clear() {
    grant = null;
    try { return Boolean((await client.clear()).error); } catch { return true; }
  }
  async function openOnce(callback: string): Promise<RecoveryOpenResult> {
    let code: string;
    try {
      const url = new URL(callback);
      const codes = url.searchParams.getAll('code');
      if (url.pathname !== '/auth/reset-password' || url.hash || codes.length !== 1 || !codes[0] || codes[0].length > 2048 || /\s/.test(codes[0]) || [...url.searchParams.keys()].some(key => key !== 'code')) {
        return { status: 'failed', reason: 'invalid_link' };
      }
      code = codes[0];
    } catch { return { status: 'failed', reason: 'invalid_link' }; }
    let reason: RecoveryFailure = 'exchange_failed';
    try {
      const result = await client.exchange(code);
      if (!result.error && result.session?.accessToken && result.session.userId) {
        reason = 'wrong_flow';
        if (result.redirectType === 'recovery') {
          reason = 'session_invalid';
          const verified = await client.verify(result.session.accessToken);
          if (!verified.error && verified.userId === result.session.userId) {
            grant = result.session;
            return { status: 'ready' };
          }
        }
      }
    } catch { /* Never echo codes, bearer, email or provider details. */ }
    if (await clear()) reason = 'cleanup_failed';
    return { status: 'failed', reason };
  }
  return {
    open(callback: string) {
      // React StrictMode and repeated effects share exactly one exchange.
      opening ??= openOnce(callback);
      return opening;
    },
    async update(password: string, confirmation: string): Promise<RecoveryUpdateResult> {
      if (busy) return { status: 'busy' };
      if (!grant) return { status: 'session_invalid' };
      if (!validRecoveryPassword(password, confirmation)) return { status: 'invalid_password' };
      busy = true;
      const current = grant;
      try {
        const verified = await client.verify(current.accessToken);
        if (verified.error || verified.userId !== current.userId) {
          await clear();
          return { status: 'session_invalid' };
        }
        const result = await client.update(current, password);
        if (result.error?.code === 'weak_password' || result.error?.code === 'same_password') return { status: 'password_rejected' };
        if (result.error?.code === 'SESSION_CHANGED' || result.error?.status === 401 || result.error?.status === 403) {
          await clear();
          return { status: 'session_invalid' };
        }
        if (result.error || result.userId !== current.userId) {
          await clear();
          return { status: 'indeterminate' };
        }
        const cleanupFailed = await clear();
        return { status: client.mode === 'simulated' ? 'simulated' : 'updated', cleanupFailed };
      } catch {
        await clear();
        return { status: 'indeterminate' };
      } finally { busy = false; }
    },
  };
}
