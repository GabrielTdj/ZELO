import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { createAuthenticatedHeaders } from '../../src/lib/auth';
import { validateApiSession } from '../../src/lib/security';
import { createRequestSupabaseClient } from '../../src/lib/supabase-request';
import { hasApiBearerCredential } from '../../src/proxy';

interface FixtureIdentity {
  userId: string;
  clientId: string;
  role: 'admin' | 'user';
  authError?: 'expired' | 'invalid';
  profileMissing?: boolean;
}

function createSupabaseFixture(identities: Record<string, FixtureIdentity>) {
  const observed: Array<{ path: string; authorization: string | null }> = [];

  const fixtureFetch: typeof fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const headers = new Headers(input instanceof Request ? input.headers : undefined);
    new Headers(init?.headers).forEach((value, key) => headers.set(key, value));
    const authorization = headers.get('authorization');
    observed.push({ path: url.pathname, authorization });
    const token = authorization?.replace(/^Bearer /, '') ?? '';
    const identity = identities[token];

    if (url.pathname === '/auth/v1/user') {
      if (!identity || identity.authError) {
        return new Response(JSON.stringify({
          code: 'bad_jwt',
          msg: identity?.authError === 'expired' ? 'JWT expired' : 'Invalid JWT',
        }), { status: 401, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify({
        id: identity.userId,
        aud: 'authenticated',
        role: 'authenticated',
        email: `${identity.userId}@example.test`,
        created_at: '2026-09-09T00:00:00.000Z',
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }

    if (url.pathname === '/rest/v1/user_profiles') {
      if (!identity || identity.profileMissing) {
        return new Response(JSON.stringify({
          code: 'PGRST116',
          details: 'The result contains 0 rows',
          hint: null,
          message: 'JSON object requested, multiple (or no) rows returned',
        }), { status: 406, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify({
        id: identity.userId,
        client_id: identity.clientId,
        role: identity.role,
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }

    return new Response(JSON.stringify({ message: 'Unexpected fixture request' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  };

  return {
    observed,
    createClient: (token: string) => createRequestSupabaseClient(token, {
      supabaseUrl: 'https://request-fixture.supabase.co',
      supabaseAnonKey: 'fixture-anon-key',
      fetch: fixtureFetch,
    }),
  };
}

function requestWithBearer(token?: string) {
  return new NextRequest('http://local/api/dashboard/stats', {
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
  });
}

test.describe('per-request Supabase session boundary', () => {
  test('browser API transport uses Bearer in real mode and synthetic identity only in explicit test mode', () => {
    const session = {
      access_token: 'browser-token-a',
      user: { id: 'user-a' },
    } as Parameters<typeof createAuthenticatedHeaders>[0];
    const realHeaders = createAuthenticatedHeaders(session, false, { 'x-zelo-test-user-id': 'spoofed' });
    const testHeaders = createAuthenticatedHeaders(session, true, { authorization: 'Bearer stale-real-token' });
    expect(realHeaders.get('authorization')).toBe('Bearer browser-token-a');
    expect(realHeaders.has('x-zelo-test-user-id')).toBe(false);
    expect(testHeaders.get('x-zelo-test-user-id')).toBe('user-a');
    expect(testHeaders.has('authorization')).toBe(false);
  });

  test('valid Bearer authenticates and the same credential reaches the RLS profile query', async () => {
    const fixture = createSupabaseFixture({
      'token-a': { userId: 'user-a', clientId: 'tenant-a', role: 'admin' },
    });
    const result = await validateApiSession(requestWithBearer('token-a'), {
      useRealSessionTransport: true,
      createRequestClient: fixture.createClient,
    });

    expect(result).toMatchObject({
      authorized: true,
      userId: 'user-a',
      profile: { id: 'user-a', client_id: 'tenant-a', role: 'admin' },
    });
    expect(fixture.observed.map((entry) => entry.path)).toEqual([
      '/auth/v1/user',
      '/rest/v1/user_profiles',
    ]);
    expect(fixture.observed.every((entry) => entry.authorization === 'Bearer token-a')).toBe(true);
  });

  test('missing, malformed, invalid, expired and profile-less sessions fail closed', async () => {
    const fixture = createSupabaseFixture({
      invalid: { userId: 'invalid', clientId: 'tenant-a', role: 'user', authError: 'invalid' },
      expired: { userId: 'expired', clientId: 'tenant-a', role: 'user', authError: 'expired' },
      orphan: { userId: 'orphan', clientId: 'tenant-a', role: 'user', profileMissing: true },
    });
    const dependencies = { useRealSessionTransport: true as const, createRequestClient: fixture.createClient };

    expect(await validateApiSession(requestWithBearer(), dependencies)).toEqual({ authorized: false });
    expect(await validateApiSession(new NextRequest('http://local/api/dashboard/stats', {
      headers: { authorization: 'Basic invalid' },
    }), dependencies)).toEqual({ authorized: false });
    expect(await validateApiSession(requestWithBearer('invalid'), dependencies)).toEqual({ authorized: false });
    expect(await validateApiSession(requestWithBearer('expired'), dependencies)).toEqual({ authorized: false });
    expect(await validateApiSession(requestWithBearer('orphan'), dependencies)).toEqual({ authorized: false });
  });

  test('concurrent tenant A and B requests keep independent Auth and profile credentials', async () => {
    const fixture = createSupabaseFixture({
      'token-a': { userId: 'user-a', clientId: 'tenant-a', role: 'admin' },
      'token-b': { userId: 'user-b', clientId: 'tenant-b', role: 'user' },
    });
    const dependencies = { useRealSessionTransport: true as const, createRequestClient: fixture.createClient };
    const [tenantA, tenantB] = await Promise.all([
      validateApiSession(requestWithBearer('token-a'), dependencies),
      validateApiSession(requestWithBearer('token-b'), dependencies),
    ]);

    expect(tenantA).toMatchObject({ authorized: true, userId: 'user-a', profile: { client_id: 'tenant-a', role: 'admin' } });
    expect(tenantB).toMatchObject({ authorized: true, userId: 'user-b', profile: { client_id: 'tenant-b', role: 'user' } });
    const pathsByToken = new Map<string, string[]>();
    for (const entry of fixture.observed) {
      const paths = pathsByToken.get(entry.authorization ?? '') ?? [];
      paths.push(entry.path);
      pathsByToken.set(entry.authorization ?? '', paths);
    }
    expect(pathsByToken.get('Bearer token-a')).toEqual(['/auth/v1/user', '/rest/v1/user_profiles']);
    expect(pathsByToken.get('Bearer token-b')).toEqual(['/auth/v1/user', '/rest/v1/user_profiles']);
  });

  test('proxy Bearer gate does not accept cookie-only or malformed credentials', () => {
    const cookieOnly = new NextRequest('http://local/api/dashboard/stats', {
      headers: { cookie: 'sb-project-auth-token=untrusted' },
    });
    const malformed = new NextRequest('http://local/api/dashboard/stats', {
      headers: { authorization: 'Bearer token-a extra' },
    });
    expect(hasApiBearerCredential(cookieOnly)).toBe(false);
    expect(hasApiBearerCredential(malformed)).toBe(false);
    expect(hasApiBearerCredential(requestWithBearer('token-a'))).toBe(true);
  });

  test('administrative capability is server-only and absent from the browser client module', () => {
    const root = process.cwd();
    const adminSource = readFileSync(path.join(root, 'src/lib/supabase-admin.ts'), 'utf8');
    const browserSource = readFileSync(path.join(root, 'src/lib/supabase-browser.ts'), 'utf8');
    const sharedSource = readFileSync(path.join(root, 'src/lib/supabase.ts'), 'utf8');
    expect(adminSource).toMatch(/^import 'server-only';/);
    expect(adminSource).toContain('SUPABASE_SERVICE_ROLE_KEY');
    expect(browserSource).not.toContain('supabaseAdmin');
    expect(browserSource).not.toContain('SERVICE_ROLE');
    expect(sharedSource).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
    expect(sharedSource).not.toContain('supabaseAdmin');
  });
});
