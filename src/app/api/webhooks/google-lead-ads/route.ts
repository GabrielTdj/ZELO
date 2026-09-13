import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';
import { sanitizePromptInput } from '@/lib/security';
import { runChatAgent } from '@/lib/ai-agent';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { getCalendarBusySlots } from '@/lib/google-calendar';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { saveWebhookToDlq } from '@/lib/dlq';
import { notifyAdmin } from '@/lib/admin-notifier';
import { GoogleLeadAdsPayload } from '@/types/webhooks';
import { Client } from '@/types/database.types';
import { validateGoogleAdsWebhookKey } from '@/lib/google-ads-webhook-auth';
import { claimDeliveryEffect, finishDeliveryEffect } from '@/lib/delivery-ledger';

/**
 * POST /api/webhooks/google-lead-ads
 * Receives Google Ads Lead Form webhooks and proposes an initial qualification response.
 */
export const POST = withApiErrorHandler(async function POST(request: NextRequest) {
  let payload: GoogleLeadAdsPayload = {};
  let client: any = null;
  let deliveryClaimId: string | null = null;

  try {
    const rawBody = await request.text();
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Payload JSON malformado.' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const slugParam = searchParams.get('slug');

    // 1. Authenticate the official google_key and bind it to the requested tenant.
    // Query-string secrets are rejected because URLs are routinely logged.
    const auth = validateGoogleAdsWebhookKey({
      slug: slugParam,
      incomingKey: payload.google_key ? String(payload.google_key) : null,
    });
    if (!auth.authorized) {
      if (auth.reason === 'misconfigured') {
        console.error('[Google Lead Ads Webhook] Per-tenant key map is not configured.');
        return NextResponse.json({ error: 'Webhook Google Ads não configurado.' }, { status: 503 });
      }
      console.warn('[Google Lead Ads Webhook] Authentication failed: Secret key mismatch.');
      return NextResponse.json(
        { error: 'Chave secreta Google Ads (google_key) inválida.' },
        { status: auth.reason === 'invalid_request' ? 400 : 401 }
      );
    }

    // 2. Data Extraction from Google Lead Form Payload
    const userColumnData = Array.isArray(payload.user_column_data) ? payload.user_column_data : [];
    const leadId = payload.lead_id ? String(payload.lead_id) : null;
    const formId = payload.form_id ? String(payload.form_id) : null;
    const campaignId = payload.campaign_id ? String(payload.campaign_id) : null;
    const adgroupId = payload.adgroup_id ? String(payload.adgroup_id) : null;
    const rawGclid = payload.gclid ? String(payload.gclid) : null;

    console.log('[Google Lead Ads Webhook] Authenticated event received.', {
      leadId: leadId || null,
      formId: formId || null,
      campaignId: campaignId || null,
      isTest: payload.is_test === true,
    });

    const payloadRec: Record<string, any> = (payload || {}) as Record<string, any>;
    let rawLeadName: string | null = (payloadRec.full_name ? String(payloadRec.full_name) : null) || (payloadRec.lead_name ? String(payloadRec.lead_name) : null) || (payloadRec.name ? String(payloadRec.name) : null);
    let rawLeadPhone: string | null = (payloadRec.phone_number ? String(payloadRec.phone_number) : null) || (payloadRec.lead_phone ? String(payloadRec.lead_phone) : null) || (payloadRec.phone ? String(payloadRec.phone) : null);
    let rawLeadEmail: string | null = (payloadRec.email ? String(payloadRec.email) : null) || (payloadRec.lead_email ? String(payloadRec.lead_email) : null);
    let rawUtmSource: string | null = payloadRec.utm_source ? String(payloadRec.utm_source) : null;
    let rawUtmMedium: string | null = payloadRec.utm_medium ? String(payloadRec.utm_medium) : null;
    let rawUtmCampaign: string | null = payloadRec.utm_campaign ? String(payloadRec.utm_campaign) : null;

    // Parse attributes from user_column_data array if present
    for (const col of userColumnData) {
      const colId = (col.column_id || '').toUpperCase();
      const colName = (col.column_name || '').toLowerCase();
      const val = col.string_value || '';

      if (!rawLeadName && (colId === 'FULL_NAME' || colName.includes('full name') || colName.includes('nome') || colName.includes('name'))) {
        rawLeadName = val;
      }
      if (!rawLeadPhone && (colId === 'PHONE_NUMBER' || colName.includes('phone') || colName.includes('telefone') || colName.includes('celular') || colName.includes('whatsapp'))) {
        rawLeadPhone = val;
      }
      if (!rawLeadEmail && (colId === 'EMAIL' || colName.includes('email'))) {
        rawLeadEmail = val;
      }
      if (colName === 'utm_source') rawUtmSource = val;
      if (colName === 'utm_medium') rawUtmMedium = val;
      if (colName === 'utm_campaign') rawUtmCampaign = val;
    }

    // Sanitize inputs & normalize phone
    const leadName = sanitizePromptInput(rawLeadName || 'Lead Google Ads');
    const leadEmail = rawLeadEmail ? sanitizePromptInput(rawLeadEmail) : null;
    const rawPhoneClean = rawLeadPhone ? String(rawLeadPhone) : '';
    const leadPhone = normalizePhoneNumber(rawPhoneClean);

    if (!leadPhone) {
      console.warn('[Google Lead Ads Webhook] Could not resolve valid lead phone number from payload.');
      return NextResponse.json(
        { error: 'Telefone do lead não fornecido ou inválido.' },
        { status: 400 }
      );
    }

    if (!leadId) {
      return NextResponse.json({ error: 'lead_id é obrigatório para idempotência.' }, { status: 400 });
    }

    const utmSource = sanitizePromptInput(rawUtmSource || 'google_ads');
    const utmMedium = sanitizePromptInput(rawUtmMedium || 'cpc');
    const utmCampaign = sanitizePromptInput(
      rawUtmCampaign || (campaignId ? `campaign_${campaignId}` : (formId ? `form_${formId}` : 'lead_form_extension'))
    );
    const gclid = sanitizePromptInput(rawGclid || leadId || '');

    // 3. Resolve Client
    const { data: foundClient } = await supabaseAdmin
      .from('clients')
      .select('id, name, slug, brand_description, brand_identity, google_calendar_id, locale, currency_symbol, timezone')
      .eq('slug', slugParam)
      .single();
    client = foundClient;

    if (!client) {
      console.error('[Google Lead Ads Webhook] Client not found for explicit slug.');
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }

    const deliveryClaim = await claimDeliveryEffect({
      clientId: client.id,
      effectType: 'google_lead_initial_response',
      objectId: leadId,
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

    // 4. Create or Update Chat Session with Google Ads UTM Attribution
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
      campaign_id: campaignId,
      adgroup_id: adgroupId,
      google_lead_id: leadId,
      gclid,
      source: 'google_lead_ads',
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
          gclid: gclid || null,
        })
        .select()
        .single();

      if (createErr || !newSession) {
        console.error('[Google Lead Ads Webhook] Error creating chat session:', createErr);
        return NextResponse.json({ error: 'Erro ao criar sessão de chat.' }, { status: 500 });
      }
      session = newSession;
    } else {
      const updatedState = {
        ...session.state,
        leadName: session.state?.leadName || leadName,
        leadEmail: session.state?.leadEmail || leadEmail,
        form_id: formId || session.state?.form_id,
        campaign_id: campaignId || session.state?.campaign_id,
        google_lead_id: leadId || session.state?.google_lead_id,
      };

      await supabaseAdmin
        .from('chat_sessions')
        .update({
          state: updatedState,
          utm_source: session.utm_source === 'organic' || !session.utm_source ? utmSource : session.utm_source,
          utm_medium: session.utm_medium === 'whatsapp_direct' || !session.utm_medium ? utmMedium : session.utm_medium,
          utm_campaign: session.utm_campaign || utmCampaign,
          gclid: session.gclid || gclid || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', session.id);

      session.state = updatedState;
    }

    // 5. Trigger Initial AI Qualification Message (< 10s execution SLA)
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

    const initialUserMessage = `[Formulário Google Ads] Olá, me chamo ${leadName} e acabei de me cadastrar pelo formulário.`;

    const agentResult = await runChatAgent(
      client,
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
        clientId: client.id,
        status: delivery.status === 'delivered' ? 'manual_review' : delivery.status,
        error: 'Initial response transport completed but session state update failed.',
      });
      deliveryClaimId = null;
      throw new Error('Failed to persist Google Lead Ads delivery state.');
    }

    await finishDeliveryEffect({
      id: deliveryClaimId,
      clientId: client.id,
      status: delivery.status,
      error: delivery.status === 'failed' ? delivery.error : undefined,
    });
    deliveryClaimId = null;

    console.log('[Google Lead Ads Webhook] Initial response transport completed.', { status: delivery.status });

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
    console.error('[Google Lead Ads Webhook] Error processing webhook:', error);
    if (deliveryClaimId && client?.id) {
      try {
        await finishDeliveryEffect({ id: deliveryClaimId, clientId: client.id, status: 'failed', error: String(error) });
      } catch (ledgerError) {
        console.error('[Google Lead Ads Webhook] Failed to finalize delivery ledger.', ledgerError);
      }
    }
    if (payload) {
      await saveWebhookToDlq({
        clientId: client?.id || null,
        channel: 'google_lead_ads',
        payload,
        error,
      });
    }
    await notifyAdmin({
      clientId: client?.id,
      clientName: String(client?.name || 'Google Lead Ads'),
      leadName: String((payload as any)?.full_name || 'Lead Google Ads'),
      leadPhone: String((payload as any)?.phone_number || '000000000'),
      channel: 'google_lead_ads',
      reason: `Falha no webhook Google Lead Ads: ${error instanceof Error ? error.message : String(error)}`,
      triggerReason: 'escalated',
    });

    return NextResponse.json({
      success: false,
      queued_to_dlq: true,
      message: 'Erro no webhook Google Lead Ads salvo na DLQ para retentativa.',
    }, { status: 200 });
  }
}, { channel: 'google_lead_ads', routeName: '/api/webhooks/google-lead-ads' });
