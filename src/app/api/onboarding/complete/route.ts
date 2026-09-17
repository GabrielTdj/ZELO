import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { authorizeTenant, validateApiSession } from '@/lib/security';
import { queueMemoryCandidate } from '@/lib/memory-quarantine';
import { isMockMode } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    // 1. Session Validation
    const { authorized, profile } = await validateApiSession(request);
    if (!authorized || !profile) {
      return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
    }

    const body = await request.json();
    const { clientId, name, brandDescription, brandIdentity, faqs, googleCalendarId } = body;

    if (!clientId) {
      return NextResponse.json({ error: 'ID do cliente é obrigatório.' }, { status: 400 });
    }

    const tenant = authorizeTenant(profile, clientId);
    if (!tenant.authorized) return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    const authorizedClientId = tenant.clientId;

    // 2. Fetch existing client data
    const { data: existingClient, error: fetchErr } = await supabaseAdmin
      .from('clients')
      .select('id, brand_identity')
      .eq('id', authorizedClientId)
      .single();

    if (fetchErr || !existingClient) {
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }

    // Merge brand identity JSONB
    const currentIdentity = (existingClient.brand_identity as Record<string, unknown>) || {};
    const updatedIdentity = {
      ...currentIdentity,
      ...(brandIdentity || {}),
      updated_at: new Date().toISOString()
    };

    // 3. Update client record
    const updatePayload: Record<string, unknown> = {
      brand_identity: updatedIdentity
    };

    if (name && typeof name === 'string' && name.trim()) {
      updatePayload.name = name.trim();
    }

    if (brandDescription && typeof brandDescription === 'string') {
      updatePayload.brand_description = brandDescription.trim();
    }

    if (googleCalendarId && typeof googleCalendarId === 'string') {
      updatePayload.google_calendar_id = googleCalendarId.trim();
    }

    const { error: updateErr } = await supabaseAdmin
      .from('clients')
      .update(updatePayload)
      .eq('id', authorizedClientId);

    if (updateErr) {
      console.error('[Onboarding Complete] Error updating client:', updateErr);
      return NextResponse.json({ error: 'Falha ao atualizar dados da marca no banco de dados.' }, { status: 500 });
    }

    // 4. Queue FAQ candidates. Onboarding output may originate from web/model data and is not auto-activated.
    if (Array.isArray(faqs) && faqs.length > 0) {
      const faqRows = faqs
        .filter((f: { question?: string; answer?: string }) => f.question && f.question.trim() && f.answer && f.answer.trim())
        .slice(0, 10)
        .map((f: { question: string; answer: string }) => ({ question: f.question.trim(), answer: f.answer.trim() }));

      for (const faq of faqRows) {
        await queueMemoryCandidate({
          clientId: authorizedClientId,
          type: 'faq',
          source: 'onboarding_submission',
          content: faq,
        });
      }
    }

    return NextResponse.json({
      success: true,
      status: 'configuration_saved',
      mode: isMockMode ? 'simulated' : 'persisted',
      channelsActivated: false,
      message: 'Configuração salva. Perguntas enviadas ficam sujeitas à revisão; nenhum canal foi ativado.'
    });

  } catch (err) {
    console.error('[Onboarding Complete] Internal error:', err);
    return NextResponse.json({ error: 'Erro interno ao finalizar onboarding.' }, { status: 500 });
  }
}
