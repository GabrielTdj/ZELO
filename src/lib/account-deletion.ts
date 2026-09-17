import { NextRequest, NextResponse } from 'next/server';
import { ACCOUNT_DELETION_CONFIRMATION, type AccountDeletionStatus } from './account-deletion-contract';

export { ACCOUNT_DELETION_CONFIRMATION } from './account-deletion-contract';
export type Presence = 'present' | 'absent' | 'unknown';
export interface AccountDeletionRecords { profile: Presence; consentReceipt: Presence }
export interface AccountDeletionAdapter {
  mode: 'real' | 'simulated';
  deleteAuth(actorId: string): Promise<void>;
  observeAuth(actorId: string): Promise<Presence>;
  observeRecords(actorId: string): Promise<AccountDeletionRecords>;
}
export interface AccountDeletionDependencies {
  authenticate(request: NextRequest): Promise<{
    authorized: boolean;
    userId?: string;
    profile?: { id: string; role: string } | null;
  }>;
  createAdapter(): AccountDeletionAdapter | Promise<AccountDeletionAdapter>;
}

const unknownRecords: AccountDeletionRecords = { profile: 'unknown', consentReceipt: 'unknown' };
const retained = ['company_data', 'provider_data', 'audit_history'] as const;
function reply(status: AccountDeletionStatus, httpStatus: number, code: string, stages?: AccountDeletionRecords & { auth: Presence }) {
  return NextResponse.json({
    status, success: status === 'deleted', code, scope: 'own_account_v1', retained, ...(stages ? { stages } : {}),
  }, { status: httpStatus, headers: { 'Cache-Control': 'private, no-store' } });
}

/** Own Auth identity and its profile/consent receipt only. Not a company/LGPD purge. */
export async function handleAccountDeletion(request: NextRequest, deps: AccountDeletionDependencies) {
  let actorId: string;
  let adapter: AccountDeletionAdapter;
  try {
    const auth = await deps.authenticate(request);
    if (!auth.authorized || !auth.userId || !auth.profile || auth.profile.id !== auth.userId) {
      return reply('failed', 401, 'UNAUTHENTICATED');
    }
    if (auth.profile.role !== 'admin' && auth.profile.role !== 'user') return reply('failed', 403, 'FORBIDDEN');
    // No caller-selected object, tenant or broader scope, even for an administrator.
    if (request.nextUrl.search) return reply('failed', 400, 'INVALID_SCOPE');
    if (request.headers.get('x-zelo-account-deletion-confirmation') !== ACCOUNT_DELETION_CONFIRMATION) {
      return reply('failed', 409, 'CONFIRMATION_REQUIRED');
    }
    // Next's Node adapter can represent an empty DELETE body as a non-null stream.
    // Inspect actual bytes, not Content-Length or the mere presence of a stream.
    if (request.body) {
      const reader = request.body.getReader();
      try {
        while (true) {
          const part = await reader.read();
          if (part.done) break;
          if (part.value.byteLength > 0) {
            await reader.cancel();
            return reply('failed', 400, 'INVALID_SCOPE');
          }
        }
      } finally { reader.releaseLock(); }
    }
    actorId = auth.userId;
    adapter = await deps.createAdapter();
    // Detect missing schema/privileges BEFORE destroying the login required to recover.
    const before = await adapter.observeRecords(actorId);
    if (before.profile === 'unknown' || before.consentReceipt === 'unknown') return reply('failed', 503, 'PREFLIGHT_FAILED');
  } catch {
    return reply('failed', 503, 'PREFLIGHT_FAILED');
  }

  // Exactly one attempt. A failed/ambiguous response is reconciled, never blindly retried.
  try { await adapter.deleteAuth(actorId); }
  catch { /* The observation below, not the transport acknowledgement, determines the result. */ }
  let authState: Presence = 'unknown';
  try { authState = await adapter.observeAuth(actorId); }
  catch { /* Preserve uncertainty; never manufacture an absent user. */ }
  if (authState !== 'absent') {
    return reply(authState === 'present' ? 'failed' : 'indeterminate', 503,
      authState === 'present' ? 'AUTH_DELETE_NOT_CONFIRMED' : 'AUTH_STATE_UNKNOWN', { auth: authState, ...unknownRecords });
  }
  let records = unknownRecords;
  try { records = await adapter.observeRecords(actorId); }
  catch { /* Auth is gone, but cleanup remains unverified. */ }
  const stages = { auth: authState, ...records };
  if (records.profile !== 'absent' || records.consentReceipt !== 'absent') return reply('partial', 503, 'CLEANUP_NOT_CONFIRMED', stages);
  return reply(adapter.mode === 'simulated' ? 'simulated' : 'deleted', 200,
    adapter.mode === 'simulated' ? 'TEST_SIMULATION_ONLY' : 'ACCOUNT_DELETED', stages);
}
