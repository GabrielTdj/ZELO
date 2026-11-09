import { test, expect } from '@playwright/test';
import { createPasswordRecoveryFlow, requestPasswordRecovery, validRecoveryPassword, type RecoveryClient } from '../../src/lib/password-recovery';

const callback = 'https://app.example.test/auth/reset-password?code=synthetic-code';
const requestOrigin = 'http://127.0.0.1:3005';
const password = 'Synthetic-new-password-123';
function fixture(overrides: Partial<RecoveryClient> = {}) {
  const calls = { exchange: 0, verify: 0, update: 0, clear: 0, request: 0 };
  const client: RecoveryClient = {
    mode: 'real',
    async request() { calls.request++; return { error: null }; },
    async exchange() { calls.exchange++; return { session: { userId: 'actor-a', accessToken: 'synthetic-recovery-token' }, redirectType: 'recovery', error: null }; },
    async verify() { calls.verify++; return { userId: 'actor-a', error: null }; },
    async update(session) { calls.update++; expect(session.userId).toBe('actor-a'); return { userId: 'actor-a', error: null }; },
    async clear() { calls.clear++; return { error: null }; },
    ...overrides,
  };
  return { client, calls, flow: createPasswordRecoveryFlow(client) };
}

test('request validates email and pins redirect without exposing account existence or delivery', async () => {
  const f = fixture();
  for (const email of ['', 'bad', 'a@b', 'a\n@b.test', 'a'.repeat(255) + '@b.test']) expect((await requestPasswordRecovery(f.client, email, requestOrigin)).status).toBe('invalid_email');
  expect(f.calls.request).toBe(0);
  f.client.request = async (email, redirect) => {
    expect(['exists@example.test', 'unknown@example.test']).toContain(email);
    expect(redirect).toBe(`${requestOrigin}/auth/reset-password`);
    return { error: null, simulatedLink: 'https://evil.test/not-allowed-in-real' };
  };
  for (const email of ['exists@example.test', 'unknown@example.test']) expect(await requestPasswordRecovery(f.client, email, requestOrigin)).toEqual({ status: 'accepted', simulatedLink: undefined });
  expect((await requestPasswordRecovery(f.client, 'exists@example.test', `${requestOrigin}/redirect`)).status).toBe('unavailable');
  expect((await requestPasswordRecovery(f.client, 'exists@example.test', 'https://evil.test')).status).toBe('unavailable');
});

test('rate limits, thrown transport, configuration errors and fixture requests never claim mail delivered', async () => {
  for (const status of [429, 500]) {
    const f = fixture({ request: async () => ({ error: { status } }) });
    expect((await requestPasswordRecovery(f.client, 'a@example.test', requestOrigin)).status).toBe(status === 429 ? 'rate_limited' : 'unavailable');
  }
  const thrown = fixture({ request: async () => { throw new Error('secret-provider-details'); } });
  expect(await requestPasswordRecovery(thrown.client, 'a@example.test', requestOrigin)).toEqual({ status: 'unavailable' });
  expect((await requestPasswordRecovery(fixture({ mode: 'simulated' }).client, 'a@example.test', requestOrigin)).status).toBe('simulated');
});

for (const suffix of ['', '?code=', '?code=a&code=b', '?code=a&next=https://evil.test', '?code=a&userId=b', '?error=denied', '?code=a#access_token=fake', '?code=space%20code']) {
  test(`invalid callback ${suffix || 'without code'} cannot exchange or update`, async () => {
    const f = fixture();
    expect(await f.flow.open('https://app.example.test/auth/reset-password' + suffix)).toEqual({ status: 'failed', reason: 'invalid_link' });
    expect(await f.flow.update(password, password)).toEqual({ status: 'session_invalid' });
    expect(f.calls.exchange).toBe(0);
    expect(f.calls.update).toBe(0);
  });
}

test('ordinary session/OAuth code does not grant recovery, even when user is otherwise valid', async () => {
  for (const redirectType of [null, 'signup', 'oauth']) {
    const f = fixture({ exchange: async () => ({ session: { userId: 'actor-a', accessToken: 'ordinary-session' }, redirectType, error: null }) });
    expect(await f.flow.open(callback)).toEqual({ status: 'failed', reason: 'wrong_flow' });
    expect(await f.flow.update(password, password)).toEqual({ status: 'session_invalid' });
    expect(f.calls.update).toBe(0);
    expect(f.calls.clear).toBe(1);
  }
});

test('missing, expired, used and rejected grants fail closed and clear any isolated recovery state', async () => {
  for (const session of [null, { userId: 'actor-a', accessToken: '' }]) {
    const f = fixture({ exchange: async () => ({ session, redirectType: 'recovery', error: { code: 'invalid_grant' } }) });
    expect((await f.flow.open(callback)).status).toBe('failed');
    expect(f.calls.clear).toBe(1);
    expect(f.calls.update).toBe(0);
  }
});

test('server verification mismatch/anonymous prevents password changes and isolates actor A from B', async () => {
  for (const userId of [null, 'actor-b']) {
    const f = fixture({ verify: async () => ({ userId, error: null }) });
    expect(await f.flow.open(callback)).toEqual({ status: 'failed', reason: 'session_invalid' });
    expect(f.calls.update).toBe(0);
  }
});

test('one exchange under duplicate effects; one successful update; consumed grant cannot be replayed', async () => {
  const f = fixture();
  const opened = await Promise.all([f.flow.open(callback), f.flow.open(callback)]);
  expect(opened).toEqual([{ status: 'ready' }, { status: 'ready' }]);
  expect(f.calls.exchange).toBe(1);
  expect(await f.flow.update(password, password)).toEqual({ status: 'updated', cleanupFailed: false });
  expect(await f.flow.update(password, password)).toEqual({ status: 'session_invalid' });
  expect(f.calls.update).toBe(1);
  expect(f.calls.clear).toBe(1);
});

test('length and mismatch have zero effects; concurrent submit never duplicates the update', async () => {
  const f = fixture();
  await f.flow.open(callback);
  for (const [value, confirmation] of [['short', 'short'], [password, 'different'], ['x'.repeat(129), 'x'.repeat(129)]]) expect(await f.flow.update(value, confirmation)).toEqual({ status: 'invalid_password' });
  expect(f.calls.update).toBe(0);
  const responses = await Promise.all([f.flow.update(password, password), f.flow.update(password, password)]);
  expect(responses.map(result => result.status).sort()).toEqual(['busy', 'updated']);
  expect(f.calls.update).toBe(1);
  expect(validRecoveryPassword('🔐'.repeat(6), '🔐'.repeat(6))).toBe(false);
});

test('identity is revalidated immediately before update; changed identity expires capability', async () => {
  const f = fixture();
  await f.flow.open(callback);
  f.client.verify = async () => ({ userId: 'actor-b', error: null });
  expect(await f.flow.update(password, password)).toEqual({ status: 'session_invalid' });
  expect(f.calls.update).toBe(0);
});

test('weak/same password rejection permits correction but uncertain update never retries', async () => {
  const f = fixture();
  await f.flow.open(callback);
  for (const code of ['weak_password', 'same_password']) {
    f.client.update = async () => ({ userId: null, error: { code } });
    expect(await f.flow.update(password, password)).toEqual({ status: 'password_rejected' });
  }
  f.client.update = async () => { throw new Error('acknowledgement lost'); };
  expect(await f.flow.update(password, password)).toEqual({ status: 'indeterminate' });
  expect(await f.flow.update(password, password)).toEqual({ status: 'session_invalid' });
});

test('wrong update actor/empty response/server failure are not success; expired or switched session is invalid', async () => {
  for (const result of [{ userId: 'actor-b', error: null }, { userId: null, error: null }, { userId: null, error: { status: 500 } }, { userId: null, error: { status: 401 } }, { userId: null, error: { code: 'SESSION_CHANGED' } }]) {
    const f = fixture({ update: async () => result });
    await f.flow.open(callback);
    expect((await f.flow.update(password, password)).status).toBe(result.error?.status === 401 || result.error?.code === 'SESSION_CHANGED' ? 'session_invalid' : 'indeterminate');
  }
});

test('cleanup failure after confirmed update is explicit; fixture never claims a real password change', async () => {
  const f = fixture({ mode: 'simulated', clear: async () => ({ error: { status: 503 } }) });
  await f.flow.open(callback);
  expect(await f.flow.update(password, password)).toEqual({ status: 'simulated', cleanupFailed: true });
  const invalid = fixture({ verify: async () => ({ userId: null, error: null }), clear: async () => { throw new Error('cleanup error'); } });
  expect(await invalid.flow.open(callback)).toEqual({ status: 'failed', reason: 'cleanup_failed' });
});
