import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isMockMode } from '@/lib/supabase';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getCalendarBusySlots, createCalendarEvent, updateCalendarEvent } from '@/lib/google-calendar';
import { runChatAgent, generateLeadBriefing } from '@/lib/ai-agent';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';
import { getEvolutionWebhookSecret, validateWebhookSecret, isSafeUrl } from '@/lib/security';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { saveWebhookToDlq } from '@/lib/dlq';
import { notifyAdmin } from '@/lib/admin-notifier';
import { sendWhatsAppButtons, sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { EvolutionMessagePayload } from '@/types/webhooks';
import { Client } from '@/types/database.types';
import { BrandIdentity } from '@/types/brand';
import { buildAgentActionKey, evaluateAgentActionPolicy } from '@/lib/agent-action-policy';
import { claimAgentActionEffect, finishAgentActionEffect } from '@/lib/agent-action-ledger';
import { queueMemoryCandidate } from '@/lib/memory-quarantine';
import { claimWebhookEvent, finishWebhookEvent } from '@/lib/webhook-event-ledger';

// Webhook endpoint: /api/whatsapp/webhook?slug=client-slug
export const POST = withApiErrorHandler(async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const clientSlug = searchParams.get('slug');

  if (!clientSlug) {
    return NextResponse.json({ error: 'Client slug query parameter is required.' }, { status: 400 });
  }

  let payload: EvolutionMessagePayload = {};
  let dlqClient: Client | null = null;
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
    payload = await request.json();
    const providerInstance = typeof payload.instance === 'string' ? payload.instance.trim() : '';
    const instanceSecret = getEvolutionWebhookSecret(providerInstance);
    if (!instanceSecret || !validateWebhookSecret(request, instanceSecret)) {
      return NextResponse.json({ error: 'Não autorizado. Instância ou segredo de webhook inválido.' }, { status: 401 });
    }
    if (providerInstance !== clientSlug) {
      return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    }

    // 1. Parse Evolution API structure
    // Standard Evolution API text message structure
    const data = payload?.data;
    if (!data) {
      return NextResponse.json({ message: 'Ignore: No data envelope found.' }, { status: 200 });
    }

    const isGroup = data.key?.remoteJid?.includes('@g.us');
    if (isGroup) {
      return NextResponse.json({ message: 'Ignore: Group message.' }, { status: 200 });
    }

    // Early check for fromMe is deferred after fetching chat session state

    // Extract phone number (e.g. 5511999999999@s.whatsapp.net -> 5511999999999)
    const remoteJid = data.key?.remoteJid || '';
    const rawLeadPhone = remoteJid.replace('@s.whatsapp.net', '');
    const leadPhone = normalizePhoneNumber(rawLeadPhone);

    if (!leadPhone) {
      return NextResponse.json({ error: 'Could not resolve lead phone.' }, { status: 400 });
    }

    console.log('[WhatsApp Webhook] Authenticated event received.', {
      hasMessageId: Boolean(data.key?.id),
      isGroup: false,
      fromMe: Boolean(data.key?.fromMe),
    });

    // Extract text content (supporting regular text, extended text, images, and interactive button/list responses)
    let messageText = data.message?.conversation || 
                      data.message?.extendedTextMessage?.text || 
                      data.message?.buttonsResponseMessage?.selectedDisplayText ||
                      data.message?.buttonsResponseMessage?.selectedButtonId ||
                      data.message?.templateButtonReplyMessage?.selectedDisplayText ||
                      data.message?.listResponseMessage?.title ||
                      data.message?.listResponseMessage?.singleSelectReply?.selectedRowId ||
                      data.message?.imageMessage?.caption || 
                      '';

    if (!messageText) {
      return NextResponse.json({ message: 'Ignore: Empty message content.' }, { status: 200 });
    }

    // 2. Fetch Client Info
    const { data: fetchedClient, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, name, slug, brand_description, brand_identity, google_calendar_id, locale, currency_symbol, timezone')
      .eq('slug', clientSlug)
      .single();

    if (clientErr || !fetchedClient) {
      console.error('Error fetching client for slug:', clientSlug, clientErr);
      return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    }
    const client: Client = fetchedClient;
    dlqClient = client;

    const providerEventId = typeof data.key?.id === 'string'
      ? data.key.id.trim()
      : isMockMode ? `test-${crypto.randomUUID()}` : '';
    if (!providerEventId) {
      return NextResponse.json({ error: 'Provider event id is required.' }, { status: 400 });
    }
    const inboundClaim = await claimWebhookEvent({
      provider: 'evolution',
      clientId: client.id,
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
    inboundEventClientId = client.id;

    // 2.5 Check if sender is the Client Owner (Zero-UI Admin Flow)
    const brandIdentity = client.brand_identity as BrandIdentity | null;
    const rawOwnerPhone = brandIdentity?.owner_phone;
    const ownerPhone = rawOwnerPhone ? normalizePhoneNumber(rawOwnerPhone) : null;
    
    if (ownerPhone && leadPhone === ownerPhone) {
      console.log('[Zero-UI Admin Flow] Authenticated owner command received.');

      // Fetch latest post draft or manual review
      const { data: latestPost, error: postErr } = await supabaseAdmin
        .from('instagram_posts')
        .select('*')
        .eq('client_id', client.id)
        .in('status', ['manual_review', 'draft'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const { sendWhatsAppText, notifyClientOfPostDraft } = await import('@/lib/whatsapp-notifier');

      if (postErr || !latestPost) {
        const replyText = `Olá! Não encontrei nenhum post pendente de revisão ou rascunho no momento para a ${client.name}.`;
        await sendWhatsAppText(ownerPhone, replyText, client.slug);
        await finishInbound('completed');
        return NextResponse.json({ success: true, reply: replyText }, { status: 200 });
      }

      const cleanText = messageText.trim().toLowerCase();
      if (cleanText === 'aprovar') {
        // Approve post
        const updatedDraft = latestPost.content_draft || {};
        
        // Ensure slides are pre-rendered
          const { isMinimalRendererPlaceholder, renderSlidesToPngBase64 } = await import('@/lib/renderer');
          if (
            !updatedDraft.rendered_slides ||
            updatedDraft.rendered_slides.length === 0 ||
            updatedDraft.rendered_slides_status !== 'rendered' ||
            updatedDraft.rendered_slides.some((slide: string) => isMinimalRendererPlaceholder(slide))
          ) {
          console.log(`Pre-rendering slides during Zero-UI approval for client "${client.name}"...`);
          const renderResult = await renderSlidesToPngBase64(updatedDraft, client.name);
          if (renderResult.status !== 'rendered') {
            await finishInbound('manual_review', renderResult.status === 'failed' ? new Error(renderResult.error) : undefined);
            return NextResponse.json({ error: 'Post rendering is not available for approval.', render: renderResult }, { status: 503 });
          }
          updatedDraft.rendered_slides = renderResult.slides;
          updatedDraft.rendered_slides_status = 'rendered';
        }

        const { error: updateErr } = await supabaseAdmin
          .from('instagram_posts')
          .update({
            status: 'approved',
            content_draft: updatedDraft
          })
          .eq('id', latestPost.id);

        if (updateErr) {
          console.error('Error approving post via Zero-UI:', updateErr);
          const replyText = `Desculpe, ocorreu um erro técnico ao tentar aprovar o seu post. Por favor, tente novamente ou use o Dashboard.`;
          await sendWhatsAppText(ownerPhone, replyText, client.slug);
          await finishInbound('manual_review', updateErr);
          return NextResponse.json({ error: 'Failed to approve post.' }, { status: 500 });
        }

        const replyText = `Post aprovado com sucesso! 🎉 Já está pronto para ser enviado para sua rede social.`;
        await sendWhatsAppText(ownerPhone, replyText, client.slug);
        await finishInbound('completed');
        return NextResponse.json({ success: true, reply: replyText }, { status: 200 });
      } else {
        // Treat as an edit instruction
        const ackText = `Entendido! Estou processando as alterações solicitadas para o post com a sua instrução... ⏳`;
        await sendWhatsAppText(ownerPhone, ackText, client.slug);

        try {
          const { editPostWithInstruction } = await import('@/lib/ai-agent');
          const currentDraft = latestPost.content_draft || {};
          const updatedDraft = await editPostWithInstruction(currentDraft, messageText, client.name, client.locale);

          // Pre-render new slides
          const { renderSlidesToPngBase64 } = await import('@/lib/renderer');
          console.log(`Pre-rendering slides for Zero-UI edited post...`);
          const renderResult = await renderSlidesToPngBase64(updatedDraft, client.name);
          if (renderResult.status === 'failed') {
            await finishInbound('manual_review', new Error(renderResult.error));
            return NextResponse.json({ error: 'Failed to render edited post.', render: renderResult }, { status: 503 });
          }
          if (renderResult.status === 'rendered') updatedDraft.rendered_slides = renderResult.slides;
          updatedDraft.rendered_slides_status = renderResult.status;

          // Update DB
          const { data: updatedPost, error: updateErr } = await supabaseAdmin
            .from('instagram_posts')
            .update({
              content_draft: updatedDraft,
              status: 'manual_review'
            })
            .eq('id', latestPost.id)
            .select()
            .single();

          if (updateErr || !updatedPost) {
            throw updateErr || new Error('Failed to update post after edit.');
          }

          // Notify owner with new draft preview
          await notifyClientOfPostDraft(client.id, updatedPost);
          await finishInbound('completed');
          return NextResponse.json({ success: true, message: 'Edited post draft via Zero-UI.' }, { status: 200 });

        } catch (editError) {
          console.error('Error editing post via Zero-UI:', editError);
          const replyText = `Desculpe, tive um problema ao tentar reescrever o post. Poderia descrever a alteração novamente de forma mais simples?`;
          await sendWhatsAppText(ownerPhone, replyText, client.slug);
          await finishInbound('manual_review', editError);
          return NextResponse.json({ error: 'Failed to edit post.' }, { status: 500 });
        }
      }
    }

    // 3. Fetch or Create Chat Session & Extract UTM Attribution
    let utm_source: string | null = null;
    let utm_campaign: string | null = null;
    let utm_medium: string | null = null;

    const utmTagMatch = messageText.match(/\[utm_source:([^|]+)(?:\|utm_campaign:([^\]]+))?\]/i);
    if (utmTagMatch) {
      utm_source = utmTagMatch[1];
      utm_campaign = utmTagMatch[2] || null;
      utm_medium = 'whatsapp_cta';
    } else {
      const srcMatch = messageText.match(/utm_source=([a-zA-Z0-9_\-]+)/i);
      const cmpMatch = messageText.match(/utm_campaign=([a-zA-Z0-9_\-]+)/i);
      const medMatch = messageText.match(/utm_medium=([a-zA-Z0-9_\-]+)/i);
      if (srcMatch) utm_source = srcMatch[1];
      if (cmpMatch) utm_campaign = cmpMatch[1];
      if (medMatch) utm_medium = medMatch[1];
    }

    const { data: sessionData, error: sessionErr } = await supabaseAdmin
      .from('chat_sessions')
      .select('*')
      .eq('client_id', client.id)
      .eq('lead_phone', leadPhone)
      .eq('channel', 'whatsapp')
      .single();

    if (sessionErr && sessionErr.code !== 'PGRST116') { // PGRST116 is not found
      console.error('Error fetching session:', sessionErr);
      await finishInbound('failed', sessionErr);
      return NextResponse.json({ error: 'Database session error.' }, { status: 500 });
    }

    let session = sessionData;

    if (!session) {
      const { data: newSession, error: createErr } = await supabaseAdmin
        .from('chat_sessions')
        .insert({
          client_id: client.id,
          lead_phone: leadPhone,
          channel: 'whatsapp',
          history: [],
          state: { status: 'qualifying', leadPhone, channel: 'whatsapp' },
          utm_source: utm_source || 'organic',
          utm_medium: utm_medium || 'whatsapp_direct',
          utm_campaign: utm_campaign || null,
        })
        .select()
        .single();

      if (createErr || !newSession) {
        console.error('Error creating session:', createErr);
        await finishInbound('failed', createErr);
        return NextResponse.json({ error: 'Failed to create chat session.' }, { status: 500 });
      }
      session = newSession;
    } else if (utm_source && (!session.utm_source || session.utm_source === 'organic')) {
      await supabaseAdmin
        .from('chat_sessions')
        .update({
          utm_source,
          utm_medium: utm_medium || 'whatsapp_direct',
          utm_campaign: utm_campaign || null,
        })
        .eq('id', session.id);
      session.utm_source = utm_source;
      session.utm_campaign = utm_campaign;
    }

    const wasFollowedUp = session.followup_status === 'sent' || (session.state as Record<string, unknown>)?.recovered_pending === true;

    // 3.0 Check LGPD Opt-Out Intent & Status
    const optOutPattern = /\b(parar|sair|descadastrar|cancelar|excluir meus dados|não quero mais|nao quero mais)\b/i;
    const isOptOutRequest = optOutPattern.test(messageText);

    if (session.opted_out || isOptOutRequest) {
      if (session.opted_out && !isOptOutRequest) {
        // Contact is already opted out, silence bot completely
        await finishInbound('ignored');
        return NextResponse.json({ success: true, message: 'Ignore: Contact opted out from automated bot.' }, { status: 200 });
      }

      console.log('[LGPD Opt-Out] Processing authenticated opt-out request.');
      const optOutReply = "Seus dados foram removidos da nossa lista de contatos conforme a LGPD. Você não receberá mais mensagens automáticas.";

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

      // Dispatch polite removal confirmation via Evolution API if configured
      const evoUrl = process.env.EVOLUTION_API_URL;
      const evoKey = process.env.EVOLUTION_API_KEY;
      const instanceName = client.slug;

      if (!isMockMode && evoUrl && evoKey) {
        const sendUrl = `${evoUrl}/message/sendText/${instanceName}`;
        const urlCheck = isSafeUrl(sendUrl);
        if (!urlCheck.safe) {
          console.error(`[SSRF Guard] Blocked unsafe Evolution API URL: ${urlCheck.reason}`);
        } else {
          try {
            await fetch(sendUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'apikey': evoKey,
              },
              body: JSON.stringify({
                number: leadPhone,
                textMessage: { text: optOutReply },
              }),
              signal: AbortSignal.timeout(2500),
            });
          } catch (sendError) {
            console.error('Failed to send Opt-Out confirmation via Evolution API:', sendError);
          }
        }
      } else {
        console.log('[WhatsApp Simulation] Opt-out reply simulated; recipient and content omitted from logs.');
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

    // 3.1 Handle human clerk response learning loop (if message is fromMe)
    const fromMe = data.key?.fromMe;
    const isTerminationCommand = /(?:^|\s|\b)(\/fim|\/encerra|finalizar|encerrar|tchau|obrigado|obrigada|resolvido|concluido|concluído|valeu)(?:\b|\s|$)/i.test(messageText);
    const HANDOVER_PATTERN = /\b(falar com humano|falar com atendente|atendimento humano|passar para humano|pessoa real|atendente humano|suporte humano|falar com consultor|falar com alguem|falar com um humano|falar com uma pessoa|quero humano)\b/i;

    function getBufferMessage(locale?: string): string {
      if (locale === 'en-US' || locale?.startsWith('en')) {
        return "I have forwarded your request to our consultant. While they review your details, please feel free to let me know if there are any other important details about your inquiry.";
      }
      if (locale === 'es-ES' || locale?.startsWith('es')) {
        return "He derivado tu consulta a nuestro consultor. Mientras revisa tus datos, ¿hay algún otro detalle importante que desees compartir sobre tu consulta?";
      }
      return "Encaminhei seu caso ao nosso consultor. Enquanto ele analisa suas informações, você pode me informar se tem algum outro detalhe importante sobre a sua dúvida?";
    }

    if (fromMe) {
      const history = session.history || [];
      const isEscalated = session.state?.status === 'escalated';

      if (isEscalated) {
        const lastUserMsg = [...history].reverse().find((msg) => msg.role === 'user');

        if (lastUserMsg && lastUserMsg.text) {
          try {
            const { extractFAQFromConversation } = await import('@/lib/ai-agent');
            const faq = await extractFAQFromConversation(lastUserMsg.text, messageText, client.name);

            if (faq) {
              await queueMemoryCandidate({
                clientId: client.id,
                type: 'faq',
                source: 'whatsapp_human_resolution',
                content: { question: faq.question, answer: faq.answer },
              });
              console.log('[FAQ Loop] Candidate queued for review.');
            }
          } catch (faqErr) {
            console.error('[FAQ Loop] Error extracting FAQ:', faqErr);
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
          followup_status: 'none',
          followup_count: 0,
          updated_at: new Date().toISOString(),
        })
        .eq('id', session.id);

      await finishInbound('completed');
      return NextResponse.json(
        { success: true, message: isTerminationCommand ? 'Un-escalated chat session via clerk command.' : 'Processed human clerk response.' },
        { status: 200 }
      );
    }

    // 3.2 Dynamic Pause & Automatic AI Resumption Check
    let isEscalated = session.state?.status === 'escalated';

    if (isEscalated) {
      if (isTerminationCommand) {
        console.log('[Dynamic Pause] Termination phrase received; session returned to qualification.');
        isEscalated = false;
        session.state = { ...session.state, status: 'qualifying' };
        const cleanText = messageText.replace(/^(\/fim|\/encerra)\s*/i, '').trim();
        messageText = cleanText || 'Olá';
      } else {
        const lastMsgTime = session.last_message_at ? new Date(session.last_message_at).getTime() : 0;
        const elapsedMinutes = (Date.now() - lastMsgTime) / (1000 * 60);

        if (elapsedMinutes >= 15) {
          console.log(`[Dynamic Pause] Inactivity threshold reached (${elapsedMinutes.toFixed(1)}m >= 15m). Auto-resuming AI for session ${session.id}.`);
          isEscalated = false;
          session.state = { ...session.state, status: 'qualifying' };
        } else {
          console.log('[Dynamic Pause] AI remains paused for an active human session.');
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

    // 3.3 Explicit Human Handover Request Check
    const isExplicitHandover = HANDOVER_PATTERN.test(messageText);
    if (isExplicitHandover) {
      console.log('[Human Handover] Explicit human handover requested.');
      const bufferReply = getBufferMessage(client.locale);
      const history = session.history || [];
      const updatedHistory = [
        ...history,
        { role: 'user', text: messageText },
        { role: 'model', text: bufferReply }
      ].slice(-20);

      const finalState = {
        ...session.state,
        status: 'escalated',
        escalated_at: new Date().toISOString()
      };

      await supabaseAdmin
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
        .eq('id', session.id);

      // Async non-blocking admin notification for explicit human handover
      void notifyAdmin({
        clientName: client.name,
        leadName: session.state?.leadName || 'Lead WhatsApp',
        leadPhone,
        channel: 'whatsapp',
        reason: session.state?.reason || messageText,
        triggerReason: 'escalated',
        sessionId: session.id,
        ownerPhone: brandIdentity?.owner_phone,
        adminWebhookUrl: brandIdentity?.admin_webhook_url,
      });

      const evoUrl = process.env.EVOLUTION_API_URL;
      const evoKey = process.env.EVOLUTION_API_KEY;
      const instanceName = client.slug;

      if (!isMockMode && evoUrl && evoKey) {
        const handoverSendUrl = `${evoUrl}/message/sendText/${instanceName}`;
        const handoverUrlCheck = isSafeUrl(handoverSendUrl);
        if (!handoverUrlCheck.safe) {
          console.error(`[SSRF Guard] Blocked unsafe Evolution API URL for handover: ${handoverUrlCheck.reason}`);
        } else {
          try {
            await fetch(handoverSendUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'apikey': evoKey,
              },
              body: JSON.stringify({
                number: leadPhone,
                options: { delay: 1000, presence: 'composing' },
                textMessage: { text: bufferReply },
              }),
              signal: AbortSignal.timeout(2500),
            });
          } catch (sendError) {
            console.error('Failed to send Handover buffer reply via Evolution API:', sendError);
          }
        }
      } else {
        console.log('[WhatsApp Simulation] Handover reply simulated; recipient and content omitted from logs.');
      }

      await finishInbound('completed');
      return NextResponse.json({
        success: true,
        reply: bufferReply,
        status: 'escalated',
        action: 'escalate'
      }, { status: 200 });
    }

    // 4. Fetch busy slots for scheduling
    let busySlots: { start: string; end: string }[] = [];
    if (client.google_calendar_id) {
      const timeMin = new Date();
      const timeMax = new Date();
      timeMax.setDate(timeMax.getDate() + 3); // check next 3 days
      busySlots = await getCalendarBusySlots(client.google_calendar_id, timeMin, timeMax);
    }

    // 4.1 Fetch Client FAQs from Database for RAG context
    const { data: faqs } = await supabaseAdmin
      .from('faq_base')
      .select('question, answer')
      .eq('client_id', client.id);

    const faqList = faqs || [];

    // 5. Run the Chat Agent
    const history = session.history || [];
    const chatState = session.state || { status: 'qualifying', leadPhone };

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
      authenticatedClientId: client.id,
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
        : getBufferMessage(client.locale);
    }

    // 6. Handle agent actions (escalation or booking creation)
    let googleEventId: string | null | undefined;

    if (agentResult.action === 'escalate' || agentResult.newState.status === 'escalated') {
      agentResult.newState.status = 'escalated';
      if (!agentResult.reply || agentResult.reply.trim().length === 0) {
        agentResult.reply = getBufferMessage(client.locale);
      }
    }

    if ((agentResult.action === 'create_booking' || agentResult.action === 'reschedule_booking') && agentResult.booking) {
      let actionClaimId: string | null = null;
      let providerEffectConfirmed = false;
      try {
        const start = new Date(agentResult.booking.start);
        const end = new Date(agentResult.booking.end);
        const actionKey = buildAgentActionKey({
          clientId: client.id,
          leadPhone,
          action: agentResult.action,
          start: start.toISOString(),
          end: end.toISOString(),
        });
        const actionClaim = await claimAgentActionEffect({ clientId: client.id, actionKey, actionType: agentResult.action });
        if (!actionClaim.claimed) {
          if (actionClaim.disposition === 'manual_review') throw new Error('Booking action is already incomplete and requires manual review.');
          agentResult.action = undefined;
          agentResult.booking = undefined;
        } else {
          actionClaimId = actionClaim.id;
        }

        if (!agentResult.booking) {
          // Idempotent duplicate: the previously completed booking remains authoritative.
        } else {

        const briefingDescription = generateLeadBriefing(
          agentResult.newState.leadName || 'Lead WhatsApp',
          leadPhone,
          agentResult.newState.reason,
          agentResult.scoreLabel,
          agentResult.leadProfileSummary
        );
        if (!client.google_calendar_id) throw new Error('Client calendar is not configured.');
        let calendarEffectStatus: 'simulated' | 'scheduled' = 'scheduled';

        // Check if lead already has a scheduled appointment to update/reschedule
        const { data: existingEvent } = await supabaseAdmin
          .from('calendar_events')
          .select('*')
          .eq('client_id', client.id)
          .eq('lead_phone', leadPhone)
          .eq('status', 'scheduled')
          .order('created_at', { ascending: false })
          .maybeSingle();

        if (existingEvent) {
          // Update Google Calendar & calendar_events table
          if (existingEvent.google_event_id) {
            const providerEvent = await updateCalendarEvent(client.google_calendar_id, existingEvent.google_event_id, {
              summary: `Consulta - ${agentResult.newState.leadName || 'Lead WhatsApp'}`,
              description: briefingDescription,
              startTime: start,
              endTime: end,
              attendeeEmail: agentResult.newState.attendeeEmail,
            });
            calendarEffectStatus = providerEvent.status === 'simulated' ? 'simulated' : 'scheduled';
            providerEffectConfirmed = providerEvent.status !== 'simulated';
          } else {
            throw new Error('Existing event has no provider id for safe reschedule.');
          }

          const { error: updateBookingError } = await supabaseAdmin
            .from('calendar_events')
            .update({
              start_time: start.toISOString(),
              end_time: end.toISOString(),
              reminder_sent_24h: false,
              reminder_sent_2h: false,
              status: calendarEffectStatus,
            })
            .eq('id', existingEvent.id)
            .eq('client_id', client.id);
          if (updateBookingError) throw new Error('Provider booking changed but local event update failed.');

          googleEventId = existingEvent.google_event_id;
        } else {
          // Create new Google Calendar event & insert into calendar_events
          {
            const googleEvent = await createCalendarEvent(client.google_calendar_id, {
              summary: `Consulta - ${agentResult.newState.leadName || 'Lead WhatsApp'}`,
              description: briefingDescription,
              startTime: start,
              endTime: end,
              attendeeEmail: agentResult.newState.attendeeEmail,
            });
            googleEventId = googleEvent.id;
            calendarEffectStatus = googleEvent.status === 'simulated' ? 'simulated' : 'scheduled';
            providerEffectConfirmed = googleEvent.status !== 'simulated';
          }

          const { error: insertBookingError } = await supabaseAdmin
            .from('calendar_events')
            .insert({
              client_id: client.id,
              lead_name: agentResult.newState.leadName || 'Lead WhatsApp',
              lead_phone: leadPhone,
              start_time: start.toISOString(),
              end_time: end.toISOString(),
              google_event_id: googleEventId || null,
              status: calendarEffectStatus,
              is_recovered: wasFollowedUp,
              reminder_sent_24h: false,
              reminder_sent_2h: false,
            });
          if (insertBookingError) throw new Error('Provider booking created but local event insert failed.');
        }

        if (actionClaimId) {
          await finishAgentActionEffect({ clientId: client.id, id: actionClaimId, status: calendarEffectStatus === 'simulated' ? 'simulated' : 'completed' });
        }
        }

      } catch (calError) {
        console.error('Error creating/updating Google Calendar booking:', calError);
        if (actionClaimId) {
          await finishAgentActionEffect({
            clientId: client.id,
            id: actionClaimId,
            status: providerEffectConfirmed ? 'manual_review' : 'failed',
            error: calError,
          });
        }
        agentResult.reply = getBufferMessage(client.locale);
        agentResult.newState.status = 'escalated';
        agentResult.action = 'escalate';
      }
    }

    // Update history
    const updatedHistory = [
      ...history,
      { role: 'user', text: messageText },
      { role: 'model', text: agentResult.reply }
    ].slice(-20); // Keep last 20 messages to keep context window reasonable

    // 7. The transport result is explicit; simulation never becomes delivery.
    const delivery = agentResult.quickReplies && agentResult.quickReplies.length > 0
      ? await sendWhatsAppButtons(leadPhone, agentResult.reply, agentResult.quickReplies, client.name, undefined, client.slug)
      : await sendWhatsAppText(leadPhone, agentResult.reply, client.slug);

    const finalState = {
      ...agentResult.newState,
      recovered_pending: wasFollowedUp && agentResult.action !== 'create_booking' && agentResult.action !== 'reschedule_booking',
      outbound_delivery_status: delivery.status,
    };

    // Save updated session to Supabase
    const { error: sessionUpdateError } = await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: finalState,
        score_label: agentResult.scoreLabel || session.score_label || 'morno',
        lead_profile_summary: agentResult.leadProfileSummary || session.lead_profile_summary || {},
        last_interaction_by: delivery.status === 'delivered' ? 'model' : 'user',
        last_message_at: new Date().toISOString(),
        followup_status: 'none',
        followup_count: 0,
        updated_at: new Date().toISOString()
      })
      .eq('id', session.id);
    if (sessionUpdateError) {
      throw new Error('Outbound reply completed but chat session persistence failed.');
    }

    let icsContent: string | undefined;
    if ((agentResult.action === 'create_booking' || agentResult.action === 'reschedule_booking') && agentResult.booking) {
      const { generateIcsContent } = await import('@/lib/google-calendar');
      icsContent = generateIcsContent({
        summary: `Consulta - ${agentResult.newState.leadName || 'Lead WhatsApp'}`,
        description: generateLeadBriefing(
          agentResult.newState.leadName || 'Lead WhatsApp',
          leadPhone,
          agentResult.newState.reason,
          agentResult.scoreLabel,
          agentResult.leadProfileSummary
        ),
        startTime: new Date(agentResult.booking.start),
        endTime: new Date(agentResult.booking.end),
        attendeeEmail: agentResult.newState.attendeeEmail,
      });
    }

    await finishInbound('completed');
    return NextResponse.json({
      success: true,
      reply: agentResult.reply,
      status: agentResult.newState.status,
      action: agentResult.action,
      delivery_status: delivery.status,
      ...(icsContent ? { icsContent } : {}),
    }, { status: 200 });

  } catch (error) {
    console.error('Webhook error:', error);
    try {
      await finishInbound('manual_review', error);
    } catch (ledgerError) {
      console.error('Failed to mark inbound webhook for manual review:', ledgerError);
    }
    if (payload) {
      await saveWebhookToDlq({
        clientId: dlqClient?.id || null,
        channel: 'whatsapp',
        payload: { ...payload, _clientSlug: clientSlug },
        error,
      });

      void notifyAdmin({
        clientId: dlqClient?.id,
        clientName: dlqClient?.name || 'WhatsApp',
        leadName: 'Lead WhatsApp',
        leadPhone: payload?.data?.key?.remoteJid?.replace('@s.whatsapp.net', '') || 'Não informado',
        channel: 'whatsapp',
        reason: `Falha no webhook WhatsApp: ${error instanceof Error ? error.message : String(error)}`,
        triggerReason: 'escalated',
      });
    }
    return NextResponse.json({
      success: false,
      queued_to_dlq: true,
      message: 'Erro de processamento no webhook salvo na DLQ para retentativa.',
    }, { status: 202 });
  }
}, { channel: 'whatsapp', routeName: '/api/whatsapp/webhook' });
