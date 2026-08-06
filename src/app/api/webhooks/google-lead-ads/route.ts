import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';
import { sanitizePromptInput } from '@/lib/security';
import { runChatAgent } from '@/lib/ai-agent';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { getCalendarBusySlots } from '@/lib/google-calendar';
import { saveWebhookToDlq } from '@/lib/dlq';
import { notifyAdmin } from '@/lib/admin-notifier';

/**
 * POST /api/webhooks/google-lead-ads
 * Receives Google Ads Lead Form Extension webhooks and triggers autonomous WhatsApp qualification in < 10s.
 */
export async function POST(request: NextRequest) {
  let payload: any = {};
  let client: any = null;

  try {
    const rawBody = await request.text();
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Payload JSON malformado.' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const expectedSecret = process.env.GOOGLE_ADS_WEBHOOK_SECRET;

    // 1. Authentication Check
    if (!expectedSecret) {
      if (process.env.NODE_ENV === 'production') {
        console.error('[CRITICAL] GOOGLE_ADS_WEBHOOK_SECRET not set in production. Blocking.');
        return NextResponse.json({ error: 'Webhook secret not configured.' }, { status: 500 });
      }
      console.warn('[Security Warning] GOOGLE_ADS_WEBHOOK_SECRET not configured. Allowing in dev.');
    } else {
      // Validates against google_key in payload, or secret query param
      const incomingKey = payload.google_key || searchParams.get('secret') || searchParams.get('google_key');
      if (incomingKey !== expectedSecret) {
        console.warn('[Google Lead Ads Webhook] Authentication failed: Secret key mismatch.');
        return NextResponse.json(
          { error: 'Chave secreta Google Ads (google_key) inválida.' },
          { status: 401 }
        );
      }
    }

    console.log('[Google Lead Ads Webhook] Received payload:', JSON.stringify(payload, null, 2));

    // 2. Data Extraction from Google Lead Form Payload
    const userColumnData = Array.isArray(payload.user_column_data) ? payload.user_column_data : [];
    const leadId = payload.lead_id ? String(payload.lead_id) : null;
    const formId = payload.form_id ? String(payload.form_id) : null;
    const campaignId = payload.campaign_id ? String(payload.campaign_id) : null;
    const adgroupId = payload.adgroup_id ? String(payload.adgroup_id) : null;
    const rawGclid = payload.gclid ? String(payload.gclid) : null;

    let rawLeadName: string | null = payload.full_name || payload.lead_name || payload.name || null;
    let rawLeadPhone: string | null = payload.phone_number || payload.lead_phone || payload.phone || null;
    let rawLeadEmail: string | null = payload.email || payload.lead_email || null;
    let rawUtmSource: string | null = payload.utm_source || null;
    let rawUtmMedium: string | null = payload.utm_medium || null;
    let rawUtmCampaign: string | null = payload.utm_campaign || null;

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

    const utmSource = sanitizePromptInput(rawUtmSource || 'google_ads');
    const utmMedium = sanitizePromptInput(rawUtmMedium || 'cpc');
    const utmCampaign = sanitizePromptInput(
      rawUtmCampaign || (campaignId ? `campaign_${campaignId}` : (formId ? `form_${formId}` : 'lead_form_extension'))
    );
    const gclid = sanitizePromptInput(rawGclid || leadId || '');

    // 3. Resolve Client
    const slugParam = searchParams.get('slug');
    if (slugParam) {
      const { data: foundClient } = await supabaseAdmin
        .from('clients')
        .select('id, name, brand_description, brand_identity, google_calendar_id, locale, currency_symbol, timezone')
        .eq('slug', slugParam)
        .single();
      client = foundClient;
    }

    if (!client) {
      const { data: demoClient } = await supabaseAdmin
        .from('clients')
        .select('id, name, brand_description, brand_identity, google_calendar_id, locale, currency_symbol, timezone')
        .eq('slug', 'zelo-demo')
        .single();
      client = demoClient;
    }

    if (!client) {
      console.error('[Google Lead Ads Webhook] Client not found for slug or fallback.');
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }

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

    await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: {
          ...chatState,
          ...agentResult.newState,
        },
        last_interaction_by: 'model',
        last_message_at: new Date().toISOString(),
        followup_status: 'none',
        followup_count: 0,
        updated_at: new Date().toISOString(),
      })
      .eq('id', session.id);

    // Dispatch WhatsApp message via Evolution API
    await sendWhatsAppText(leadPhone, agentResult.reply);

    console.log(`[Google Lead Ads Webhook] Dispatched initial AI response to ${leadPhone} in <10s: "${agentResult.reply}"`);

    return NextResponse.json({
      success: true,
      lead_phone: leadPhone,
      lead_name: leadName,
      reply: agentResult.reply,
      status: agentResult.newState.status,
      action: agentResult.action,
    }, { status: 200 });

  } catch (error) {
    console.error('[Google Lead Ads Webhook] Error processing webhook:', error);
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
      clientName: client?.name || 'Google Lead Ads',
      leadName: payload?.full_name || 'Lead Google Ads',
      leadPhone: payload?.phone_number || '000000000',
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
}
