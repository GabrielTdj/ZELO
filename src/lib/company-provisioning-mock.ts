import 'server-only';
import { randomUUID } from 'node:crypto';
import { getStaticDefaultData, isMockMode } from './supabase';
import { isExplicitTestMode } from './runtime-mode';
import { parseCompanyProvisioningInput, type CompanyProvisioningInput } from './company-provisioning-policy';
import type { CompanyProvisioningDependencies } from './company-provisioning-handler';

/** In-process fixture only. Real atomicity/RLS is tested separately in PostgreSQL. */
export function simulateCompanyProvisioning(actorId: string, input: CompanyProvisioningInput): Awaited<ReturnType<CompanyProvisioningDependencies['provision']>> {
  if (!isMockMode || !isExplicitTestMode(process.env)) throw new Error('Provisioning fixture is disabled');
  const db = globalThis._zelo_mock_db ?? {};
  const profiles = db.user_profiles ?? getStaticDefaultData('user_profiles');
  const profile = profiles.find(row => row.id === actorId);
  if (!profile || profile.role !== 'admin') return { errorCode: '42501' };
  if (!parseCompanyProvisioningInput(input)) return { errorCode: '22023' };
  const receipts = db.company_provisioning_requests ?? [];
  const receipt = receipts.find(row => row.actor_id === actorId);
  if (receipt) {
    if (receipt.request_id === input.requestId && receipt.company_name === input.name && receipt.company_slug === input.slug && receipt.terms_version === input.termsVersion && receipt.privacy_version === input.privacyVersion && profile.client_id === receipt.client_id) {
      return { result: { clientId: String(receipt.client_id), replayed: true, mode: 'simulated' } };
    }
    return { errorCode: '23505' };
  }
  const clients = db.clients ?? getStaticDefaultData('clients');
  if (profile.client_id || receipts.some(row => row.request_id === input.requestId) || clients.some(row => row.slug === input.slug)) return { errorCode: '23505' };
  const clientId = randomUUID();
  const acceptedAt = new Date().toISOString();
  // No await between checking and replacing state: a single fixture commit.
  globalThis._zelo_mock_db = {
    ...db,
    clients: [...clients, { id: clientId, name: input.name, slug: input.slug, active_tier: 'pending', brand_identity: {}, feedback_rules: [], financial_params: {}, has_whatsapp_bot: false, has_lp_addon: false, has_traffic_addon: false, weekly_report_enabled: false, payment_gateway: 'none', created_at: acceptedAt }],
    user_profiles: profiles.map(row => row.id === actorId ? { ...row, client_id: clientId, accepted_terms_at: acceptedAt, accepted_terms_version: input.termsVersion } : row),
    company_provisioning_requests: [...receipts, { request_id: input.requestId, actor_id: actorId, client_id: clientId, company_name: input.name, company_slug: input.slug, terms_version: input.termsVersion, privacy_version: input.privacyVersion, accepted_at: acceptedAt }],
  };
  return { result: { clientId, replayed: false, mode: 'simulated' } };
}
