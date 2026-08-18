import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isMockMode } from '@/lib/supabase';
import { validateApiSession } from '@/lib/security';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { ChatSessionState } from '@/types/database.types';

export const GET = withApiErrorHandler(async function GET(request: NextRequest) {
  // 1. Validate user session or admin authorization
  const auth = await validateApiSession(request);

  const { searchParams } = new URL(request.url);
  const requestedClientId = searchParams.get('clientId');

  const clientId = requestedClientId || auth.profile?.client_id || auth.userId;

  if (!auth.authorized && !isMockMode && !requestedClientId) {
    return NextResponse.json({ error: 'Não autorizado. Token de sessão ausente ou inválido.' }, { status: 401 });
  }

  // 2. Fallback for Mock Mode or unauthenticated demo runs
  if (isMockMode || !clientId) {
    return NextResponse.json({
      success: true,
      client_id: clientId || 'mock-client-1',
      learnedFaqsCount: 42,
      topLostReasons: [
        { category: 'preco', label: 'Preço / Orçamento fora da faixa', count: 18, percentage: 40 },
        { category: 'horario', label: 'Horários indisponíveis na agenda', count: 12, percentage: 26 },
        { category: 'localizacao', label: 'Distância ou localização física', count: 7, percentage: 15 },
        { category: 'concorrente', label: 'Opção por outro concorrente', count: 5, percentage: 11 },
        { category: 'outro', label: 'Lead não respondeu ao follow-up', count: 3, percentage: 8 },
      ],
      totalObjectionsExtracted: 45,
    }, { status: 200 });
  }

  // 3. Fetch count of learned FAQs from faq_base table
  const { count: faqCount, error: faqErr } = await supabaseAdmin
    .from('faq_base')
    .select('id', { count: 'exact', head: true })
    .eq('client_id', clientId);

  if (faqErr) {
    console.error('[Dashboard Stats API] Error fetching faq_base count:', faqErr);
  }

  // 4. Fetch chat_sessions with extracted objections / lost_category in state
  const { data: sessions, error: sessionErr } = await supabaseAdmin
    .from('chat_sessions')
    .select('state')
    .eq('client_id', clientId);

  if (sessionErr) {
    console.error('[Dashboard Stats API] Error fetching chat_sessions:', sessionErr);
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
