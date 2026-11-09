import { expect, test } from '@playwright/test';
import { createClient, type User } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';

/** Real SDK and S256 verifier, synthetic in-process Auth service. No network transport. */
function authFixture() {
  const issued = new Map<string, { challenge: string; userId: string; expired?: boolean; used?: boolean }>();
  let tokenCalls = 0;
  const fetchFixture: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.origin !== 'https://oauth.example.test' || url.pathname !== '/auth/v1/token' ||
        url.searchParams.get('grant_type') !== 'pkce' || init?.method !== 'POST') {
      throw new Error('Unexpected Auth fixture request');
    }
    tokenCalls++;
    const body = JSON.parse(String(init.body));
    const grant = issued.get(body.auth_code);
    const challenge = createHash('sha256').update(String(body.code_verifier)).digest('base64url');
    if (!grant || grant.used || grant.expired || grant.challenge !== challenge) {
      return Response.json({ error: 'invalid_grant', error_description: 'Fixture rejected code/verifier' }, { status: 400 });
    }
    grant.used = true;
    const user: User = { id: grant.userId, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-09-14T00:00:00Z' };
    return Response.json({ user, access_token: `synthetic-token-${grant.userId}`, refresh_token: `synthetic-refresh-${grant.userId}`, expires_in: 3600, token_type: 'bearer' });
  };
  function client(key: string) {
    const storage = new Map<string, string>();
    const sdk = createClient('https://oauth.example.test', 'synthetic-public-key', {
      auth: { flowType: 'pkce', detectSessionInUrl: false, autoRefreshToken: false, persistSession: true, storageKey: key,
        storage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, value); }, removeItem: key => { storage.delete(key); } },
      },
      global: { fetch: fetchFixture },
    });
    return { sdk, storage };
  }
  async function authorize(sdk: ReturnType<typeof client>['sdk'], code: string, userId: string, expired = false) {
    const response = await sdk.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: 'https://app.example.test/auth/callback', skipBrowserRedirect: true } });
    expect(response.error).toBeNull();
    const url = new URL(response.data.url!);
    expect(url.searchParams.get('code_challenge_method')).toBe('s256');
    issued.set(code, { challenge: url.searchParams.get('code_challenge')!, userId, expired });
  }
  return { client, authorize, calls: () => tokenCalls };
}

test('real SDK refuses a code without its local PKCE verifier before transport', async () => {
  const f = authFixture();
  const { sdk } = f.client('missing-verifier');
  const result = await sdk.auth.exchangeCodeForSession('synthetic-unissued');
  expect(result.error).toBeTruthy();
  expect(result.data.session).toBeNull();
  expect(f.calls()).toBe(0);
});

test('real SDK persists the exchanged session, removes verifier and rejects replay', async () => {
  const f = authFixture();
  const { sdk, storage } = f.client('valid-flow');
  await f.authorize(sdk, 'synthetic-code-a', 'user-a');
  expect((await sdk.auth.getSession()).data.session).toBeNull();
  const result = await sdk.auth.exchangeCodeForSession('synthetic-code-a');
  expect(result.error).toBeNull();
  expect(result.data.session?.user.id).toBe('user-a');
  expect((await sdk.auth.getSession()).data.session?.user.id).toBe('user-a');
  expect(storage.has('valid-flow-code-verifier')).toBe(false);
  const replay = await sdk.auth.exchangeCodeForSession('synthetic-code-a');
  expect(replay.error).toBeTruthy();
  expect(replay.data.session).toBeNull();
  expect(f.calls()).toBe(1);
});

test('independent browser contexts cannot exchange each other codes', async () => {
  const f = authFixture();
  const a = f.client('context-a').sdk;
  const b = f.client('context-b').sdk;
  await Promise.all([f.authorize(a, 'code-a', 'user-a'), f.authorize(b, 'code-b', 'user-b')]);
  const [ab, ba] = await Promise.all([a.auth.exchangeCodeForSession('code-b'), b.auth.exchangeCodeForSession('code-a')]);
  expect(ab.error).toBeTruthy();
  expect(ba.error).toBeTruthy();
  expect((await a.auth.getSession()).data.session).toBeNull();
  expect((await b.auth.getSession()).data.session).toBeNull();
});

test('expired and unknown codes do not create a session with a valid verifier', async () => {
  const f = authFixture();
  for (const code of ['expired-code', 'unknown-code']) {
    const { sdk } = f.client(code);
    await f.authorize(sdk, code === 'unknown-code' ? 'different-code' : code, 'user-a', true);
    const result = await sdk.auth.exchangeCodeForSession(code);
    expect(result.error).toBeTruthy();
    expect((await sdk.auth.getSession()).data.session).toBeNull();
  }
});

test('real SDK email enrollment requests PKCE and the explicit callback without granting a session', async () => {
  const storage = new Map<string, string>();
  let calls = 0;
  const sdk = createClient('https://oauth.example.test', 'synthetic-public-key', {
    auth: { flowType: 'pkce', detectSessionInUrl: false, autoRefreshToken: false, storageKey: 'email-enrollment',
      storage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, value); }, removeItem: key => { storage.delete(key); } },
    },
    global: { fetch: async (input, init) => {
      const url = new URL(String(input));
      expect(url.origin).toBe('https://oauth.example.test');
      expect(url.pathname).toBe('/auth/v1/signup');
      expect(url.searchParams.get('redirect_to')).toBe('https://app.example.test/auth/callback');
      expect(init?.method).toBe('POST');
      const body = JSON.parse(String(init?.body));
      expect(body.code_challenge_method).toBe('s256');
      expect(body.code_challenge).toMatch(/^[\w-]+$/);
      expect(body).not.toHaveProperty('role');
      expect(body).not.toHaveProperty('accepted_ip');
      calls++;
      return Response.json({ id: 'unconfirmed-user-fixture', aud: 'authenticated', identities: [] });
    } },
  });
  const result = await sdk.auth.signUp({ email: 'new-local-fixture@example.test', password: 'local-fixture-only', options: { emailRedirectTo: 'https://app.example.test/auth/callback' } });
  expect(result.error).toBeNull();
  expect(result.data.session).toBeNull();
  expect((await sdk.auth.getSession()).data.session).toBeNull();
  expect(calls).toBe(1);
  expect(storage.has('email-enrollment-code-verifier')).toBe(true);
});
