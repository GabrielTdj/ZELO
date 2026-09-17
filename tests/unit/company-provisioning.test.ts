import { test, expect } from '@playwright/test';
import { NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { COMPANY_PRIVACY_VERSION, COMPANY_TERMS_VERSION, parseCompanyProvisioningInput } from '../../src/lib/company-provisioning-policy';
import { handleCompanyProvisioning, type CompanyProvisioningDependencies } from '../../src/lib/company-provisioning-handler';
import { createRequestRpcClient } from '../../src/lib/supabase-request';
import { getPlanPermissions } from '../../src/lib/plan-gates';

const input = { requestId: '81000000-0000-4000-8000-000000000001', name: 'Empresa de teste', slug: 'empresa-de-teste', acceptTerms: true, termsVersion: COMPANY_TERMS_VERSION, privacyVersion: COMPANY_PRIVACY_VERSION };
const actorId = '82000000-0000-4000-8000-000000000001';
const clientId = '83000000-0000-4000-8000-000000000001';
const request = (body: unknown = input, contentType = 'application/json') => new NextRequest('http://localhost/api/admin/companies', { method: 'POST', headers: { 'Content-Type': contentType }, body: JSON.stringify(body) });
const authenticated = { authorized: true, userId: actorId, profile: { id: actorId, role: 'admin', client_id: null } };

for (const [label, override] of Object.entries({
  targetTenant: { clientId }, targetUser: { userId: randomUUID() }, roleEscalation: { role: 'admin' },
  noConsent: { acceptTerms: false }, truthyConsent: { acceptTerms: 'true' }, staleTerms: { termsVersion: 'old' }, stalePrivacy: { privacyVersion: null },
  blankName: { name: ' ' }, longName: { name: 'a'.repeat(121) }, controlName: { name: 'Empresa\nInjected' },
  invalidSlug: { slug: '../tenant' }, longSlug: { slug: 'a'.repeat(64) }, invalidKey: { requestId: 'not-a-uuid' },
})) {
  test(`provisioning rejects ${label} before persistence`, async () => {
    let effects = 0;
    const response = await handleCompanyProvisioning(request({ ...input, ...override }), {
      authenticate: async () => authenticated,
      provision: async () => { effects++; return { result: { clientId, replayed: false, mode: 'persisted' } }; },
    });
    expect(response.status).toBe(400);
    expect(effects).toBe(0);
  });
}

test('unauthenticated, missing/mismatched profile and insufficient role never reach persistence', async () => {
  for (const auth of [{ authorized: false }, { authorized: true, userId: actorId }, { ...authenticated, profile: { ...authenticated.profile, id: randomUUID() } }, { ...authenticated, profile: { ...authenticated.profile, role: 'user' } }]) {
    let effects = 0;
    const response = await handleCompanyProvisioning(request(), { authenticate: async () => auth, provision: async () => { effects++; return { errorCode: 'UNEXPECTED' }; } });
    expect([401, 403]).toContain(response.status);
    expect(effects).toBe(0);
  }
});

test('body bounds, invalid JSON and content type fail without persistence', async () => {
  const requests = [request(input, 'text/plain'), request({ name: 'x'.repeat(5000) }), new NextRequest('http://localhost/api/admin/companies', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{broken' })];
  const statuses = [415, 413, 400];
  for (let index = 0; index < requests.length; index++) {
    let effects = 0;
    const response = await handleCompanyProvisioning(requests[index], { authenticate: async () => authenticated, provision: async () => { effects++; return { errorCode: 'UNEXPECTED' }; } });
    expect(response.status).toBe(statuses[index]);
    expect(effects).toBe(0);
  }
});

test('first result, replay and simulation have explicit status and no shared cache', async () => {
  for (const [mode, replayed, status] of [['persisted', false, 201], ['persisted', true, 200], ['simulated', false, 201]] as const) {
    const response = await handleCompanyProvisioning(request(), {
      authenticate: async () => authenticated,
      provision: async (_, actor, received) => {
        expect(actor).toBe(actorId);
        expect(received).toEqual(input);
        return { result: { clientId, replayed, mode } };
      },
    });
    expect(response.status).toBe(status);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(await response.json()).toEqual({ clientId, replayed, mode });
  }
});

test('database denial, conflict, absent RPC and ambiguous failure never report success or expose details', async () => {
  for (const [errorCode, status] of [['42501', 403], ['23505', 409], ['22023', 400], ['PGRST202', 503], ['secret-test-detail', 503]] as const) {
    const response = await handleCompanyProvisioning(request(), { authenticate: async () => authenticated, provision: async () => ({ errorCode }) });
    expect(response.status).toBe(status);
    const body = await response.json();
    expect(body.clientId).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain(errorCode);
  }
  const failing: CompanyProvisioningDependencies = { authenticate: async () => authenticated, provision: async () => { throw new Error('sensitive-database-message'); } };
  expect(await (await handleCompanyProvisioning(request(), failing)).text()).not.toContain('sensitive-database-message');
});

test('SDK RPC sends the exact bearer and payload, with no service key or caller-selected actor', async () => {
  const calls: { path: string; authorization: string | null; body: unknown }[] = [];
  const client = createRequestRpcClient('synthetic-test-bearer', {
    supabaseUrl: 'https://sandbox-contract.supabase.co', supabaseAnonKey: 'synthetic-public-key',
    fetch: async (url, init) => {
      calls.push({ path: new URL(String(url)).pathname, authorization: new Headers(init?.headers).get('authorization'), body: JSON.parse(String(init?.body)) });
      return new Response(JSON.stringify([{ client_id: clientId, replayed: false }]), { headers: { 'Content-Type': 'application/json' } });
    },
  });
  const args = { p_request_id: input.requestId, p_name: input.name, p_slug: input.slug, p_accept_terms: input.acceptTerms, p_terms_version: input.termsVersion, p_privacy_version: input.privacyVersion };
  const { data, error } = await client.rpc('provision_first_company', args);
  expect(error).toBeNull();
  expect(data).toEqual([{ client_id: clientId, replayed: false }]);
  expect(calls).toEqual([{ path: '/rest/v1/rpc/provision_first_company', authorization: 'Bearer synthetic-test-bearer', body: args }]);
});

test('pending company grants no paid feature even with forged addon flags', () => {
  const permissions = getPlanPermissions({ active_tier: 'pending', has_lp_addon: true, has_whatsapp_bot: true, has_traffic_addon: true, weekly_report_enabled: true });
  expect(Object.entries(permissions).filter(([key]) => key.startsWith('can')).every(([, value]) => value === false)).toBe(true);
  expect(permissions.monthlyMessageQuota).toBe(0);
  expect(parseCompanyProvisioningInput({ ...input, name: 'Clínica João' })).not.toBeNull();
});
