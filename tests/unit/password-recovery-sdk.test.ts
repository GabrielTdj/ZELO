import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { createRecoverySdkClient } from '../../src/lib/password-recovery-sdk';
import { createPasswordRecoveryFlow } from '../../src/lib/password-recovery';

function fixture() {
  const storage = new Map<string, string>();
  const issued = new Map<string, { challenge: string; used: boolean; expired: boolean }>();
  const calls: { path: string; method: string; bearer: string | null; body: Record<string, unknown> }[] = [];
  const user = { id: 'actor-a', aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-09-16T00:00:00Z' };
  let counter = 0;
  const transport: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    expect(url.origin).toBe('https://recovery.example.test');
    const method = init?.method ?? 'GET';
    const bearer = new Headers(init?.headers).get('authorization');
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    calls.push({ path: url.pathname, method, bearer, body });
    if (url.pathname === '/auth/v1/recover' && method === 'POST') {
      expect(url.searchParams.get('redirect_to')).toBe('https://app.example.test/auth/reset-password');
      expect(body.code_challenge_method).toBe('s256');
      expect(body).not.toHaveProperty('password');
      issued.set('code-' + (++counter), { challenge: body.code_challenge, used: false, expired: false });
      return Response.json({});
    }
    if (url.pathname === '/auth/v1/token' && method === 'POST') {
      expect(url.searchParams.get('grant_type')).toBe('pkce');
      const grant = issued.get(body.auth_code);
      if (!grant || grant.used || grant.expired || grant.challenge !== createHash('sha256').update(body.code_verifier).digest('base64url')) return Response.json({ code: 'invalid_grant', msg: 'Rejected fixture grant' }, { status: 400 });
      grant.used = true;
      return Response.json({ user, access_token: 'synthetic-recovery-bearer', refresh_token: 'synthetic-recovery-refresh', expires_in: 3600, token_type: 'bearer' });
    }
    if (url.pathname === '/auth/v1/user' && ['GET', 'PUT'].includes(method)) {
      expect(bearer).toBe('Bearer synthetic-recovery-bearer');
      if (method === 'PUT') expect(body).toEqual({ password: 'Synthetic-password-123', code_challenge: null, code_challenge_method: null });
      return Response.json({ user });
    }
    if (url.pathname === '/auth/v1/logout' && method === 'POST') {
      expect(url.searchParams.get('scope')).toBe('local');
      expect(bearer).toBe('Bearer synthetic-recovery-bearer');
      return new Response(null, { status: 204 });
    }
    throw new Error('Unexpected fixture transport');
  };
  const client = (store = storage) => createRecoverySdkClient('https://recovery.example.test', 'synthetic-public-key', {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => { store.set(key, value); },
    removeItem: key => { store.delete(key); },
  }, transport);
  return { client, storage, issued, calls };
}

test('real SDK recovery uses S256, same-browser verifier and isolated nonpersistent tokens', async () => {
  const f = fixture();
  const requestClient = f.client();
  expect((await requestClient.request('synthetic@example.test', 'https://app.example.test/auth/reset-password')).error).toBeNull();
  expect(f.storage.size).toBe(1);
  expect([...f.storage.values()][0]).toContain('/recovery');
  // Simulates opening the email in another tab of the SAME browser: only verifier survives.
  const callbackClient = f.client();
  const flow = createPasswordRecoveryFlow(callbackClient);
  expect(await flow.open('https://app.example.test/auth/reset-password?code=code-1')).toEqual({ status: 'ready' });
  expect(f.storage.size).toBe(0); // Neither bearer nor refresh token persisted.
  expect(await flow.update('Synthetic-password-123', 'Synthetic-password-123')).toEqual({ status: 'updated', cleanupFailed: false });
  expect(f.calls.filter(call => call.method === 'PUT')).toHaveLength(1);
  expect(f.calls.filter(call => call.path.endsWith('/logout'))).toHaveLength(1);
  expect(f.storage.size).toBe(0);
  expect((await f.client().exchange('code-1')).error).toBeTruthy();
  expect(f.calls.filter(call => call.path.endsWith('/token'))).toHaveLength(1);
});

test('different browser, expired code, unknown code and replay cannot update through SDK', async () => {
  for (const mode of ['different-browser', 'expired', 'unknown']) {
    const f = fixture();
    await f.client().request('synthetic@example.test', 'https://app.example.test/auth/reset-password');
    if (mode === 'expired') f.issued.get('code-1')!.expired = true;
    const client = f.client(mode === 'different-browser' ? new Map() : f.storage);
    const flow = createPasswordRecoveryFlow(client);
    expect((await flow.open('https://app.example.test/auth/reset-password?code=' + (mode === 'unknown' ? 'unissued' : 'code-1'))).status).toBe('failed');
    expect((await flow.update('Synthetic-password-123', 'Synthetic-password-123')).status).toBe('session_invalid');
    expect(f.calls.some(call => call.method === 'PUT')).toBe(false);
  }
});

test('new request supersedes the previous verifier; an ordinary session cannot substitute recovery state', async () => {
  const f = fixture();
  await f.client().request('synthetic@example.test', 'https://app.example.test/auth/reset-password');
  await f.client().request('synthetic@example.test', 'https://app.example.test/auth/reset-password');
  const flow = createPasswordRecoveryFlow(f.client());
  expect((await flow.open('https://app.example.test/auth/reset-password?code=code-1')).status).toBe('failed');
  expect(f.calls.some(call => call.method === 'PUT')).toBe(false);
  expect((await f.client().update({ userId: 'actor-a', accessToken: 'ordinary-app-bearer' }, 'Synthetic-password-123')).error?.code).toBe('SESSION_CHANGED');
});

test('SIGNED_IN from a non-recovery PKCE exchange never enables password update', async () => {
  const f = fixture();
  await f.client().request('synthetic@example.test', 'https://app.example.test/auth/reset-password');
  for (const [key, value] of f.storage) f.storage.set(key, value.replace('/recovery', ''));
  const flow = createPasswordRecoveryFlow(f.client());
  expect(await flow.open('https://app.example.test/auth/reset-password?code=code-1')).toEqual({ status: 'failed', reason: 'wrong_flow' });
  expect((await flow.update('Synthetic-password-123', 'Synthetic-password-123')).status).toBe('session_invalid');
  expect(f.calls.filter(call => call.method === 'PUT')).toHaveLength(0);
});
