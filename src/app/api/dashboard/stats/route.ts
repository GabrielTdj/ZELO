import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { authorizeTenant, getBearerAccessToken, validateApiSession } from '@/lib/security';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { ChatSessionState } from '@/types/database.types';
import { createRequestSupabaseClient } from '@/lib/supabase-request';
import { isMockMode } from '@/lib/supabase';

function isMissingTableError(error: unknown, tableName: string): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: unknown; message?: unknown };
  return candidate.code === 'PGRST205'
    && typeof candidate.message === 'string'
    && candidate.message.includes(`public.${tableName}`);
}

function safeErrorCode(error: unknown): string {
  if (!error || typeof error !== 'object') return 'unknown';
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : 'unknown';
}

export const GET = withApiErrorHandler(async function GET(request: NextRequest) {
  // 1. Validate user session or admin authorization
  const auth = await validateApiSession(request);

  const { searchParams } = new URL(request.url);
  const requestedClientId = searchParams.get('clientId');

  if (!auth.authorized || !auth.profile) {
    return NextResponse.json({ error: 'Não autorizado. Token de sessão ausente ou inválido.' }, { status: 401 });
  }

  const tenant = authorizeTenant(auth.profile, requestedClientId);
  if (!tenant.authorized) {
    return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
  }
  const clientId = tenant.clientId;
  const accessToken = getBearerAccessToken(request);
  if (!isMockMode && !accessToken) {
    return NextResponse.json({ error: 'Não autorizado. Token de sessão ausente ou inválido.' }, { status: 401 });
  }
  // Tenant-scoped reads must use the verified bearer and RLS. The service-role
  // client is intentionally not needed for this API and must not become a
  // fallback when its local secret is absent or belongs to another project.
  const tenantClient = isMockMode ? supabaseAdmin : createRequestSupabaseClient(accessToken!);

  // 3. Fetch count of learned FAQs from faq_base table
  const { count: faqCount, error: faqErr } = await tenantClient
    .from('faq_base')
    .select('id', { count: 'exact', head: true })
    .eq('client_id', clientId);

  if (faqErr) {
    console.error('[Dashboard Stats API] Error fetching faq_base count:', { code: safeErrorCode(faqErr) });
  }

  // 4. Fetch chat_sessions with extracted objections / lost_category in state
  const { data: sessions, error: sessionErr } = await tenantClient
    .from('chat_sessions')
    .select('state')
    .eq('client_id', clientId);

  if (sessionErr) {
    if (!isMissingTableError(sessionErr, 'chat_sessions')) {
      console.error('[Dashboard Stats API] Error fetching chat_sessions:', { code: safeErrorCode(sessionErr) });
    }
  }

  const categoryCounts: Record<string, { count: number; sampleReason?: string }> = {
    preco: { count: 0, sampleReason: 'Preço ou investimento elevado' },
    horario: { count: 0, sampleReason: 'Sem horários compatíveis' },
    localizacao: { count: 0, sampleReason: 'Localização ou distância' },
    concorrente: { count: 0, sampleReason: 'Preferência por concorrente' },
    outro: { count: 0, sampleReason: 'Desistência sem motivo especificado' },
  };

  let totalObjectionsExtracted = 0;

  if (sessions && sessions.length > 0) {
    for (const s of sessions) {
      const state = (s.state as unknown as ChatSessionState) || {};
      const cat = state.lost_category;
      if (cat && categoryCounts[cat]) {
        categoryCounts[cat].count += 1;
        totalObjectionsExtracted += 1;
        if (state.lost_reason) {
          categoryCounts[cat].sampleReason = state.lost_reason;
        }
      }
    }
  }

  const categoryLabels: Record<string, string> = {
    preco: 'Preço / Orçamento elevado',
    horario: 'Sem horários compatíveis na agenda',
    localizacao: 'Localização ou distância física',
    concorrente: 'Preferência por outro concorrente',
    outro: 'Outros motivos / Inatividade',
  };

  // 5. Rank and return top 5 objection categories
  const topLostReasons = Object.entries(categoryCounts)
    .map(([category, info]) => {
      const percentage = totalObjectionsExtracted > 0
        ? Math.round((info.count / totalObjectionsExtracted) * 100)
        : 0;
      return {
        category,
        label: categoryLabels[category] || category,
        sampleReason: info.sampleReason,
        count: info.count,
        percentage,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return NextResponse.json({
    success: true,
    client_id: clientId,
    learnedFaqsCount: faqCount || 0,
    topLostReasons,
    totalObjectionsExtracted,
  }, { status: 200 });
}, { routeName: '/api/dashboard/stats' });
