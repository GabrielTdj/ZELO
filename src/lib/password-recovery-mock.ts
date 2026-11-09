import { isMockMode } from './supabase';
import type { RecoveryClient, RecoverySession } from './password-recovery';

export const MOCK_RECOVERY_KEY = 'zelo_test_recovery_pending';
export const MOCK_PASSWORD_KEY = 'zelo_test_recovery_password_hash';
export async function hashMockRecoveryPassword(password: string) {
  if (!isMockMode || typeof window === 'undefined') throw new Error('Recovery fixture disabled');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

/** Explicit browser fixture. Only the named synthetic account exists; no fake mail delivery. */
export function createMockRecoveryClient(): RecoveryClient {
  if (!isMockMode || typeof window === 'undefined') throw new Error('Recovery fixture disabled');
  let current: RecoverySession | null = null;
  return {
    mode: 'simulated',
    async request(email, redirectTo) {
      localStorage.removeItem(MOCK_RECOVERY_KEY);
      if (email !== 'admin@zelo.ai') return { error: null };
      const code = 'test-recovery-' + crypto.randomUUID();
      localStorage.setItem(MOCK_RECOVERY_KEY, JSON.stringify({ code, expiresAt: Date.now() + 300_000 }));
      return { error: null, simulatedLink: redirectTo + '?code=' + encodeURIComponent(code) };
    },
    async exchange(code) {
      const raw = localStorage.getItem(MOCK_RECOVERY_KEY);
      localStorage.removeItem(MOCK_RECOVERY_KEY);
      const failed = { session: null, redirectType: null, error: { code: 'invalid_grant' } };
      if (!raw) return failed;
      let pending: unknown;
      try { pending = JSON.parse(raw); } catch { return failed; }
      if (!pending || typeof pending !== 'object' || !('code' in pending) || pending.code !== code || !('expiresAt' in pending) || typeof pending.expiresAt !== 'number' || pending.expiresAt <= Date.now()) return failed;
      current = { userId: 'mock-user-123', accessToken: 'synthetic-recovery-' + crypto.randomUUID() };
      return { session: current, redirectType: 'recovery', error: null };
    },
    async verify(token) { return current?.accessToken === token ? { userId: current.userId, error: null } : { userId: null, error: { status: 401 } }; },
    async update(session, password) {
      if (!current || current.accessToken !== session.accessToken || current.userId !== session.userId) return { userId: null, error: { status: 401 } };
      localStorage.setItem(MOCK_PASSWORD_KEY, await hashMockRecoveryPassword(password));
      return { userId: current.userId, error: null };
    },
    async clear() { current = null; return { error: null }; },
  };
}
