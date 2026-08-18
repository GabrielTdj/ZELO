import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { validateCronSecret, sanitizePromptInput } from '@/lib/security';
import { extractLostReason } from '@/lib/ai-agent';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey || 'placeholder-gemini-key');

export async function GET(request: NextRequest) {
  try {
    // 0. Cron Secret Validation (Rule 3)
    if (!validateCronSecret(request)) {
      return NextResponse.json({ error: 'Não autorizado. Cabeçalho Authorization inválido.' }, { status: 401 });
    }

    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

    // 1. Auto-resume human escalated sessions idle for >15 minutes
    const { data: escalatedSessions } = await supabaseAdmin
      .from('chat_sessions')
      .select('*, clients(*)')
      .lt('last_message_at', fifteenMinutesAgo);

    const autoResumed: Array<{ sessionId: string; phone: string }> = [];
    if (escalatedSessions && escalatedSessions.length > 0) {
      for (const sess of escalatedSessions) {
        if (sess.state?.status === 'escalated') {
          console.log(`[Follow-up Cron] 15m threshold reached for escalated session ${sess.id}. Auto-resuming bot.`);
          const updatedState = { ...sess.state, status: 'qualifying' };
          await supabaseAdmin
            .from('chat_sessions')
            .update({
              state: updatedState,
              updated_at: new Date().toISOString()
            })
            .eq('id', sess.id);

          autoResumed.push({ sessionId: sess.id, phone: sess.lead_phone });
        }
      }
    }

    // 2. Fetch sessions where the last message was from the user, inactive for over 2 hours, and no follow-up sent yet
    const { data: sessions, error } = await supabaseAdmin
      .from('chat_sessions')
      .select('*, clients(*)')
      .eq('last_interaction_by', 'user')
      .eq('followup_status', 'none')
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

    for (const session of sessions) {
      const client = session.clients;
      if (!client) continue;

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

      // Simulate WhatsApp Evolution API dispatch
      console.log(`[Follow-up Cron] Dispatching WhatsApp message to ${session.lead_phone} for client ${client.name}: "${followUpMsg}"`);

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
      } else {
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
      processed
    }, { status: 200 });

  } catch (err) {
    console.error('[Follow-up Cron] Exception:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal Server Error' }, { status: 500 });
  }
}
