export const ACCOUNT_DELETION_CONFIRMATION = 'DELETE_OWN_ACCOUNT_V1';
export type AccountDeletionStatus = 'deleted' | 'simulated' | 'failed' | 'indeterminate' | 'partial';

/** A successful HTTP response alone never proves deletion, especially in a fixture. */
export function parseAccountDeletionStatus(value: unknown, httpOk: boolean, testMode: boolean): AccountDeletionStatus | null {
  if (!value || typeof value !== 'object' || !('status' in value) || !('success' in value) || !('scope' in value) || value.scope !== 'own_account_v1') return null;
  if (value.status === 'deleted' || value.status === 'simulated' || value.status === 'partial') {
    if (!('stages' in value) || !value.stages || typeof value.stages !== 'object' || !('auth' in value.stages) || value.stages.auth !== 'absent') return null;
    if (value.status === 'partial') return !httpOk && value.success === false ? 'partial' : null;
    if (!('profile' in value.stages) || value.stages.profile !== 'absent' || !('consentReceipt' in value.stages) || value.stages.consentReceipt !== 'absent') return null;
    if (!httpOk) return null;
    if (value.status === 'simulated') return testMode && value.success === false ? 'simulated' : null;
    return !testMode && value.success === true ? 'deleted' : null;
  }
  if (!httpOk && value.success === false && (value.status === 'failed' || value.status === 'indeterminate')) return value.status;
  return null;
}
