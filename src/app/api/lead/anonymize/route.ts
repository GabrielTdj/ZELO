import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';

export async function POST(request: NextRequest) {
  // 1. Validate Session Authentication
  const auth = await validateApiSession(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { leadPhone, clientId } = body;

    if (!leadPhone) {
      return NextResponse.json({ error: 'Telefone/Identificador do lead é obrigatório.' }, { status: 400 });
    }

    const targetPhone = normalizePhoneNumber(leadPhone) || leadPhone;

    // 2. Fetch target chat sessions
    let query = supabaseAdmin
      .from('chat_sessions')
      .select('id, client_id, lead_phone')
      .eq('lead_phone', targetPhone);

    if (clientId) {
      query = query.eq('client_id', clientId);
    }

    const { data: sessions, error: fetchErr } = await query;

    if (fetchErr) {
      console.error('Error fetching chat session for LGPD anonymization:', fetchErr);
      return NextResponse.json({ error: 'Erro ao consultar sessão do lead.' }, { status: 500 });
    }

    if (!sessions || sessions.length === 0) {
      return NextResponse.json({ message: 'Nenhum registro encontrado para o lead informado.' }, { status: 404 });
    }

    // 3. Anonymize chat sessions and clear chat history (Art. 18, VI da LGPD)
    for (const session of sessions) {
      const anonPhone = `ANON_${session.id.substring(0, 8)}`;

      const { error: anonErr } = await supabaseAdmin
        .from('chat_sessions')
        .update({
          lead_phone: anonPhone,
          history: [],
          state: { status: 'anonymized', leadName: 'Usuário Anonimizado LGPD' },
          opted_out: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', session.id);

      if (anonErr) {
        console.error(`Error anonymizing chat session ${session.id}:`, anonErr);
      }
    }

    // 4. Anonymize corresponding calendar events
    let calQuery = supabaseAdmin
      .from('calendar_events')
      .update({
        lead_name: 'Usuário Anonimizado LGPD',
        lead_phone: 'ANONIMIZADO',
      })
      .eq('lead_phone', targetPhone);

    if (clientId) {
      calQuery = calQuery.eq('client_id', clientId);
    }

    const { error: calErr } = await calQuery;
    if (calErr) {
      console.error('Error anonymizing calendar events for lead:', calErr);
    }

    // 5. Anonymize/Purge DLQ records corresponding to this lead (LGPD Art. 18, VI)
    try {
      const { data: dlqRecords } = await supabaseAdmin
        .from('failed_webhooks_dlq')
        .select('id, payload');

      if (dlqRecords && dlqRecords.length > 0) {
        const idsToDelete: string[] = [];
        for (const dlq of dlqRecords) {
          const payloadStr = JSON.stringify(dlq.payload || {});
          if (payloadStr.includes(targetPhone) || (leadPhone && payloadStr.includes(leadPhone))) {
            idsToDelete.push(dlq.id);
          }
        }
        if (idsToDelete.length > 0) {
          await supabaseAdmin
            .from('failed_webhooks_dlq')
            .delete()
            .in('id', idsToDelete);
          console.log(`[LGPD Anonymization] Purged ${idsToDelete.length} DLQ records for lead ${targetPhone}`);
        }
      }
    } catch (dlqErr) {
      console.error('Error purging DLQ records for LGPD anonymization:', dlqErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Lead, histórico de conversa e fila DLQ anonimizados com sucesso em conformidade com o Art. 18, VI da LGPD.',
      anonymizedCount: sessions.length,
    }, { status: 200 });

  } catch (error) {
    console.error('Error processing LGPD lead anonymization:', error);
    return NextResponse.json({ error: 'Erro interno ao processar anonimização de lead.' }, { status: 500 });
  }
}
