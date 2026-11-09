import { test, expect } from '@playwright/test';
import { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../src/types/database.types';
import { ACCOUNT_DELETION_CONFIRMATION, handleAccountDeletion, type AccountDeletionAdapter, type AccountDeletionDependencies, type Presence } from '../../src/lib/account-deletion';
import { accountDeletionSupabaseAdapter } from '../../src/lib/account-deletion-supabase';
import { parseAccountDeletionStatus } from '../../src/lib/account-deletion-contract';

const actor = '82000000-0000-4000-8000-000000000001';
const other = '82000000-0000-4000-8000-000000000002';
const authenticated = { authorized: true, userId: actor, profile: { id: actor, role: 'user' } };
const request = (url = '', init: ConstructorParameters<typeof NextRequest>[1] = {}) => new NextRequest('http://localhost/api/user/delete' + url, {
  method: 'DELETE', headers: { 'x-zelo-account-deletion-confirmation': ACCOUNT_DELETION_CONFIRMATION }, ...init,
});
const records = (value: Presence) => ({ profile: value, consentReceipt: value });

function fixture(overrides: Partial<AccountDeletionAdapter> = {}) {
  let deleted = false;
  const effects: string[] = [];
  const adapter: AccountDeletionAdapter = {
    mode: 'real',
    async deleteAuth(id) { effects.push(id); deleted = true; },
    async observeAuth() { return deleted ? 'absent' : 'present'; },
    async observeRecords() { return records(deleted ? 'absent' : 'present'); },
    ...overrides,
  };
  const deps: AccountDeletionDependencies = { authenticate: async () => authenticated, createAdapter: () => adapter };
  return { deps, effects, adapter };
}

test('anonymous, missing/mismatched profile and unsupported role cannot acquire admin capability', async () => {
  for (const auth of [{ authorized: false }, { authorized: true, userId: actor }, { ...authenticated, profile: { id: other, role: 'admin' } }, { ...authenticated, profile: { id: actor, role: 'owner' } }]) {
    let acquired = false;
    const response = await handleAccountDeletion(request(), { authenticate: async () => auth, createAdapter: () => { acquired = true; throw new Error('unexpected'); } });
    expect([401, 403]).toContain(response.status);
    expect(await response.json()).toMatchObject({ success: false, status: 'failed' });
    expect(acquired).toBe(false);
  }
});

for (const role of ['user', 'admin']) {
  test(`${role} can delete only their own identity with verified cascade, without echoing personal IDs`, async () => {
    const { deps, effects } = fixture();
    deps.authenticate = async () => ({ ...authenticated, profile: { id: actor, role } });
    const response = await handleAccountDeletion(request(), deps);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    const body = await response.json();
    expect(body).toMatchObject({ success: true, status: 'deleted', scope: 'own_account_v1', stages: { auth: 'absent', profile: 'absent', consentReceipt: 'absent' } });
    expect(body.retained).toEqual(['company_data', 'provider_data', 'audit_history']);
    expect(JSON.stringify(body)).not.toContain(actor);
    expect(effects).toEqual([actor]);
  });
}

test('cross-tenant/other-user selectors, body and missing/obsolete confirmation have zero effects', async () => {
  for (const req of [request('?userId=' + other), request('?clientId=other-tenant'), request('?scope=company'), request('', { body: JSON.stringify({ userId: other }) }), request('', { headers: {} }), request('', { headers: { 'x-zelo-account-deletion-confirmation': 'DELETE_ALL' } })]) {
    const { deps, effects } = fixture();
    let acquired = false;
    const get = deps.createAdapter;
    deps.createAdapter = () => { acquired = true; return get(); };
    const response = await handleAccountDeletion(req, deps);
    expect([400, 409]).toContain(response.status);
    expect(acquired).toBe(false);
    expect(effects).toEqual([]);
  }
});

test('missing config/schema/privilege fails BEFORE Auth or profile mutation', async () => {
  for (const failingStep of ['adapter', 'profile', 'receipt', 'query']) {
    const { deps, effects, adapter } = fixture();
    if (failingStep === 'adapter') deps.createAdapter = () => { throw new Error('sensitive-config-detail'); };
    else adapter.observeRecords = async () => {
      if (failingStep === 'query') throw new Error('sensitive-query-detail');
      return { profile: failingStep === 'profile' ? 'unknown' : 'present', consentReceipt: failingStep === 'receipt' ? 'unknown' : 'present' };
    };
    const response = await handleAccountDeletion(request(), deps);
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: 'failed', code: 'PREFLIGHT_FAILED', success: false });
    expect(effects).toEqual([]);
  }
});

test('empty streamed body is allowed but hidden bytes with Content-Length zero are rejected', async () => {
  const empty = fixture();
  expect((await handleAccountDeletion(request('', { body: '' }), empty.deps)).status).toBe(200);
  expect(empty.effects).toEqual([actor]);
  const hidden = fixture();
  const response = await handleAccountDeletion(request('', { body: ' ', headers: { 'content-length': '0', 'x-zelo-account-deletion-confirmation': ACCOUNT_DELETION_CONFIRMATION } }), hidden.deps);
  expect(response.status).toBe(400);
  expect(hidden.effects).toEqual([]);
});

for (const throws of [false, true]) {
  test(`Auth still present is failure even when delete ${throws ? 'throws' : 'acknowledges success'}`, async () => {
    const { deps, effects, adapter } = fixture({ observeAuth: async () => 'present' });
    if (throws) adapter.deleteAuth = async id => { effects.push(id); throw new Error('private-auth-error'); };
    const response = await handleAccountDeletion(request(), deps);
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: 'failed', success: false, code: 'AUTH_DELETE_NOT_CONFIRMED' });
    expect(effects).toEqual([actor]);
  });
}

test('unknown or thrown Auth observation stays indeterminate with no automatic deletion retry', async () => {
  for (const throws of [false, true]) {
    const { deps, effects } = fixture({ observeAuth: async () => { if (throws) throw new Error('secret'); return 'unknown'; } });
    const response = await handleAccountDeletion(request(), deps);
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: 'indeterminate', success: false, stages: { auth: 'unknown' } });
    expect(effects).toEqual([actor]);
  }
});

for (const stage of ['profile', 'consentReceipt'] as const) {
  for (const state of ['present', 'unknown'] as const) {
    test(`Auth gone but ${stage} ${state} is partial, never success`, async () => {
      let reads = 0;
      const { deps, effects } = fixture({ observeRecords: async () => ++reads === 1 ? records('present') : { ...records('absent'), [stage]: state } });
      const response = await handleAccountDeletion(request(), deps);
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({ status: 'partial', success: false, stages: { auth: 'absent', [stage]: state } });
      expect(effects).toEqual([actor]);
    });
  }
}

test('transport failure after confirmed cascade and concurrent already-deleted result reconcile safely', async () => {
  const { deps, effects } = fixture({
    deleteAuth: async id => { effects.push(id); throw new Error('response lost or user_not_found'); },
    observeAuth: async () => 'absent', observeRecords: async () => records('absent'),
  });
  const responses = await Promise.all([handleAccountDeletion(request(), deps), handleAccountDeletion(request(), deps)]);
  for (const response of responses) expect(await response.json()).toMatchObject({ status: 'deleted', success: true });
  expect(effects).toEqual([actor, actor]); // One attempt per request, never a retry loop.
});

test('fixture state is explicitly simulated, never real account deletion success', async () => {
  const { deps } = fixture({ mode: 'simulated' });
  expect(await (await handleAccountDeletion(request(), deps)).json()).toMatchObject({ status: 'simulated', success: false, code: 'TEST_SIMULATION_ONLY' });
});

function sdkFixture(fetcher: typeof fetch) {
  return accountDeletionSupabaseAdapter(createClient<Database>('https://contract.invalid', 'synthetic-admin-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: fetcher },
  }));
}

test('real SDK contract performs one hard DELETE of own actor, verification GET, and scoped HEADs only', async () => {
  const calls: { method: string; path: string; body: string | undefined; query: string }[] = [];
  let deleted = false;
  const adapter = sdkFixture(async (input, init) => {
    const url = new URL(String(input));
    const method = init?.method ?? 'GET';
    calls.push({ method, path: url.pathname, query: url.search, body: init?.body?.toString() });
    if (method === 'HEAD') return new Response(null, { headers: { 'content-range': `*/${deleted ? 0 : 1}` } });
    if (method === 'DELETE') { deleted = true; return Response.json({ user: { id: actor } }); }
    return Response.json({ code: 'user_not_found', msg: 'User not found' }, { status: 404, headers: { 'x-supabase-api-version': '2024-01-01' } });
  });
  const response = await handleAccountDeletion(request(), { authenticate: async () => authenticated, createAdapter: () => adapter });
  expect(await response.json()).toMatchObject({ status: 'deleted', success: true });
  expect(calls.filter(call => call.method === 'DELETE')).toEqual([{ method: 'DELETE', path: `/auth/v1/admin/users/${actor}`, query: '', body: JSON.stringify({ should_soft_delete: false }) }]);
  expect(calls.filter(call => call.method === 'GET')).toHaveLength(1);
  expect(calls.filter(call => call.method === 'HEAD')).toHaveLength(4);
  for (const call of calls.filter(call => call.method === 'HEAD')) {
    expect(call.query).toContain((call.path.endsWith('user_profiles') ? 'id' : 'actor_id') + '=eq.' + actor);
  }
  expect(calls.some(call => call.method === 'PATCH' || call.method === 'POST')).toBe(false);
});

test('SDK 404 without exact code, forbidden, server error and malformed user are NOT confirmed absence', async () => {
  for (const [status, body] of [[404, { msg: 'not found' }], [403, { code: 'user_not_found' }], [500, { code: 'user_not_found' }], [200, {}], [200, { user: { id: other } }]] as const) {
    const adapter = sdkFixture(async () => Response.json(body, { status, headers: { 'x-supabase-api-version': '2024-01-01' } }));
    expect(await adapter.observeAuth(actor)).toBe('unknown');
  }
});

test('browser contract rejects unverified success, simulation in real runtime, missing cleanup and wrong HTTP status', () => {
  const confirmed = { status: 'deleted', success: true, scope: 'own_account_v1', stages: { auth: 'absent', profile: 'absent', consentReceipt: 'absent' } };
  expect(parseAccountDeletionStatus(confirmed, true, false)).toBe('deleted');
  expect(parseAccountDeletionStatus(confirmed, true, true)).toBeNull();
  expect(parseAccountDeletionStatus(confirmed, false, false)).toBeNull();
  for (const invalid of [null, {}, { success: true }, { ...confirmed, scope: 'company' }, { ...confirmed, stages: {} }, { ...confirmed, stages: { ...confirmed.stages, profile: 'unknown' } }]) expect(parseAccountDeletionStatus(invalid, true, false)).toBeNull();
  const simulated = { ...confirmed, status: 'simulated', success: false };
  expect(parseAccountDeletionStatus(simulated, true, true)).toBe('simulated');
  expect(parseAccountDeletionStatus(simulated, true, false)).toBeNull();
});
