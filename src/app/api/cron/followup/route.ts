import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { validateCronSecret, sanitizePromptInput } from '@/lib/security';
import { extractLostReason } from '@/lib/ai-agent';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { claimDeliveryEffect, finishDeliveryEffect } from '@/lib/delivery-ledger';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey || 'placeholder-gemini-key');

export async function GET(request: NextRequest) {
  try {
    // 0. Cron Secret Validation (Rule 3)
    if (!validateCronSecret(request)) {
      return NextResponse.json({ error: 'Não autorizado. Cabeçalho Authorization inválido.' }, { status: 401 });
    }

    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

    // Human escalations are never auto-resumed by elapsed time alone.
    const autoResumed: Array<{ sessionId: string; phone: string }> = [];

    // 2. Fetch sessions where the last message was from the user, inactive for over 2 hours, and no follow-up sent yet
    const { data: sessions, error } = await supabaseAdmin
      .from('chat_sessions')
      .select('*, clients(*)')
      .eq('last_interaction_by', 'user')
      .eq('followup_status', 'none')
      .eq('opted_out', false)
      .lt('last_message_at', twoHoursAgo);

    if (error) {
      console.error('[Follow-up Cron] Error fetching sessions:', error);
      return NextResponse.json({ error: 'Failed to fetch sessions' }, { status: 500 });
    }

    if (!sessions || sessions.length === 0) {
      return NextResponse.json({
        success: true,
        autoResumedCount: autoResumed.length,
        autoResumed,
        processedCount: 0,
        processed: [],
        message: 'No inactive sessions found for follow-up.'
      }, { status: 200 });
    }

    const processed = [];
    const simulated = [];
    const skipped = [];

    for (const session of sessions) {
      const client = session.clients;
      if (!client) continue;
      if (session.opted_out || session.state?.status === 'escalated') continue;

      const claim = await claimDeliveryEffect({
        clientId: session.client_id,
        effectType: 'followup_2h',
        objectId: session.id,
        channel: 'whatsapp',
      });
      if (!claim.claimed) {
        skipped.push({ sessionId: session.id, disposition: claim.disposition });
        continue;
      }

      const history = session.history || [];
      const rawHistoryStr = history.map((h: { role: string; text: string }) => `${h.role === 'user' ? 'Lead' : 'Assistente'}: ${h.text}`).join('\n');
      const safeHistoryStr = sanitizePromptInput(rawHistoryStr);

      let followUpMsg = '';
      if (!apiKey || process.env.REAL_AI !== 'true' || apiKey.includes('placeholder')) {
        followUpMsg = 'Olá! Percebi que nossa conversa parou por aqui. Ficou alguma dúvida sobre os horários ou tratamentos?';
      } else {
        const model = genAI.getGenerativeModel({
          model: 'gemini-2.5-flash-lite',
          generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 300 }
        });
        const prompt = `Você é o assistente virtual da empresa ${client.name}.
Descrição da empresa: ${client.brand_description}

O lead iniciou um contato pelo WhatsApp mas parou de responder há 2 horas. Veja o histórico da conversa abaixo:
"""HISTORICO_DO_USUARIO
${safeHistoryStr}
"""

Escreva uma mensagem de follow-up muito curta (máximo 2 frases), simpática e persuasiva para o WhatsApp para reengajar o lead e convencê-lo a responder ou agendar uma consulta. Não use jargões robóticos. Use o tom de voz da marca: ${client.brand_identity?.toneOfVoice || 'simpático e acolhedor'}.

Retorne estritamente um JSON no formato:
{
  "message": "Texto limpo da mensagem de follow-up"
}`;

        const response = await model.generateContent(prompt);
        try {
          const parsed = JSON.parse(response.response.text().trim());
          followUpMsg = parsed.message || response.response.text().trim();
        } catch {
          followUpMsg = response.response.text().trim();
        }
      }

      followUpMsg = typeof followUpMsg === 'string' ? followUpMsg.trim().slice(0, 1_000) : '';
      if (!followUpMsg) {
        await finishDeliveryEffect({ id: claim.id, clientId: session.client_id, status: 'failed', error: 'Generated follow-up was empty.' });
        continue;
      }

      const delivery = await sendWhatsAppText(session.lead_phone, followUpMsg, client.slug);
      if (delivery.status !== 'delivered') {
        await finishDeliveryEffect({
          id: claim.id,
          clientId: session.client_id,
          status: delivery.status,
          error: delivery.status === 'failed' ? delivery.error : undefined,
        });
        if (delivery.status === 'simulated') simulated.push({ sessionId: session.id, message: followUpMsg });
        continue;
      }

      // Extract lost reason / objection metrics for Knowledge Lock-in reporting
      let updatedState = session.state || {};
      if (!updatedState.lost_category) {
        try {
          const lostData = await extractLostReason(history, client.name, updatedState);
          updatedState = {
            ...updatedState,
            lost_reason: lostData.lost_reason,
            lost_category: lostData.lost_category,
            objection_extracted_at: new Date().toISOString(),
          };
        } catch (err) {
          console.error('[Follow-up Cron] Error extracting lost reason:', err);
        }
      }

      // Update history, state and followup details in chat_sessions
      const updatedHistory = [...history, { role: 'model', text: followUpMsg }];
      
      const { error: updateErr } = await supabaseAdmin
        .from('chat_sessions')
        .update({
          history: updatedHistory,
          state: updatedState,
          followup_status: 'sent',
          followup_count: (session.followup_count || 0) + 1,
          updated_at: new Date().toISOString()
        })
        .eq('id', session.id);

      if (updateErr) {
        console.error(`[Follow-up Cron] Error updating session ${session.id}:`, updateErr);
        await finishDeliveryEffect({ id: claim.id, clientId: session.client_id, status: 'manual_review', error: 'Message delivered but session update failed.' });
      } else {
        await finishDeliveryEffect({ id: claim.id, clientId: session.client_id, status: 'delivered' });
        processed.push({
          sessionId: session.id,
          phone: session.lead_phone,
          message: followUpMsg
        });
      }
    }

    return NextResponse.json({
      success: true,
      autoResumedCount: autoResumed.length,
      autoResumed,
      processedCount: processed.length,
      processed,
      simulatedCount: simulated.length,
      simulated,
      skippedCount: skipped.length,
      skipped,
    }, { status: 200 });

  } catch (err) {
    console.error('[Follow-up Cron] Exception:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal Server Error' }, { status: 500 });
  }
}
