import { NextRequest } from 'next/server';
import { validateApiSession } from '@/lib/security';
import { requireRealSupabaseAdmin } from '@/lib/supabase-admin';
import { isMockMode } from '@/lib/supabase';
import { handleAccountDeletion } from '@/lib/account-deletion';
import { accountDeletionSupabaseAdapter } from '@/lib/account-deletion-supabase';

export async function DELETE(request: NextRequest) {
  return handleAccountDeletion(request, {
    authenticate: validateApiSession,
    createAdapter: async () => {
      if (isMockMode) {
        const { accountDeletionMockAdapter } = await import('@/lib/account-deletion-mock');
        return accountDeletionMockAdapter();
      }
      return accountDeletionSupabaseAdapter(requireRealSupabaseAdmin());
    },
  });
}
