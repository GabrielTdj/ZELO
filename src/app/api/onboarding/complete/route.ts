import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { validateApiSession } from '@/lib/security';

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

    // Verify ownership or admin role
    if (profile.role !== 'admin' && profile.client_id !== clientId) {
      return NextResponse.json({ error: 'Acesso negado a este cliente.' }, { status: 403 });
    }

    // 2. Fetch existing client data
    const { data: existingClient, error: fetchErr } = await supabaseAdmin
      .from('clients')
      .select('id, brand_identity')
      .eq('id', clientId)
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
      .eq('id', clientId);

    if (updateErr) {
      console.error('[Onboarding Complete] Error updating client:', updateErr);
      return NextResponse.json({ error: 'Falha ao atualizar dados da marca no banco de dados.' }, { status: 500 });
    }

    // 4. Save FAQs in faq_base table
    if (Array.isArray(faqs) && faqs.length > 0) {
      // Clear previous FAQs for this client to prevent duplication on re-onboarding
      await supabaseAdmin
        .from('faq_base')
        .delete()
        .eq('client_id', clientId);

      const faqRows = faqs
        .filter((f: { question?: string; answer?: string }) => f.question && f.question.trim() && f.answer && f.answer.trim())
        .slice(0, 10)
        .map((f: { question: string; answer: string }) => ({
          client_id: clientId,
          question: f.question.trim(),
          answer: f.answer.trim()
        }));

      if (faqRows.length > 0) {
        const { error: faqErr } = await supabaseAdmin
          .from('faq_base')
          .insert(faqRows);

        if (faqErr) {
          console.error('[Onboarding Complete] Error inserting FAQs:', faqErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Onboarding concluído com sucesso e dados salvos!'
    });

  } catch (err) {
    console.error('[Onboarding Complete] Internal error:', err);
    return NextResponse.json({ error: 'Erro interno ao finalizar onboarding.' }, { status: 500 });
  }
}
