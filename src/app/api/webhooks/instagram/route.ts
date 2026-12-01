import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isMockMode } from '@/lib/supabase';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getCalendarBusySlots, createCalendarEvent } from '@/lib/google-calendar';
import { runChatAgent } from '@/lib/ai-agent';
import { validateMetaSignature, sanitizePromptInput, timingSafeEqualText } from '@/lib/security';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';
import { sendInstagramMessage } from '@/lib/instagram-notifier';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { saveWebhookToDlq } from '@/lib/dlq';
import { notifyAdmin } from '@/lib/admin-notifier';

import { InstagramWebhookPayload } from '@/types/webhooks';
import { Client } from '@/types/database.types';
import { BrandIdentity } from '@/types/brand';
import { buildAgentActionKey, evaluateAgentActionPolicy } from '@/lib/agent-action-policy';
import { claimAgentActionEffect, finishAgentActionEffect } from '@/lib/agent-action-ledger';
import { queueMemoryCandidate } from '@/lib/memory-quarantine';
import { claimWebhookEvent, finishWebhookEvent } from '@/lib/webhook-event-ledger';

/**
 * GET /api/webhooks/instagram
 * Meta Webhook Verification Endpoint for Instagram Messaging (hub.challenge)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  const expectedToken = process.env.META_VERIFY_TOKEN
    || process.env.META_WEBHOOK_VERIFY_TOKEN
    || process.env.INSTAGRAM_VERIFY_TOKEN;

  if (!expectedToken) {
    console.error('[Instagram Webhook] Verification token is not configured.');
    return NextResponse.json({ error: 'Webhook não configurado.' }, { status: 503 });
  }

  if (mode === 'subscribe' && timingSafeEqualText(token, expectedToken)) {
    console.log('[Instagram Webhook] GET Verification successful.');
    return new Response(challenge || '', {
      status: 200,
      headers: { 'Content-Type': 'text/plain' },
    });
  }

  console.warn('[Instagram Webhook] GET Verification failed: Token mismatch or invalid mode.');
  return NextResponse.json(
    { error: 'Falha na verificação do token Instagram/Meta.' },
    { status: 403 }
  );
}

/**
 * POST /api/webhooks/instagram
 * Receives Instagram DM messaging webhook events from Meta API.
 */
export const POST = withApiErrorHandler(async function POST(request: NextRequest) {
  let payload: InstagramWebhookPayload = {};
  let client: Partial<Client> | null = null;
  let inboundEventClaimId: string | null = null;
  let inboundEventClientId: string | null = null;
  const finishInbound = async (
    status: 'completed' | 'ignored' | 'failed' | 'manual_review',
    error?: unknown,
  ) => {
    if (!inboundEventClaimId || !inboundEventClientId) return;
    await finishWebhookEvent({
      id: inboundEventClaimId,
      clientId: inboundEventClientId,
      status,
      error,
    });
    inboundEventClaimId = null;
    inboundEventClientId = null;
  };

  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get('x-hub-signature-256') || request.headers.get('x-hub-signature');

    // 1. Signature Validation (Security Guardian)
    if (!validateMetaSignature(rawBody, signatureHeader)) {
      console.error('[Instagram Webhook] Invalid HMAC-SHA256 signature header.');
      return NextResponse.json(
        { error: 'Assinatura Instagram (x-hub-signature-256) inválida.' },
        { status: 401 }
      );
    }

    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Payload JSON malformado.' }, { status: 400 });
    }

    // Ensure object is instagram or page
    if (payload.object !== 'instagram' && payload.object !== 'page') {
      return NextResponse.json({ message: 'Ignore: Non-instagram webhook object.' }, { status: 200 });
    }

    // 2. Extract Event & Messaging Data
    const entry = payload.entry?.[0];
    const messaging = entry?.messaging?.[0] as Record<string, any> | undefined;

    if (!messaging) {
      return NextResponse.json({ message: 'Ignore: No messaging payload found.' }, { status: 200 });
    }

    const isEcho = Boolean(messaging.message?.is_echo);
    const senderId = messaging.sender?.id ? sanitizePromptInput(String(messaging.sender.id)) : null;
    const recipientId = messaging.recipient?.id ? sanitizePromptInput(String(messaging.recipient.id)) : null;
    const targetUserId = isEcho ? recipientId : senderId;
    const rawMessageText = messaging.message?.text || '';

    console.log('[Instagram Webhook] Authenticated event received.', {
      object: payload.object,
      entryId: entry?.id || null,
      recipientId: recipientId || null,
      isEcho,
      hasText: Boolean(rawMessageText),
    });

    // Optional phone normalization if phone metadata is present in payload
    const rawPhone = (messaging.sender as any)?.phone_number || (messaging as any).user_phone || (messaging as any).phone || null;
    const normalizedUserPhone = rawPhone ? normalizePhoneNumber(String(rawPhone)) : null;

    if (!targetUserId) {
      return NextResponse.json({ error: 'Target IGSID not found in payload.' }, { status: 400 });
    }

    if (!rawMessageText) {
      return NextResponse.json({ message: 'Ignore: Non-text or empty Instagram message.' }, { status: 200 });
    }

    const messageText = sanitizePromptInput(rawMessageText);
    const isTerminationCommand = /(?:^|\s|\b)(\/fim|\/encerra|finalizar|encerrar|tchau|obrigado|obrigada|resolvido|concluido|concluído|valeu)(?:\b|\s|$)/i.test(messageText);

    // 3. Resolve the tenant only from the provider identity inside the signed body.
    // The URL slug is not signed and therefore can only narrow the resolved tenant.
    const { searchParams } = new URL(request.url);
    const slugParam = searchParams.get('slug');

    client = null;

    if (recipientId) {
      const [instagramMatch, metaMatch] = await Promise.all([
        supabaseAdmin
          .from('clients')
          .select('id, name, brand_description, brand_identity, google_calendar_id, locale, slug, currency_symbol, timezone')
          .contains('brand_identity', { instagram_page_id: recipientId })
          .limit(2),
        supabaseAdmin
        .from('clients')
          .select('id, name, brand_description, brand_identity, google_calendar_id, locale, slug, currency_symbol, timezone')
          .contains('brand_identity', { meta_page_id: recipientId })
          .limit(2),
      ]);

      const matches = [...(instagramMatch.data || []), ...(metaMatch.data || [])]
        .filter((candidate, index, list) => list.findIndex((item) => item.id === candidate.id) === index);
      if (matches.length === 1) {
        client = matches[0];
      }
    }

    if (!client || (slugParam && client.slug !== slugParam)) {
      console.error('[Instagram Webhook] Client not found for explicit provider identity.');
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }
    if (!client.id) return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    const resolvedClientId = client.id;

    const rawMid = typeof messaging.message?.mid === 'string' ? messaging.message.mid.trim() : '';
    const fallbackTimestamp = messaging.timestamp ? String(messaging.timestamp) : '';
    const providerEventId = rawMid
      || (entry?.id && fallbackTimestamp ? `${entry.id}:${fallbackTimestamp}:${targetUserId}:${isEcho ? 'echo' : 'in'}` : '')
      || (isMockMode ? `ig-test-${crypto.randomUUID()}` : '');
    if (!providerEventId) {
      return NextResponse.json({ error: 'Provider event id is required.' }, { status: 400 });
    }
    const inboundClaim = await claimWebhookEvent({
      provider: 'instagram',
      clientId: resolvedClientId,
      eventKey: providerEventId,
    });
    if (!inboundClaim.claimed) {
      return NextResponse.json({
        success: true,
        duplicate: inboundClaim.disposition === 'duplicate',
        status: inboundClaim.disposition,
      }, { status: inboundClaim.disposition === 'duplicate' ? 200 : 202 });
    }
    inboundEventClaimId = inboundClaim.id;
    inboundEventClientId = resolvedClientId;

    // 4. Check or Create Chat Session
    const { data: existingSession } = await supabaseAdmin
      .from('chat_sessions')
      .select('*')
      .eq('client_id', client.id)
      .eq('lead_phone', targetUserId)
      .eq('channel', 'instagram')
      .single();

    let session = existingSession;

    if (!session) {
      const { data: newSession, error: createErr } = await supabaseAdmin
        .from('chat_sessions')
        .insert({
          client_id: client.id,
          lead_phone: targetUserId,
          channel: 'instagram',
          history: [],
          state: {
            status: 'qualifying',
            leadPhone: targetUserId,
            channel: 'instagram',
          },
          utm_source: 'instagram_direct',
          utm_medium: 'dm',
        })
        .select()
        .single();

      if (createErr || !newSession) {
        console.error('[Instagram Webhook] Error creating chat session:', createErr);
        await finishInbound('failed', createErr);
        return NextResponse.json({ error: 'Erro ao criar sessão de chat.' }, { status: 500 });
      }
      session = newSession;
    }

    // 5. Active Learning Loop for FAQ Extraction
    // If human agent replied (isEcho = true) and previous status was 'escalated'
    if (isEcho) {
      const history = (session.history as Array<{ role: string; text?: string }>) || [];
      const isEscalated = session.state?.status === 'escalated';

      if (isEscalated) {
        const lastUserMsg = [...history].reverse().find((msg: { role: string; text?: string }) => msg.role === 'user');

        if (lastUserMsg && lastUserMsg.text) {
          try {
            const { extractFAQFromConversation } = await import('@/lib/ai-agent');
            const faq = await extractFAQFromConversation(lastUserMsg.text, messageText, client?.name || 'Zelo Client');

            if (faq && client?.id) {
              await queueMemoryCandidate({
                clientId: client.id,
                type: 'faq',
                source: 'instagram_human_resolution',
                content: { question: faq.question, answer: faq.answer },
              });
              console.log('[Instagram FAQ Loop] Candidate queued for review.');
            }
          } catch (faqErr) {
            console.error('[Instagram FAQ Loop] Error extracting FAQ pair:', faqErr);
          }
        }
      }

      const updatedHistory = [...history, { role: 'model', text: messageText }].slice(-20);
      const newStatus = isTerminationCommand ? 'qualifying' : (isEscalated ? 'escalated' : (session.state?.status || 'qualifying'));
      const updatedState = { ...session.state, status: newStatus };

      await supabaseAdmin
        .from('chat_sessions')
        .update({
          history: updatedHistory,
          state: updatedState,
          last_interaction_by: 'human_agent',
          last_message_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', session.id);

      await finishInbound('completed');
      return NextResponse.json(
        { success: true, message: isTerminationCommand ? 'Un-escalated Instagram session via operator command.' : 'Processed Instagram operator echo.' },
        { status: 200 }
      );
    }

    // 4.2 Dynamic Pause & 15-Minute Auto-Resumption Check for Lead Messages
    let isEscalated = session.state?.status === 'escalated';

    if (isEscalated) {
      if (isTerminationCommand) {
        console.log('[Dynamic Pause - IG] Termination phrase received; session returned to qualification.');
        isEscalated = false;
        session.state = { ...session.state, status: 'qualifying' };
      } else {
        const lastMsgTime = session.last_message_at ? new Date(session.last_message_at).getTime() : 0;
        const elapsedMinutes = (Date.now() - lastMsgTime) / (1000 * 60);

        if (elapsedMinutes >= 15) {
          console.log(`[Dynamic Pause - IG] Inactivity threshold reached (${elapsedMinutes.toFixed(1)}m >= 15m). Auto-resuming AI for session ${session.id}.`);
          isEscalated = false;
          session.state = { ...session.state, status: 'qualifying' };
        } else {
          console.log('[Dynamic Pause - IG] AI remains paused for an active human session.');
          const history = session.history || [];
          const updatedHistory = [...history, { role: 'user', text: messageText }].slice(-20);

          await supabaseAdmin
            .from('chat_sessions')
            .update({
              history: updatedHistory,
              last_interaction_by: 'user',
              last_message_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('id', session.id);

          await finishInbound('completed');
          return NextResponse.json({
            success: true,
            message: 'Ignore: AI in dynamic pause mode during human interaction.',
            status: 'escalated'
          }, { status: 200 });
        }
      }
    }

    const wasFollowedUp = session.followup_status === 'sent' || (session.state as Record<string, unknown>)?.recovered_pending === true;

    // 5. Handle LGPD Opt-Out Intent & Status
    const optOutPattern = /\b(parar|sair|descadastrar|não quero mais|nao quero mais)\b/i;
    const isOptOutRequest = optOutPattern.test(messageText);

    if (session.opted_out || isOptOutRequest) {
      if (session.opted_out && !isOptOutRequest) {
        await finishInbound('ignored');
        return NextResponse.json({ success: true, message: 'Ignore: Contact opted out from automated bot.' }, { status: 200 });
      }

      console.log(`[LGPD Opt-Out] Processing opt-out request for Instagram user ${senderId}`);
      const optOutReply = "Seu descadastro foi realizado com sucesso. Você não receberá mais mensagens automáticas no Instagram. Se precisar de algo no futuro, estaremos à disposição!";

      const history = session.history || [];
      const updatedHistory = [
        ...history,
        { role: 'user', text: messageText },
        { role: 'model', text: optOutReply }
      ].slice(-20);

      const updatedState = { ...session.state, status: 'opted_out' };

      await supabaseAdmin
        .from('chat_sessions')
        .update({
          opted_out: true,
          history: updatedHistory,
          state: updatedState,
          last_interaction_by: 'model',
          last_message_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', session.id);

      if (targetUserId) {
        await sendInstagramMessage(targetUserId, optOutReply, undefined, undefined, {
          clientId: resolvedClientId,
          objectId: `${providerEventId}:opt_out`,
          effectType: 'instagram_opt_out',
        });
      }

      await finishInbound('completed');
      return NextResponse.json({
        success: true,
        opted_out: true,
        reply: optOutReply,
        status: 'opted_out',
        action: 'opt_out'
      }, { status: 200 });
    }

    // 6. Fetch Busy Slots for Scheduling
    let busySlots: { start: string; end: string }[] = [];
    if (client.google_calendar_id && !client.google_calendar_id.includes('placeholder')) {
      try {
        const timeMin = new Date();
        const timeMax = new Date();
        timeMax.setDate(timeMax.getDate() + 3);
        busySlots = await getCalendarBusySlots(client.google_calendar_id, timeMin, timeMax);
      } catch (calErr) {
        console.warn('Google calendar busy list failed, falling back to local events:', calErr);
      }
    }

    if (busySlots.length === 0) {
      const timeMin = new Date();
      const timeMax = new Date();
      timeMax.setDate(timeMax.getDate() + 3);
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

    // 7. Fetch Client FAQs for RAG Context
    const { data: faqs } = await supabaseAdmin
      .from('faq_base')
      .select('question, answer')
      .eq('client_id', client.id);

    const faqList = faqs || [];

    // 8. Run the Chat Agent
    const history = session.history || [];
    const chatState = session.state || { status: 'qualifying', leadPhone: senderId, channel: 'instagram' };

    const agentResult = await runChatAgent(
      client as any,
      history,
      chatState,
      messageText,
      busySlots,
      faqList
    );

    const actionDecision = evaluateAgentActionPolicy({
      result: agentResult,
      authenticatedClientId: resolvedClientId,
      resolvedClientId,
      leadPhone: targetUserId,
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
        : 'Vou encaminhar esta solicitação para confirmação humana antes de realizar qualquer alteração.';
    }

    // 9. Handle Agent Actions (Calendar Booking Creation)
    let googleEventId: string | null | undefined;

    if (agentResult.action === 'create_booking' && agentResult.booking) {
      let actionClaimId: string | null = null;
      try {
        const start = new Date(agentResult.booking.start);
        const end = new Date(agentResult.booking.end);
        const actionKey = buildAgentActionKey({ clientId: resolvedClientId, leadPhone: targetUserId, action: 'create_booking', start: start.toISOString(), end: end.toISOString() });
        const claim = await claimAgentActionEffect({ clientId: resolvedClientId, actionKey, actionType: 'create_booking' });
        if (!claim.claimed) {
          if (claim.disposition === 'manual_review') throw new Error('Booking action requires manual review.');
          agentResult.action = undefined;
          agentResult.booking = undefined;
        } else {
          actionClaimId = claim.id;
        }

        let calendarEffectStatus: 'simulated' | 'scheduled' = 'scheduled';
        if (agentResult.booking && client.google_calendar_id) {
          try {
            const googleEvent = await createCalendarEvent(client.google_calendar_id, {
              summary: `Consulta - ${agentResult.newState.leadName || 'Lead Instagram'}`,
              description: `Agendado automaticamente pelo bot de IA via Instagram DM.\nMotivo: ${agentResult.newState.reason || 'Não informado'}\nIGSID: ${senderId}`,
              startTime: start,
              endTime: end,
              attendeeEmail: agentResult.newState.attendeeEmail,
            });
            googleEventId = googleEvent.id;
            calendarEffectStatus = googleEvent.status === 'simulated' ? 'simulated' : 'scheduled';
          } catch (calError) {
            console.error('Error creating Google Calendar booking:', calError);
            throw calError;
          }
        } else if (agentResult.booking) {
          throw new Error('Client calendar is not configured.');
        }

        if (agentResult.booking) await supabaseAdmin
          .from('calendar_events')
          .insert({
            client_id: client.id,
            lead_name: agentResult.newState.leadName || 'Lead Instagram',
            lead_phone: senderId,
            start_time: start.toISOString(),
            end_time: end.toISOString(),
            google_event_id: googleEventId || null,
            status: calendarEffectStatus,
            is_recovered: wasFollowedUp,
          });
        if (actionClaimId) await finishAgentActionEffect({ clientId: resolvedClientId, id: actionClaimId, status: calendarEffectStatus === 'simulated' ? 'simulated' : 'completed' });

      } catch (bookingErr) {
        console.error('Error handling booking creation in Instagram Webhook:', bookingErr);
        if (actionClaimId) await finishAgentActionEffect({ clientId: resolvedClientId, id: actionClaimId, status: 'failed', error: bookingErr });
        agentResult.reply = 'Desculpe, tive um problema ao salvar seu horário no calendário. Mas o atendente irá te ajudar em breve!';
        agentResult.newState.status = 'escalated';
        agentResult.action = 'escalate';
        void notifyAdmin({
          clientName: client.name,
          leadName: agentResult.newState.leadName || 'Lead Instagram',
          leadPhone: targetUserId || 'unknown',
          channel: 'instagram',
          reason: agentResult.newState.reason || messageText,
          triggerReason: 'escalated',
          sessionId: session.id,
          ownerPhone: (client.brand_identity as BrandIdentity)?.owner_phone,
          adminWebhookUrl: (client.brand_identity as BrandIdentity)?.admin_webhook_url,
        });
      }
    }

    // 10. Update Session History & State in Supabase
    const updatedHistory = [
      ...history,
      { role: 'user', text: messageText },
      { role: 'model', text: agentResult.reply }
    ].slice(-20);

    const pageToken = (client?.brand_identity as any)?.instagram_access_token || (client?.brand_identity as any)?.instagram_page_token;
    const delivery = targetUserId
      ? await sendInstagramMessage(targetUserId, agentResult.reply, pageToken, agentResult.quickReplies, {
          clientId: resolvedClientId,
          objectId: `${providerEventId}:reply`,
          effectType: 'instagram_dm_reply',
        })
      : { success: false, status: 'failed' as const, error: 'Instagram recipient missing.' };

    const finalState = {
      ...agentResult.newState,
      channel: 'instagram',
      recovered_pending: wasFollowedUp && agentResult.action !== 'create_booking',
      outbound_delivery_status: delivery.status,
    };

    await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: finalState,
        last_interaction_by: delivery.status === 'delivered' ? 'model' : 'user',
        last_message_at: new Date().toISOString(),
        followup_status: 'none',
        followup_count: 0,
        updated_at: new Date().toISOString()
      })
      .eq('id', session.id);

    await finishInbound('completed');
    return NextResponse.json({
      success: true,
      reply: agentResult.reply,
      status: agentResult.newState.status,
      action: agentResult.action,
      quickReplies: agentResult.quickReplies,
      delivery_status: delivery.status,
    }, { status: 200 });

  } catch (error) {
    console.error('[Instagram Webhook] Internal Server Error:', error);
    await finishInbound('failed', error);
    if (payload) {
      await saveWebhookToDlq({
        clientId: client?.id || null,
        channel: 'instagram',
        payload,
        error,
      });

      void notifyAdmin({
        clientId: client?.id,
        clientName: client?.name || 'Instagram',
        leadName: 'Lead Instagram',
        leadPhone: payload?.entry?.[0]?.messaging?.[0]?.sender?.id || 'Não informado',
        channel: 'instagram',
        reason: `Falha no webhook Instagram: ${error instanceof Error ? error.message : String(error)}`,
        triggerReason: 'escalated',
      });
    }
    return NextResponse.json({
      success: true,
      queued_to_dlq: true,
      message: 'Erro no webhook do Instagram salvo na DLQ para retentativa.',
    }, { status: 200 });
  }
}, { channel: 'instagram', routeName: '/api/webhooks/instagram' });
