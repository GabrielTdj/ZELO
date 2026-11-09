import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import type { AccountDeletionAdapter, Presence } from './account-deletion';

function presence(count: number | null, error: unknown): Presence {
  if (error || count === null || !Number.isInteger(count) || count < 0) return 'unknown';
  return count === 0 ? 'absent' : 'present';
}

/** No credentials here: a server-only authorized caller supplies the actual admin client. */
export function accountDeletionSupabaseAdapter(client: SupabaseClient<Database>): AccountDeletionAdapter {
  return {
    mode: 'real',
    async deleteAuth(actorId) {
      const { error } = await client.auth.admin.deleteUser(actorId, false);
      if (error) throw new Error('AUTH_DELETE_FAILED');
    },
    async observeAuth(actorId) {
      const { data, error } = await client.auth.admin.getUserById(actorId);
      if (error?.code === 'user_not_found' && error.status === 404 && !data.user) return 'absent';
      if (error || !data.user || data.user.id !== actorId) return 'unknown';
      return 'present';
    },
    async observeRecords(actorId) {
      const [profile, receipt] = await Promise.all([
        client.from('user_profiles').select('id', { count: 'exact', head: true }).eq('id', actorId),
        client.from('company_provisioning_requests').select('request_id', { count: 'exact', head: true }).eq('actor_id', actorId),
      ]);
      return { profile: presence(profile.count, profile.error), consentReceipt: presence(receipt.count, receipt.error) };
    },
  };
}
