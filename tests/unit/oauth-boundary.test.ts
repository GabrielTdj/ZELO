import { expect, test } from '@playwright/test';
import { supabase } from '../../src/lib/supabase';
import type { User } from '@supabase/supabase-js';
import { completeOAuthCallback, type OAuthCallbackDependencies } from '../../src/lib/oauth-callback';
import { buildAuthRedirectUrl, configuredSocialProviders, oauthAuthorizationUrl, oauthDestination } from '../../src/lib/oauth-policy';

const user: User = { id: 'user-a', aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-09-14T00:00:00Z' };

function fixture(overrides: Partial<OAuthCallbackDependencies> = {}) {
  const calls = { exchanges: 0, profiles: 0, clears: 0 };
  const dependencies: OAuthCallbackDependencies = {
    exchange: async () => { calls.exchanges++; return { data: { session: { access_token: 'synthetic-access-a', user } }, error: null }; },
    getUser: async () => ({ data: { user }, error: null }),
    profile: async id => { calls.profiles++; return { data: { id, client_id: 'tenant-a', role: 'user' }, error: null }; },
    clearSession: async () => { calls.clears++; return { error: null }; },
    ...overrides,
  };
  return { calls, dependencies };
}

test('OAuth test adapter rejects a callback code that was never issued', async () => {
  const { data, error } = await supabase.auth.exchangeCodeForSession('not-an-issued-code');
  expect(error).toBeTruthy();
  expect(data.session).toBeNull();
});

test('social providers require an explicit valid allowlist', () => {
  expect(configuredSocialProviders(undefined)).toEqual([]);
  expect(configuredSocialProviders('')).toEqual([]);
  expect(configuredSocialProviders('google,invalid')).toEqual([]);
  expect(configuredSocialProviders('google, apple,google')).toEqual(['google', 'apple']);
});

for (const next of ['https://evil.test', '//evil.test', '/\\evil.test', '/%2fevil.test', '/auth/callback', '/login', '/admin', '/dashboard/../../login', '/dashboard\n/ads']) {
  test(`redirect input fails closed: ${JSON.stringify(next)}`, () => {
    expect(oauthDestination(next, 'tenant-a')).toBe('/dashboard?clientId=tenant-a');
  });
}

test('navigation hints never choose the tenant', () => {
  expect(oauthDestination('/dashboard/ads?clientId=tenant-b&view=monthly', 'tenant-a'))
    .toBe('/dashboard/ads?view=monthly&clientId=tenant-a');
  expect(oauthDestination('/dashboard?clientId=tenant-b', null)).toBe('/dashboard');
});

test('admin navigation requires an already verified admin profile', () => {
  expect(oauthDestination('/admin', 'tenant-a', 'user')).toBe('/dashboard?clientId=tenant-a');
  expect(oauthDestination('/admin', 'tenant-a', 'admin')).toBe('/admin');
});

test('auth callbacks are generated only for loopback or the exact configured app origin', () => {
  expect(buildAuthRedirectUrl('http://127.0.0.1:3005', '/auth/callback')).toBe('http://127.0.0.1:3005/auth/callback');
  expect(buildAuthRedirectUrl('https://app.example.test', '/auth/reset-password')).toBeNull();
  expect(buildAuthRedirectUrl('https://app.example.test', '/auth/reset-password', 'https://app.example.test/')).toBe('https://app.example.test/auth/reset-password');
  expect(buildAuthRedirectUrl('https://app.example.test/path', '/auth/callback', 'https://app.example.test/')).toBeNull();
});

test('authorization navigation only permits the configured Supabase authorize endpoint', () => {
  const configured = 'https://auth.example.test';
  expect(oauthAuthorizationUrl(`${configured}/auth/v1/authorize?provider=google`, configured)).toBeTruthy();
  for (const url of [null, '/dashboard', 'https://evil.test/auth/v1/authorize', 'https://auth.example.test.evil.test/auth/v1/authorize', `${configured}/other`, 'http://auth.example.test/auth/v1/authorize']) {
    expect(oauthAuthorizationUrl(url, configured)).toBeNull();
  }
});

for (const [index, suffix] of ['', '?code=', '?code=a&code=b', '?code=a&next=/admin&next=/dashboard', '?code=a&unexpected=value', '#access_token=untrusted', '?error=denied&error_description=PRIVATE_VALUE'].entries()) {
  test(`invalid or denied callback never exchanges or queries: case ${index}`, async () => {
    const f = fixture();
    const result = await completeOAuthCallback(`https://app.example.test/auth/callback${suffix}`, f.dependencies);
    expect(result.status).toBe('failed');
    expect(f.calls).toEqual({ exchanges: 0, profiles: 0, clears: 0 });
    expect(JSON.stringify(result)).not.toContain('PRIVATE_VALUE');
  });
}

test('malformed callback input fails closed without invoking Auth', async () => {
  const f = fixture();
  expect(await completeOAuthCallback('not-a-url', f.dependencies)).toEqual({ status: 'failed', reason: 'invalid_callback' });
  expect(f.calls).toEqual({ exchanges: 0, profiles: 0, clears: 0 });
});

test('a session returned alongside an exchange error is cleaned up', async () => {
  const f = fixture({ exchange: async () => ({ data: { session: { access_token: 'synthetic-access-a', user } }, error: { message: 'provider failure' } }) });
  expect(await completeOAuthCallback('https://app.example.test/auth/callback?code=valid', f.dependencies))
    .toEqual({ status: 'failed', reason: 'exchange_failed' });
  expect(f.calls.clears).toBe(1);
});

test('successful exchange requires verified identity and a matching existing profile', async () => {
  const f = fixture();
  expect(await completeOAuthCallback('https://app.example.test/auth/callback?code=valid&next=/dashboard?clientId=tenant-b', f.dependencies))
    .toEqual({ status: 'authenticated', destination: '/dashboard?clientId=tenant-a' });
  expect(f.calls).toEqual({ exchanges: 1, profiles: 1, clears: 0 });
});

test('exchange failure does not fall back to a prior session', async () => {
  const f = fixture({ exchange: async () => ({ data: { session: null }, error: { message: 'secret-provider-detail' } }) });
  expect(await completeOAuthCallback('https://app.example.test/auth/callback?code=bad', f.dependencies))
    .toEqual({ status: 'failed', reason: 'exchange_failed' });
  expect(f.calls.profiles).toBe(0);
});

test('mismatched verified identity clears only the new session and never queries a profile', async () => {
  const f = fixture({ getUser: async () => ({ data: { user: { id: 'user-b' } }, error: null }) });
  expect(await completeOAuthCallback('https://app.example.test/auth/callback?code=valid', f.dependencies))
    .toEqual({ status: 'failed', reason: 'session_invalid' });
  expect(f.calls.profiles).toBe(0);
  expect(f.calls.clears).toBe(1);
});

for (const profile of [null, { id: 'user-b', role: 'admin', client_id: 'tenant-b' }, { id: 'user-a', role: 'root', client_id: null }]) {
  test(`missing or unauthorized profile is not provisioned: ${profile?.id ?? 'missing'}/${profile?.role ?? 'none'}`, async () => {
    const f = fixture({ profile: async () => ({ data: profile, error: null }) });
    expect(await completeOAuthCallback('https://app.example.test/auth/callback?code=valid', f.dependencies))
      .toEqual({ status: 'failed', reason: 'profile_unavailable' });
    expect(f.calls.clears).toBe(1);
  });
}

test('profile infrastructure errors and failed session cleanup remain explicit', async () => {
  const f = fixture({ profile: async () => { throw new Error('private-db-detail'); }, clearSession: async () => ({ error: new Error('offline') }) });
  expect(await completeOAuthCallback('https://app.example.test/auth/callback?code=valid', f.dependencies))
    .toEqual({ status: 'failed', reason: 'cleanup_failed' });
});
