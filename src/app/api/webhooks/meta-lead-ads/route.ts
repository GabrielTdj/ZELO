import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';
import { validateMetaSignature, sanitizePromptInput, isSafeUrl, timingSafeEqualText } from '@/lib/security';
import { runChatAgent } from '@/lib/ai-agent';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { getCalendarBusySlots } from '@/lib/google-calendar';
import { saveWebhookToDlq } from '@/lib/dlq';
import { notifyAdmin } from '@/lib/admin-notifier';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { Client } from '@/types/database.types';
import { MetaLeadAdsPayload } from '@/types/webhooks';
import { claimDeliveryEffect, finishDeliveryEffect } from '@/lib/delivery-ledger';

/**
 * GET /api/webhooks/meta-lead-ads
 * Meta Webhook Verification Endpoint (hub.challenge)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  const expectedToken = process.env.META_VERIFY_TOKEN || process.env.META_WEBHOOK_VERIFY_TOKEN;

  if (!expectedToken) {
    console.error('[Meta Webhook] Verification token is not configured.');
    return NextResponse.json({ error: 'Webhook não configurado.' }, { status: 503 });
  }

  if (mode === 'subscribe' && timingSafeEqualText(token, expectedToken)) {
    console.log('[Meta Webhook] GET Handshake verified successfully.');
    return new NextResponse(challenge, { status: 200 });
  }

  console.warn('[Meta Webhook] GET Handshake failed. Invalid token.');
  return NextResponse.json({ error: 'Token de verificação inválido.' }, { status: 403 });
}

/**
 * POST /api/webhooks/meta-lead-ads
 * Receives Meta Instant Form Lead Ads webhook events.
 */
export const POST = withApiErrorHandler(async function POST(request: NextRequest) {
  let payload: MetaLeadAdsPayload = {};
  let client: Partial<Client> | null = null;
  let deliveryClaimId: string | null = null;

  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get('x-hub-signature-256') || request.headers.get('x-hub-signature');

    // 1. Signature Validation (Rule: Security Guardian)
    if (!validateMetaSignature(rawBody, signatureHeader)) {
      console.error('[Meta Webhook] Invalid HMAC-SHA256 signature header.');
      return NextResponse.json(
        { error: 'Assinatura Meta Lead Ads (x-hub-signature-256) inválida.' },
        { status: 401 }
      );
    }

    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Payload JSON malformado.' }, { status: 400 });
    }

    // 2. Extract Event Data
    const changeValue = (payload?.entry?.[0]?.changes?.[0]?.value || payload?.value || payload) as Record<string, unknown>;
    const adId = changeValue.ad_id ? String(changeValue.ad_id) : null;
    const formId = changeValue.form_id ? String(changeValue.form_id) : null;
    const leadgenId = changeValue.leadgen_id ? String(changeValue.leadgen_id) : null;
    const pageId = changeValue.page_id ? String(changeValue.page_id) : null;

    console.log('[Meta Webhook] Authenticated event received.', {
      object: payload.object || null,
      entryId: payload.entry?.[0]?.id || null,
      hasLeadgenId: Boolean(leadgenId),
      hasPageId: Boolean(pageId),
    });

    let fieldDataList: Array<{ name: string; values: string[] }> = [];

    // Extract inline field data if provided in payload (e.g. test tools or custom proxy)
    if (Array.isArray(changeValue.field_data)) {
      fieldDataList = changeValue.field_data;
    } else if (Array.isArray(payload.field_data)) {
      fieldDataList = payload.field_data;
    } else if (Array.isArray(payload.lead_data)) {
      fieldDataList = payload.lead_data;
    }

    // Fetch from Meta Graph API if leadgenId is provided and META_ACCESS_TOKEN exists
    const metaToken = process.env.META_ACCESS_TOKEN;
    if (leadgenId && metaToken && fieldDataList.length === 0) {
      const graphUrl = `https://graph.facebook.com/v19.0/${leadgenId}?access_token=${metaToken}`;
      const safeCheck = isSafeUrl(graphUrl);

      if (safeCheck.safe) {
        try {
          const apiRes = await fetch(graphUrl);
          if (apiRes.ok) {
            const apiJson = await apiRes.json();
            if (Array.isArray(apiJson.field_data)) {
              fieldDataList = apiJson.field_data;
            }
          } else {
            console.error(`Meta Graph API returned status ${apiRes.status}`);
          }
        } catch (apiErr) {
          console.error('Error fetching lead details from Meta Graph API:', apiErr);
        }
      } else {
        console.warn(`Blocked unsafe URL for Meta Graph API: ${safeCheck.reason}`);
      }
    }

    // Parse lead attributes from fieldDataList
    const changeVal = changeValue as Record<string, any>;
    let rawLeadName: string | null = (changeVal.lead_name ? String(changeVal.lead_name) : null) || (changeVal.full_name ? String(changeVal.full_name) : null) || null;
    let rawLeadPhone: string | null = (changeVal.lead_phone ? String(changeVal.lead_phone) : null) || (changeVal.phone_number ? String(changeVal.phone_number) : null) || (changeVal.phone ? String(changeVal.phone) : null) || null;
    let rawLeadEmail: string | null = changeVal.email ? String(changeVal.email) : null;
    let rawUtmSource: string | null = null;
    let rawUtmMedium: string | null = null;
    let rawUtmCampaign: string | null = null;

    for (const field of fieldDataList) {
      const fieldName = (field.name || '').toLowerCase();
      const val = field.values?.[0] || '';

      if (!rawLeadName && (fieldName.includes('full_name') || fieldName.includes('nome') || fieldName.includes('name'))) {
        rawLeadName = val;
      }
      if (!rawLeadPhone && (fieldName.includes('phone') || fieldName.includes('telefone') || fieldName.includes('whatsapp') || fieldName.includes('celular'))) {
        rawLeadPhone = val;
      }
      if (!rawLeadEmail && fieldName.includes('email')) {
        rawLeadEmail = val;
      }
      if (fieldName === 'utm_source') rawUtmSource = val;
      if (fieldName === 'utm_medium') rawUtmMedium = val;
      if (fieldName === 'utm_campaign') rawUtmCampaign = val;
    }

    // Fallbacks
    const leadName = sanitizePromptInput(rawLeadName || 'Lead Meta');
    const leadEmail = rawLeadEmail ? sanitizePromptInput(rawLeadEmail) : null;
    const rawPhoneClean = rawLeadPhone ? String(rawLeadPhone) : '';
    const leadPhone = normalizePhoneNumber(rawPhoneClean);

    if (!leadPhone) {
      console.warn('[Meta Webhook] Could not resolve a valid lead phone number from payload.');
      return NextResponse.json(
        { error: 'Telefone do lead não fornecido ou inválido.' },
        { status: 400 }
      );
    }

    if (!leadgenId) {
      return NextResponse.json({ error: 'leadgen_id é obrigatório para idempotência.' }, { status: 400 });
    }

    const utmSource = sanitizePromptInput(rawUtmSource || 'meta_lead_ads');
    const utmMedium = sanitizePromptInput(rawUtmMedium || 'cpc');
    const utmCampaign = sanitizePromptInput(rawUtmCampaign || adId || formId || 'instant_form');
    const fbclid = sanitizePromptInput(adId || leadgenId || '');

    // 3. Resolve the tenant only from the provider identity inside the signed body.
    // The URL slug is not covered by Meta's body signature and is only an
    // additional constraint; it must never select a tenant on its own.
    const { searchParams } = new URL(request.url);
    const slugParam = searchParams.get('slug');

    client = null;

    if (pageId) {
      const { data: matchingClients } = await supabaseAdmin
        .from('clients')
        .select('id, name, brand_description, brand_identity, google_calendar_id, locale, slug, currency_symbol, timezone')
        .contains('brand_identity', { meta_page_id: pageId })
        .limit(2);

      if (matchingClients?.length === 1) {
        client = matchingClients[0];
      }
    }

    if (!client?.id || (slugParam && client.slug !== slugParam)) {
      console.error('[Meta Webhook] Client not found for explicit provider identity.');
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }
    const resolvedClientId = client.id;

    const deliveryClaim = await claimDeliveryEffect({
      clientId: resolvedClientId,
      effectType: 'meta_lead_initial_response',
      objectId: leadgenId,
      channel: 'whatsapp',
    });
    if (!deliveryClaim.claimed) {
      return NextResponse.json({
        processed: true,
        duplicate: true,
        delivery_status: deliveryClaim.disposition,
      }, { status: 200 });
    }
    deliveryClaimId = deliveryClaim.id;

    // 4. Create or Update Chat Session with UTM Attribution
    const { data: sessionData } = await supabaseAdmin
      .from('chat_sessions')
      .select('*')
      .eq('client_id', client.id)
      .eq('lead_phone', leadPhone)
      .eq('channel', 'whatsapp')
      .single();

    let session = sessionData;

    const initialState = {
      status: 'qualifying',
      leadPhone,
      leadName,
      leadEmail,
      form_id: formId,
      ad_id: adId,
      meta_leadgen_id: leadgenId,
      source: 'meta_lead_ads',
      channel: 'whatsapp',
    };

    if (!session) {
      const { data: newSession, error: createErr } = await supabaseAdmin
        .from('chat_sessions')
        .insert({
          client_id: client.id,
          lead_phone: leadPhone,
          channel: 'whatsapp',
          history: [],
          state: initialState,
          utm_source: utmSource,
          utm_medium: utmMedium,
          utm_campaign: utmCampaign,
          fbclid: fbclid || null,
        })
        .select()
        .single();

      if (createErr || !newSession) {
        console.error('[Meta Webhook] Error creating chat session:', createErr);
        return NextResponse.json({ error: 'Erro ao criar sessão de chat.' }, { status: 500 });
      }
      session = newSession;
    } else {
      // Update session with lead data and UTM parameters if missing/organic
      const updatedState = {
        ...session.state,
        leadName: session.state?.leadName || leadName,
        leadEmail: session.state?.leadEmail || leadEmail,
        form_id: formId || session.state?.form_id,
        ad_id: adId || session.state?.ad_id,
      };

      await supabaseAdmin
        .from('chat_sessions')
        .update({
          state: updatedState,
          utm_source: session.utm_source === 'organic' || !session.utm_source ? utmSource : session.utm_source,
          utm_medium: session.utm_medium === 'whatsapp_direct' || !session.utm_medium ? utmMedium : session.utm_medium,
          utm_campaign: session.utm_campaign || utmCampaign,
          fbclid: session.fbclid || fbclid || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', session.id);
      
      session.state = updatedState;
    }

    // 5. Trigger Initial AI Qualification Message (< 10 seconds execution)
    let busySlots: { start: string; end: string }[] = [];
    if (client.google_calendar_id) {
      const timeMin = new Date();
      const timeMax = new Date();
      timeMax.setDate(timeMax.getDate() + 3);
      busySlots = await getCalendarBusySlots(client.google_calendar_id, timeMin, timeMax);
    }

    const { data: faqs } = await supabaseAdmin
      .from('faq_base')
      .select('question, answer')
      .eq('client_id', client.id);

    const faqList = faqs || [];
    const history = session.history || [];
    const chatState = session.state || initialState;

    const initialUserMessage = `[Formulário Meta Lead Ads] Olá, me chamo ${leadName} e acabei de me cadastrar pelo formulário.`;

    const agentResult = await runChatAgent(
      client as any,
      history,
      chatState,
      initialUserMessage,
      busySlots,
      faqList
    );

    // Save history exchange to database
    const updatedHistory = [
      ...history,
      { role: 'user', text: initialUserMessage },
      { role: 'model', text: agentResult.reply }
    ].slice(-20);
    const delivery = await sendWhatsAppText(leadPhone, agentResult.reply, client.slug);

    const { error: updateError } = await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: {
          ...chatState,
          ...agentResult.newState,
          outbound_delivery_status: delivery.status,
        },
        last_interaction_by: delivery.status === 'delivered' ? 'model' : 'user',
        last_message_at: new Date().toISOString(),
        followup_status: 'none',
        followup_count: 0,
        updated_at: new Date().toISOString(),
      })
      .eq('id', session.id);

    if (updateError) {
      await finishDeliveryEffect({
        id: deliveryClaimId,
        clientId: resolvedClientId,
        status: delivery.status === 'delivered' ? 'manual_review' : delivery.status,
        error: 'Initial response transport completed but session state update failed.',
      });
      deliveryClaimId = null;
      throw new Error('Failed to persist Meta Lead Ads delivery state.');
    }

    await finishDeliveryEffect({
      id: deliveryClaimId,
      clientId: resolvedClientId,
      status: delivery.status,
      error: delivery.status === 'failed' ? delivery.error : undefined,
    });
    deliveryClaimId = null;

    console.log('[Meta Webhook] Initial response transport completed.', { status: delivery.status });

    return NextResponse.json({
      success: true,
      lead_phone: leadPhone,
      lead_name: leadName,
      reply: agentResult.reply,
      status: agentResult.newState.status,
      action: agentResult.action,
      delivery_status: delivery.status,
    }, { status: 200 });

  } catch (error) {
    console.error('[Meta Webhook] Error processing webhook:', error);
    if (deliveryClaimId && client?.id) {
      try {
        await finishDeliveryEffect({ id: deliveryClaimId, clientId: client.id, status: 'failed', error: String(error) });
      } catch (ledgerError) {
        console.error('[Meta Webhook] Failed to finalize delivery ledger.', ledgerError);
      }
    }
    if (payload) {
      await saveWebhookToDlq({
        clientId: client?.id || null,
        channel: 'meta_lead_ads',
        payload,
        error,
      });

      void notifyAdmin({
        clientId: client?.id,
        clientName: client?.name || 'Meta Lead Ads',
        leadName: String(payload?.lead_name || 'Lead Meta Ads'),
        leadPhone: String(payload?.phone_number || 'Não informado'),
        channel: 'meta_lead_ads',
        reason: `Falha no webhook Meta Lead Ads: ${error instanceof Error ? error.message : String(error)}`,
        triggerReason: 'escalated',
      });
    }
    return NextResponse.json({
      success: true,
      queued_to_dlq: true,
      message: 'Erro no webhook Meta Lead Ads salvo na DLQ para retentativa.',
    }, { status: 200 });
  }
}, { routeName: '/api/webhooks/meta-lead-ads' });
