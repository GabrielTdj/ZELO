import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '../../../../lib/supabase-admin';
import { getCalendarBusySlots } from '@/lib/google-calendar';
import { runChatAgent, ChatMessage } from '@/lib/ai-agent';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';
import { authorizeTenant, validateApiSession } from '@/lib/security';
import { buildAgentActionKey, evaluateAgentActionPolicy } from '@/lib/agent-action-policy';
import { claimAgentActionEffect, finishAgentActionEffect } from '@/lib/agent-action-ledger';
import { queueMemoryCandidate } from '@/lib/memory-quarantine';

interface SessionState {
  status: string;
  recovered_pending?: boolean;
  [key: string]: unknown;
}

// API Endpoint to simulate lead WhatsApp chat: /api/whatsapp/simulate
export async function POST(request: NextRequest) {
  try {
    // 0. Session Auth Check (Rule 3)
    const { authorized, profile } = await validateApiSession(request);
    if (!authorized || !profile) {
      return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
    }

    const payload = await request.json();
    const { clientId, leadPhone: rawLeadPhone, messageText, action } = payload;

    if (!clientId || !rawLeadPhone) {
      return NextResponse.json({ error: 'clientId and leadPhone are required.' }, { status: 400 });
    }
    const tenant = authorizeTenant(profile, clientId);
    if (!tenant.authorized) return NextResponse.json({ error: 'Client not found.' }, { status: 404 });

    const leadPhone = normalizePhoneNumber(rawLeadPhone);

    // 1. Fetch Client info
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, name, slug, brand_description, brand_identity, google_calendar_id, locale, currency_symbol, timezone')
      .eq('id', tenant.clientId)
      .single();

    if (clientErr || !client) {
      return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    }

    // 2. Fetch or Create Chat Session
    const { data: sessionData, error: sessionErr } = await supabaseAdmin
      .from('chat_sessions')
      .select('*')
      .eq('client_id', client.id)
      .eq('lead_phone', leadPhone)
      .eq('channel', 'whatsapp')
      .single();

    if (sessionErr && sessionErr.code !== 'PGRST116') { // PGRST116 is not found
      return NextResponse.json({ error: 'Database session error.' }, { status: 500 });
    }

    let session = sessionData;

    // Handle Reset action
    if (action === 'reset') {
      const resetHistory: ChatMessage[] = [];
      const resetState = { status: 'qualifying', leadPhone, channel: 'whatsapp' };

      if (session) {
        const { data: updatedSession, error: updateErr } = await supabaseAdmin
          .from('chat_sessions')
          .update({
            history: resetHistory,
            state: resetState,
            last_interaction_by: 'user',
            last_message_at: new Date().toISOString(),
            followup_status: 'none',
            followup_count: 0,
            updated_at: new Date().toISOString()
          })
          .eq('id', session.id)
          .select()
          .single();

        if (updateErr) {
          return NextResponse.json({ error: 'Failed to reset chat session.' }, { status: 500 });
        }
        session = updatedSession;
      } else {
        const { data: newSession, error: createErr } = await supabaseAdmin
          .from('chat_sessions')
          .insert({
            client_id: client.id,
            lead_phone: leadPhone,
            channel: 'whatsapp',
            history: resetHistory,
            state: resetState
          })
          .select()
          .single();

        if (createErr || !newSession) {
          return NextResponse.json({ error: 'Failed to create chat session.' }, { status: 500 });
        }
        session = newSession;
      }

      return NextResponse.json({
        success: true,
        message: 'Chat session reset successfully.',
        history: [],
        status: 'qualifying'
      });
    }

    // Handle Manual Status Override action
    if (action === 'update_status' && payload.newStatus) {
      if (session) {
        const { data: updatedSession, error: updateErr } = await supabaseAdmin
          .from('chat_sessions')
          .update({
            state: { ...(session.state || {}), status: payload.newStatus },
            updated_at: new Date().toISOString()
          })
          .eq('id', session.id)
          .select()
          .single();

        if (updateErr) {
          return NextResponse.json({ error: 'Failed to update status.' }, { status: 500 });
        }
        session = updatedSession;
      }
      return NextResponse.json({
        success: true,
        message: 'Status updated successfully.',
        status: payload.newStatus,
        history: session?.history || []
      });
    }

    // Handle Human Clerk Reply simulation
    if (action === 'human_reply' && payload.clerkReply) {
      const clerkReply = payload.clerkReply.trim();
      const isTermination = /(?:^|\s|\b)(\/fim|\/encerra|finalizar|encerrar|tchau|obrigado|obrigada|resolvido|concluido|concluído|valeu)(?:\b|\s|$)/i.test(clerkReply);

      if (session) {
        const history = session.history || [];
        const isEscalated = session.state?.status === 'escalated';

        if (isEscalated) {
          const historyList = (history as Array<{ role: string; text?: string }>);
          const lastUserMsg = [...historyList].reverse().find((msg: { role: string; text?: string }) => msg.role === 'user');
          if (lastUserMsg && lastUserMsg.text) {
            try {
              const { extractFAQFromConversation } = await import('@/lib/ai-agent');
              const faq = await extractFAQFromConversation(lastUserMsg.text, clerkReply, client.name);
              if (faq) {
                await queueMemoryCandidate({
                  clientId: client.id,
                  type: 'faq',
                  source: 'simulation_human_resolution',
                  content: { question: faq.question, answer: faq.answer },
                });
                console.log('[Simulate FAQ Loop] Candidate queued for review.');
              }
            } catch (faqErr) {
              console.error('[Simulate FAQ Loop] FAQ extraction failed:', faqErr);
            }
          }
        }

        const updatedHistory = [...history, { role: 'model', text: clerkReply }].slice(-20);
        const newStatus = isTermination ? 'qualifying' : (isEscalated ? 'escalated' : (session.state?.status || 'qualifying'));

        await supabaseAdmin
          .from('chat_sessions')
          .update({
            history: updatedHistory,
            state: { ...(session.state || {}), status: newStatus },
            last_interaction_by: 'human_agent',
            last_message_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('id', session.id);
      }

      return NextResponse.json({
        success: true,
        message: 'Resposta humana simulada e processada no loop de FAQ.',
        status: isTermination ? 'qualifying' : 'escalated',
      });
    }

    // Standard simulation flow
    if (!messageText) {
      return NextResponse.json({ error: 'messageText is required.' }, { status: 400 });
    }

    if (!session) {
      const { data: newSession, error: createErr } = await supabaseAdmin
        .from('chat_sessions')
        .insert({
          client_id: client.id,
          lead_phone: leadPhone,
          channel: 'whatsapp',
          history: [],
          state: { status: 'qualifying', leadPhone, channel: 'whatsapp' }
        })
        .select()
        .single();

      if (createErr || !newSession) {
        return NextResponse.json({ error: 'Failed to create chat session.' }, { status: 500 });
      }
      session = newSession;
    }

    // Dynamic Pause & 15-Minute Auto-Resumption Check for incoming simulated lead messages
    const isTerminationCommand = /(?:^|\s|\b)(\/fim|\/encerra|finalizar|encerrar|tchau|obrigado|obrigada|resolvido|concluido|concluído|valeu)(?:\b|\s|$)/i.test(messageText);
    let isEscalated = session.state?.status === 'escalated';

    if (isEscalated) {
      if (isTerminationCommand) {
        console.log(`[Dynamic Pause - Sim] Termination phrase detected. Un-escalating session ${session.id}.`);
        isEscalated = false;
        session.state = { ...session.state, status: 'qualifying' };
      } else {
        const lastMsgTime = session.last_message_at ? new Date(session.last_message_at).getTime() : 0;
        const elapsedMinutes = (Date.now() - lastMsgTime) / (1000 * 60);

        if (elapsedMinutes >= 15) {
          console.log(`[Dynamic Pause - Sim] Inactivity threshold reached (${elapsedMinutes.toFixed(1)}m >= 15m). Resuming AI.`);
          isEscalated = false;
          session.state = { ...session.state, status: 'qualifying' };
        }
      }
    }

    const wasFollowedUp = session.followup_status === 'sent' || (session.state as unknown as SessionState)?.recovered_pending === true;

    // 3. Fetch busy slots for scheduling (Next 3 days)
    let busySlots: { start: string; end: string }[] = [];
    const timeMin = new Date();
    const timeMax = new Date();
    timeMax.setDate(timeMax.getDate() + 3);

    // Try Google Calendar first
    if (client.google_calendar_id && !client.google_calendar_id.includes('placeholder')) {
      try {
        busySlots = await getCalendarBusySlots(client.google_calendar_id, timeMin, timeMax);
      } catch (calErr) {
        console.warn('Google calendar busy list failed, falling back to local events:', calErr);
      }
    }

    // If Google Calendar busy fetch is empty or failed, fetch from local calendar_events
    if (busySlots.length === 0) {
      const { data: localEvents } = await supabaseAdmin
        .from('calendar_events')
        .select('start_time, end_time')
        .eq('client_id', client.id)
        .eq('status', 'scheduled')
        .gte('start_time', timeMin.toISOString())
        .lte('start_time', timeMax.toISOString());

      if (localEvents && localEvents.length > 0) {
        busySlots = localEvents.map((e: { start_time: string; end_time: string }) => ({
          start: e.start_time,
          end: e.end_time
        }));
      }
    }

    // 4. Fetch Client FAQs for RAG context
    const { data: faqs } = await supabaseAdmin
      .from('faq_base')
      .select('question, answer')
      .eq('client_id', client.id);

    const faqList = faqs || [];

    // 5. Run the Chat Agent
    const history = session.history || [];
    const chatState = session.state || { status: 'qualifying', leadPhone };

    const agentResult = await runChatAgent(
      client,
      history,
      chatState,
      messageText,
      busySlots,
      faqList
    );

    const actionDecision = evaluateAgentActionPolicy({
      result: agentResult,
      authenticatedClientId: tenant.clientId,
      resolvedClientId: client.id,
      leadPhone,
      currentState: chatState,
      messageText,
      busySlots,
    });
    if (!actionDecision.allowed) {
      agentResult.action = 'escalate';
      agentResult.booking = undefined;
      agentResult.newState.status = 'escalated';
      agentResult.reply = actionDecision.reason.startsWith('payment_')
        ? 'Para sua segurança, um atendente precisa confirmar o item e o valor antes de gerar a cobrança.'
        : 'A ação simulada foi bloqueada pela política e encaminhada para revisão humana.';
    }

    // 6. Handle agent actions (escalation or booking creation)
    let googleEventId: string | null = null;

    if (agentResult.action === 'create_booking' && agentResult.booking) {
      const start = new Date(agentResult.booking.start);
      const end = new Date(agentResult.booking.end);
      const actionKey = buildAgentActionKey({ clientId: client.id, leadPhone, action: 'create_booking', start: start.toISOString(), end: end.toISOString() });
      const claim = await claimAgentActionEffect({ clientId: client.id, actionKey, actionType: 'create_booking' });
      if (!claim.claimed) {
        if (claim.disposition === 'manual_review') {
          agentResult.action = 'escalate';
          agentResult.newState.status = 'escalated';
        } else {
          agentResult.action = undefined;
        }
        agentResult.booking = undefined;
      }

      // This endpoint is a simulator and must never call a real calendar provider.
      googleEventId = null;

      // Always save to local calendar_events table
      if (claim.claimed) await supabaseAdmin
        .from('calendar_events')
        .insert({
          client_id: client.id,
          lead_name: agentResult.newState.leadName || 'Lead Simulado',
          lead_phone: leadPhone,
          start_time: start.toISOString(),
          end_time: end.toISOString(),
          google_event_id: googleEventId,
          status: 'simulated',
          is_recovered: wasFollowedUp,
        });
      if (claim.claimed) await finishAgentActionEffect({ clientId: client.id, id: claim.id, status: 'simulated' });
    }

    // Update history
    const updatedHistory = [
      ...history,
      { role: 'user', text: messageText },
      { role: 'model', text: agentResult.reply }
    ].slice(-20);

    const finalState = {
      ...agentResult.newState,
      recovered_pending: wasFollowedUp && agentResult.action !== 'create_booking'
    };

    // Save updated session
    const { error: saveErr } = await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: finalState,
        last_interaction_by: 'model',
        last_message_at: new Date().toISOString(),
        followup_status: 'none',
        followup_count: 0,
        updated_at: new Date().toISOString()
      })
      .eq('id', session.id)
      .select()
      .single();

    if (saveErr) {
      return NextResponse.json({ error: 'Failed to save updated chat session.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      reply: agentResult.reply,
      status: agentResult.newState.status,
      action: agentResult.action,
      history: updatedHistory
    });

  } catch (error) {
    console.error('Simulate API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
