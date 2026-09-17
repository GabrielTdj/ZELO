import { NextRequest } from 'next/server';
import { getBearerAccessToken, validateApiSession } from '@/lib/security';
import { createRequestRpcClient } from '@/lib/supabase-request';
import { isMockMode } from '@/lib/supabase';
import { handleCompanyProvisioning } from '@/lib/company-provisioning-handler';

export async function POST(request: NextRequest) {
  return handleCompanyProvisioning(request, {
    authenticate: validateApiSession,
    provision: async (currentRequest, actorId, input) => {
      if (isMockMode) {
        const { simulateCompanyProvisioning } = await import('@/lib/company-provisioning-mock');
        return simulateCompanyProvisioning(actorId, input);
      }
      const token = getBearerAccessToken(currentRequest);
      if (!token) return { errorCode: '42501' };
      // Same verified bearer; the RPC reauthorizes the actor under a row lock.
      const { data, error } = await createRequestRpcClient(token).rpc('provision_first_company', {
        p_request_id: input.requestId, p_name: input.name, p_slug: input.slug,
        p_accept_terms: input.acceptTerms, p_terms_version: input.termsVersion,
        p_privacy_version: input.privacyVersion,
      });
      if (error) return { errorCode: error.code };
      if (!data || data.length !== 1 || typeof data[0].client_id !== 'string' || typeof data[0].replayed !== 'boolean') return { errorCode: 'INVALID_RESULT' };
      return { result: { clientId: data[0].client_id, replayed: data[0].replayed, mode: 'persisted' } };
    },
  });
}
