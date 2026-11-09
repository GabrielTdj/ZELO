import 'server-only';
import { getStaticDefaultData, isMockMode } from './supabase';
import { isExplicitTestMode } from './runtime-mode';
import type { AccountDeletionAdapter } from './account-deletion';

export function accountDeletionMockAdapter(): AccountDeletionAdapter {
  if (!isMockMode || !isExplicitTestMode(process.env)) throw new Error('Account deletion fixture is disabled');
  const profiles = () => globalThis._zelo_mock_db?.user_profiles ?? getStaticDefaultData('user_profiles');
  const receipts = () => globalThis._zelo_mock_db?.company_provisioning_requests ?? [];
  return {
    mode: 'simulated',
    async deleteAuth(actorId) {
      // One synchronous fixture commit; it does not simulate a successful real Auth call.
      globalThis._zelo_mock_db = {
        ...globalThis._zelo_mock_db,
        user_profiles: profiles().filter(row => row.id !== actorId),
        company_provisioning_requests: receipts().filter(row => row.actor_id !== actorId),
      };
    },
    async observeAuth(actorId) { return profiles().some(row => row.id === actorId) ? 'present' : 'absent'; },
    async observeRecords(actorId) {
      return {
        profile: profiles().some(row => row.id === actorId) ? 'present' : 'absent',
        consentReceipt: receipts().some(row => row.actor_id === actorId) ? 'present' : 'absent',
      };
    },
  };
}
