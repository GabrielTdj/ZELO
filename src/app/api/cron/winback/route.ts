import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { validateCronSecret, sanitizePromptInput } from '@/lib/security';
import { extractLostReason } from '@/lib/ai-agent';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { CalendarEvent } from '@/types/database.types';
import { claimDeliveryEffect, finishDeliveryEffect } from '@/lib/delivery-ledger';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey || 'placeholder-gemini-key');

export async function GET(request: NextRequest) {
  try {
    // 0. Global job authorization: this route processes every tenant and can
    // dispatch outbound messages, so a regular user session is insufficient.
    if (!validateCronSecret(request)) {
      return NextResponse.json({ error: 'Não autorizado. Cabeçalho Authorization inválido.' }, { status: 401 });
    }

    // 1. Calculate 14-day threshold for stagnant leads without appointment
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();

    // 2. Fetch non-opted-out chat sessions with client relation
    const { data: sessions, error: sessionsErr } = await supabaseAdmin
      .from('chat_sessions')
      .select('*, clients(*)')
      .eq('opted_out', false);

    if (sessionsErr) {
      console.error('[Win-Back Cron] Error fetching chat sessions:', sessionsErr);
      return NextResponse.json({ error: 'Failed to fetch chat sessions' }, { status: 500 });
    }

    if (!sessions || sessions.length === 0) {
      return NextResponse.json({
        success: true,
        processedCount: 0,
        processed: [],
        message: 'No chat sessions found for win-back.'
      }, { status: 200 });
    }

    // 3. Fetch calendar events to identify active bookings, no-shows or cancellations
    const { data: events } = await supabaseAdmin
      .from('calendar_events')
      .select('*');

    const processed = [];
    const simulated = [];
    const skipped = [];

    for (const session of sessions) {
      const client = session.clients;
      if (!client) continue;

      // Strict LGPD Guard check
      if (session.opted_out) continue;

      // Skip already processed sessions to enforce idempotency and avoid duplicate dispatches
      if (session.winback_status === 'winback_sent' || session.state?.status === 'winback_sent') {
        continue;
      }

      // Check if session phone matches calendar events for this client
      const sessionEvents = ((events || []) as CalendarEvent[]).filter(
        (e: CalendarEvent) => e.client_id === session.client_id && e.lead_phone === session.lead_phone
      );

      // Exclude leads with an active scheduled appointment
      const activeScheduled = sessionEvents.find((e: CalendarEvent) => e.status === 'scheduled');
      if (activeScheduled) {
        continue;
      }

      const noShowEvent = sessionEvents.find((e: CalendarEvent) => e.status === 'no_show');
      const cancelledEvent = sessionEvents.find((e: CalendarEvent) => e.status === 'cancelled');

      // Check if conversation is stagnant (>14 days without response)
      const lastMessageTime = new Date(session.last_message_at || session.updated_at || 0).toISOString();
      const isStagnant = lastMessageTime < fourteenDaysAgo && session.state?.status !== 'completed';

      let winbackReason = '';
      if (noShowEvent) {
        winbackReason = 'no_show';
      } else if (cancelledEvent) {
        winbackReason = 'cancelled';
      } else if (isStagnant) {
        winbackReason = 'stagnant_14d';
      } else {
        // Does not qualify for winback
        continue;
      }

      const claim = await claimDeliveryEffect({
        clientId: session.client_id,
        effectType: `winback_${winbackReason}`,
        objectId: session.id,
        channel: 'whatsapp',
      });
      if (!claim.claimed) {
        skipped.push({ sessionId: session.id, disposition: claim.disposition });
        continue;
      }

      // 4. Sanitize inputs and prepare Gemini prompt
      const history = session.history || [];
      const rawHistoryStr = history
        .map((h: { role: string; text: string }) => `${h.role === 'user' ? 'Lead' : 'Assistente'}: ${h.text}`)
        .join('\n');

      const safeHistoryStr = sanitizePromptInput(rawHistoryStr);
      const safeLeadName = sanitizePromptInput(session.state?.leadName || 'Cliente');
      const safeTone = sanitizePromptInput(client.brand_identity?.toneOfVoice || 'amigável, acolhedor e profissional');

      const feedbackRulesList = Array.isArray(client.feedback_rules)
        ? client.feedback_rules.map((rule: string) => `- ${sanitizePromptInput(rule)}`).join('\n')
        : 'Nenhuma regra adicional.';

      let winbackMsg = '';

      if (!apiKey || process.env.REAL_AI !== 'true' || apiKey.includes('placeholder')) {
        console.warn('[Win-Back Cron] Using deterministic mock winback message in test/mock mode.');
        if (winbackReason === 'no_show') {
          winbackMsg = `Olá ${safeLeadName}! Sentimos sua falta na sua consulta. Gostaria de reagendar para um novo dia e horário conveniente para você?`;
        } else if (winbackReason === 'cancelled') {
          winbackMsg = `Olá ${safeLeadName}! Notamos que seu agendamento foi cancelado. Podemos te ajudar a encontrar uma nova data ideal?`;
        } else {
          winbackMsg = `Olá ${safeLeadName}! Passando para saber se ficou alguma dúvida sobre nossos tratamentos. Podemos agendar sua avaliação essa semana?`;
        }
      } else {
        const model = genAI.getGenerativeModel({
          model: 'gemini-2.5-flash-lite',
          generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 300 }
        });

        const reasonContext = winbackReason === 'no_show'
          ? 'O lead faltou à consulta agendada (No-Show).'
          : winbackReason === 'cancelled'
          ? 'O agendamento anterior do lead foi cancelado.'
          : 'O lead solicitou informações ou orçamento há mais de 48 horas mas não concluiu o agendamento.';

        const prompt = `Você é o assistente virtual da empresa ${client.name}.
Descrição da empresa: ${client.brand_description || 'Serviços de qualidade'}
Tom de voz da marca: ${safeTone}
Regras de estilo da marca:
${feedbackRulesList}

Contexto do Win-Back:
${reasonContext}
Nome do Lead: ${safeLeadName}

Histórico da conversa:
"""HISTORICO_DO_LEAD
${safeHistoryStr}
"""

Instruções:
- Escreva uma mensagem amigável, humanizada e hiper-personalizada para o WhatsApp oferecendo nova data e horário para reagendamento.
- Mantenha a mensagem curta (no máximo 2-3 frases).
- Respeite rigorosamente o tom de voz e as regras de estilo da marca.
- Não seja invasivo nem robótico.

Retorne estritamente um JSON no formato:
{
  "message": "Texto limpo da mensagem de win-back"
}`;

        try {
          const response = await model.generateContent(prompt);
          const parsed = JSON.parse(response.response.text().trim());
          winbackMsg = parsed.message || response.response.text().trim();
        } catch (err) {
          console.error('[Win-Back Cron] Gemini parsing exception:', err);
          winbackMsg = `Olá ${safeLeadName}! Gostaria de reagendar seu atendimento com a ${client.name}? Temos novos horários disponíveis nesta semana!`;
        }
      }

      // 5. Dispatch message via Evolution API with broadcast pacing delay (AGENTS.md §3)
      console.log('[Win-Back Cron] Attempting a policy-approved WhatsApp delivery.', { reason: winbackReason });
      if (process.env.REAL_DB === 'true' && process.env.NODE_ENV !== 'test') {
        await new Promise((res) => setTimeout(res, 2500));
      }
      const delivery = await sendWhatsAppText(session.lead_phone, winbackMsg, client.slug);
      if (delivery.status !== 'delivered') {
        await finishDeliveryEffect({
          id: claim.id,
          clientId: session.client_id,
          status: delivery.status,
          error: delivery.status === 'failed' ? delivery.error : undefined,
        });
        if (delivery.status === 'simulated') simulated.push({ sessionId: session.id, reason: winbackReason, message: winbackMsg });
        continue;
      }

      // Extract lost reason / objection metrics for Knowledge Lock-in reporting
      let lostObjReason = session.state?.lost_reason;
      let lostObjCat = session.state?.lost_category;
      if (!lostObjCat) {
        try {
          const lostData = await extractLostReason(history, client.name, session.state);
          lostObjReason = lostData.lost_reason;
          lostObjCat = lostData.lost_category;
        } catch (err) {
          console.error('[Win-Back Cron] Error extracting lost reason:', err);
        }
      }

      // 6. Update history and mark winback_status as winback_sent
      const updatedHistory = [...history, { role: 'model', text: winbackMsg }];
      const updatedState = {
        ...session.state,
        status: 'winback_sent',
        winback_status: 'sent',
        winback_reason: winbackReason,
        lost_reason: lostObjReason,
        lost_category: lostObjCat,
        objection_extracted_at: new Date().toISOString(),
      };

      const { error: updateErr } = await supabaseAdmin
        .from('chat_sessions')
        .update({
          history: updatedHistory,
          state: updatedState,
          winback_status: 'winback_sent',
          updated_at: new Date().toISOString()
        })
        .eq('id', session.id);

      if (updateErr) {
        console.error(`[Win-Back Cron] Error updating session ${session.id}:`, updateErr);
        await finishDeliveryEffect({ id: claim.id, clientId: session.client_id, status: 'manual_review', error: 'Message delivered but winback state update failed.' });
      } else {
        await finishDeliveryEffect({ id: claim.id, clientId: session.client_id, status: 'delivered' });
        processed.push({
          sessionId: session.id,
          phone: session.lead_phone,
          leadName: session.state?.leadName || 'Lead',
          reason: winbackReason,
          message: winbackMsg
        });
      }
    }

    return NextResponse.json({
      success: true,
      processedCount: processed.length,
      processed,
      simulatedCount: simulated.length,
      simulated,
      skippedCount: skipped.length,
      skipped,
    }, { status: 200 });

  } catch {
    console.error('[Win-Back Cron] Exception.');
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
