import { supabaseAdmin } from '@/lib/supabase';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';
import { runChatAgent } from '@/lib/ai-agent';
import { getCalendarBusySlots, createCalendarEvent } from '@/lib/google-calendar';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { sendInstagramMessage } from '@/lib/instagram-notifier';
import { sanitizePromptInput, redactCredentials } from '@/lib/security';
import { processPaymentApproved, processPaymentFailed } from '@/lib/fiscal-subscription-agent';
import { Client, Json } from '@/types/database.types';

export interface DlqRecord {
  id: string;
  client_id?: string | null;
  channel: 'whatsapp' | 'instagram' | 'meta_lead_ads' | 'google_lead_ads' | 'mercadopago' | 'cron_growth_ads_pacing' | string;
  payload: Json | Record<string, unknown>;
  attempts: number;
  last_error?: string | null;
  diagnostic_tag?: string | null;
  stack_trace?: string | null;
  error_signature?: string | null;
  severity?: 'P0' | 'P1' | 'P2' | string | null;
  status: 'pending' | 'retried' | 'abandoned' | 'failed_permanent';
  created_at?: string;
  updated_at?: string;
}

/**
 * Saves a failed webhook execution payload into the failed_webhooks_dlq table.
 */
export async function saveWebhookToDlq(params: {
  clientId?: string | null;
  channel: 'whatsapp' | 'instagram' | 'meta_lead_ads' | 'google_lead_ads' | 'mercadopago' | 'cron_growth_ads_pacing' | string;
  payload: unknown;
  error: unknown;
}): Promise<void> {
  const rawErrorMessage = params.error instanceof Error ? params.error.message : String(params.error || 'Unknown webhook processing error');
  const errorMessage = redactCredentials(rawErrorMessage);
  console.error(`[DLQ Interceptor] Queuing failed webhook for channel "${params.channel}":`, errorMessage);

  try {
    const { error: insertErr } = await supabaseAdmin
      .from('failed_webhooks_dlq')
      .insert({
        client_id: params.clientId || null,
        channel: params.channel,
        payload: params.payload || {},
        attempts: 1,
        last_error: errorMessage,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

    if (insertErr) {
      console.error('[DLQ Interceptor] Critical error inserting record into failed_webhooks_dlq:', insertErr);
    } else {
      console.log(`[DLQ Interceptor] Webhook payload successfully stored in DLQ (channel: ${params.channel}).`);
    }
  } catch (err) {
    console.error('[DLQ Interceptor] Exception while saving to DLQ:', err);
  }
}

export const logFailedWebhookToDLQ = saveWebhookToDlq;

/**
 * Processes a single DLQ item for re-execution.
 */
export async function processDlqItem(item: DlqRecord): Promise<{ success: boolean; error?: string }> {
  try {
    switch (item.channel) {
      case 'whatsapp':
        return await retryWhatsAppWebhook(item);
      case 'instagram':
        return await retryInstagramWebhook(item);
      case 'meta_lead_ads':
        return await retryMetaLeadAdsWebhook(item);
      case 'google_lead_ads':
        return await retryGoogleLeadAdsWebhook(item);
      case 'mercadopago':
        return await retryMercadoPagoWebhook(item);
      case 'cron_growth_ads_pacing':
        return { success: true };
      default:
        return { success: false, error: `Canal de webhook desconhecido: ${item.channel}` };
    }
  } catch (err: unknown) {
    const msg = redactCredentials(err instanceof Error ? err.message : String(err));
    console.error(`[DLQ Retry Engine] Failed to process item ${item.id} for channel ${item.channel}:`, msg);
    return { success: false, error: msg };
  }
}


// -----------------------------------------------------------------------------
// WhatsApp Retry Implementation
// -----------------------------------------------------------------------------
async function retryWhatsAppWebhook(item: DlqRecord): Promise<{ success: boolean; error?: string }> {
  const payload = (item.payload || {}) as Record<string, unknown>;
  const data = payload.data as Record<string, unknown> | undefined;
  if (!data) {
    return { success: true }; // Nothing to retry if payload lacks data envelope
  }

  const key = data.key as { remoteJid?: string } | undefined;
  const remoteJid = key?.remoteJid || '';
  const rawLeadPhone = remoteJid.replace('@s.whatsapp.net', '');
  const leadPhone = normalizePhoneNumber(rawLeadPhone);

  if (!leadPhone) {
    return { success: false, error: 'Could not resolve lead phone from WhatsApp payload.' };
  }

  const message = data.message as { conversation?: string; extendedTextMessage?: { text?: string }; imageMessage?: { caption?: string } } | undefined;
  const messageText = message?.conversation || 
                      message?.extendedTextMessage?.text || 
                      message?.imageMessage?.caption || 
                      '';

  if (!messageText) {
    return { success: true }; // Nothing to process for empty text
  }

  // Resolve client
  let client: Client | null = null;
  if (item.client_id) {
    const { data: found } = await supabaseAdmin
      .from('clients')
      .select('*')
      .eq('id', item.client_id)
      .single();
    client = found;
  }

  const clientSlug = typeof payload._clientSlug === 'string' ? payload._clientSlug : undefined;
  if (!client && clientSlug) {
    const { data: found } = await supabaseAdmin
      .from('clients')
      .select('*')
      .eq('slug', clientSlug)
      .single();
    client = found;
  }

  if (!client) {
    return { success: false, error: 'Client not found for WhatsApp retry.' };
  }

  // Check LGPD Opt-Out
  const { data: session } = await supabaseAdmin
    .from('chat_sessions')
    .select('*')
    .eq('client_id', client.id)
    .eq('lead_phone', leadPhone)
    .eq('channel', 'whatsapp')
    .maybeSingle();

  if (session?.opted_out) {
    console.log(`[DLQ Retry WhatsApp] Lead ${leadPhone} has opted out. Skipping retry.`);
    return { success: true };
  }

  // Fetch calendar busy slots & FAQs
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
  const history = session?.history || [];
  const chatState = session?.state || { status: 'qualifying', leadPhone, channel: 'whatsapp' };

  // Run agent
  const agentResult = await runChatAgent(
    client,
    history,
    chatState,
    messageText,
    busySlots,
    faqList
  );

  // Handle booking creation if needed
  if (agentResult.action === 'create_booking' && agentResult.booking && client.google_calendar_id) {
    try {
      const start = new Date(agentResult.booking.start);
      const end = new Date(agentResult.booking.end);

      const googleEvent = await createCalendarEvent(client.google_calendar_id, {
        summary: `Consulta - ${agentResult.newState.leadName || 'Lead WhatsApp'}`,
        description: `Agendado automaticamente pelo bot de IA via DLQ Retry.\nTelefone: ${leadPhone}`,
        startTime: start,
        endTime: end,
        attendeeEmail: agentResult.newState.attendeeEmail,
      });

      await supabaseAdmin.from('calendar_events').insert({
        client_id: client.id,
        lead_name: agentResult.newState.leadName || 'Lead WhatsApp',
        lead_phone: leadPhone,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        google_event_id: googleEvent.id,
        status: 'scheduled',
        is_recovered: false,
      });
    } catch (calErr) {
      console.error('[DLQ Retry WhatsApp] Calendar creation error:', calErr);
    }
  }

  // Update session
  const updatedHistory = [
    ...history,
    { role: 'user', text: messageText },
    { role: 'model', text: agentResult.reply }
  ].slice(-20);

  if (session) {
    await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: agentResult.newState,
        last_interaction_by: 'model',
        last_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', session.id);
  } else {
    await supabaseAdmin.from('chat_sessions').insert({
      client_id: client.id,
      lead_phone: leadPhone,
      channel: 'whatsapp',
      history: updatedHistory,
      state: agentResult.newState,
      last_interaction_by: 'model',
      last_message_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
  }

  // Send WhatsApp message
  await sendWhatsAppText(leadPhone, agentResult.reply);
  return { success: true };
}

// -----------------------------------------------------------------------------
// Instagram Retry Implementation
// -----------------------------------------------------------------------------
async function retryInstagramWebhook(item: DlqRecord): Promise<{ success: boolean; error?: string }> {
  const payload = (item.payload as Record<string, any>) || {};
  const entry = payload?.entry?.[0];
  const messaging = entry?.messaging?.[0];

  if (!messaging || messaging.message?.is_echo) {
    return { success: true };
  }

  const senderId = messaging.sender?.id ? String(messaging.sender.id) : null;
  const recipientId = messaging.recipient?.id ? String(messaging.recipient.id) : null;
  const rawMessageText = messaging.message?.text || '';

  if (!senderId || !rawMessageText) {
    return { success: true };
  }

  const messageText = sanitizePromptInput(rawMessageText);

  // Resolve client
  let client: Client | null = null;
  if (item.client_id) {
    const { data: found } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, google_calendar_id, locale')
      .eq('id', item.client_id)
      .single();
    client = found;
  }

  if (!client && recipientId) {
    const { data: allClients } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, google_calendar_id, locale');

    if (allClients && allClients.length > 0) {
      client = (allClients as Client[]).find((c: Client) => {
        const brand = c.brand_identity as { instagram_page_id?: string; meta_page_id?: string } | null;
        return brand?.instagram_page_id === recipientId || brand?.meta_page_id === recipientId;
      }) || null;
    }
  }

  if (!client) {
    const { data: demoClient } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, google_calendar_id, locale')
      .eq('slug', 'zelo-demo')
      .single();
    client = demoClient;
  }

  if (!client) {
    return { success: false, error: 'Client not found for Instagram retry.' };
  }

  // Fetch session
  const { data: session } = await supabaseAdmin
    .from('chat_sessions')
    .select('*')
    .eq('client_id', client.id)
    .eq('lead_phone', senderId)
    .eq('channel', 'instagram')
    .maybeSingle();

  if (session?.opted_out) {
    console.log(`[DLQ Retry Instagram] Lead ${senderId} has opted out. Skipping retry.`);
    return { success: true };
  }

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
  const history = session?.history || [];
  const chatState = session?.state || { status: 'qualifying', leadPhone: senderId, channel: 'instagram' };

  const agentResult = await runChatAgent(
    client,
    history,
    chatState,
    messageText,
    busySlots,
    faqList
  );

  const updatedHistory = [
    ...history,
    { role: 'user', text: messageText },
    { role: 'model', text: agentResult.reply }
  ].slice(-20);

  if (session) {
    await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: agentResult.newState,
        last_interaction_by: 'model',
        last_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', session.id);
  } else {
    await supabaseAdmin.from('chat_sessions').insert({
      client_id: client.id,
      lead_phone: senderId,
      channel: 'instagram',
      history: updatedHistory,
      state: agentResult.newState,
      last_interaction_by: 'model',
      last_message_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
  }

  await sendInstagramMessage(senderId, agentResult.reply);
  return { success: true };
}

// -----------------------------------------------------------------------------
// Meta Lead Ads Retry Implementation
// -----------------------------------------------------------------------------
async function retryMetaLeadAdsWebhook(item: DlqRecord): Promise<{ success: boolean; error?: string }> {
  const payload = (item.payload as Record<string, any>) || {};
  const changeValue = payload?.entry?.[0]?.changes?.[0]?.value || payload?.value || payload;
  const pageId = changeValue?.page_id ? String(changeValue.page_id) : null;

  let fieldDataList: Array<{ name: string; values: string[] }> = [];

  if (Array.isArray(changeValue?.field_data)) {
    fieldDataList = changeValue.field_data;
  } else if (Array.isArray(payload?.field_data)) {
    fieldDataList = payload.field_data;
  }

  let rawLeadName: string | null = changeValue?.lead_name || changeValue?.full_name || null;
  let rawLeadPhone: string | null = changeValue?.lead_phone || changeValue?.phone_number || changeValue?.phone || null;

  for (const field of fieldDataList) {
    const fieldName = (field.name || '').toLowerCase();
    const val = field.values?.[0] || '';
    if (!rawLeadName && (fieldName.includes('full_name') || fieldName.includes('nome') || fieldName.includes('name'))) {
      rawLeadName = val;
    }
    if (!rawLeadPhone && (fieldName.includes('phone') || fieldName.includes('telefone') || fieldName.includes('whatsapp') || fieldName.includes('celular'))) {
      rawLeadPhone = val;
    }
  }

  const leadName = sanitizePromptInput(rawLeadName || 'Lead Meta');
  const leadPhone = normalizePhoneNumber(rawLeadPhone || '');

  if (!leadPhone) {
    return { success: false, error: 'Could not resolve valid lead phone number for Meta Lead Ads retry.' };
  }

  let client: Client | null = null;
  if (item.client_id) {
    const { data: found } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, google_calendar_id, locale')
      .eq('id', item.client_id)
      .single();
    client = found;
  }

  if (!client && pageId) {
    const { data: allClients } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, google_calendar_id, locale');

    if (allClients && allClients.length > 0) {
      client = (allClients as Client[]).find((c: Client) => (c.brand_identity as { meta_page_id?: string } | null)?.meta_page_id === pageId) || null;
    }
  }

  if (!client) {
    const { data: demoClient } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, google_calendar_id, locale')
      .eq('slug', 'zelo-demo')
      .single();
    client = demoClient;
  }

  if (!client) {
    return { success: false, error: 'Client not found for Meta Lead Ads retry.' };
  }

  // Fetch session
  const { data: session } = (await supabaseAdmin
    .from('chat_sessions')
    .select('*')
    .eq('client_id', (client as any).id)
    .eq('lead_phone', leadPhone)
    .eq('channel', 'whatsapp')
    .maybeSingle()) as any;

  if (session?.opted_out) {
    console.log(`[DLQ Retry Meta] Lead ${leadPhone} has opted out. Skipping retry.`);
    return { success: true };
  }

  let busySlots: { start: string; end: string }[] = [];
  if ((client as any).google_calendar_id) {
    const timeMin = new Date();
    const timeMax = new Date();
    timeMax.setDate(timeMax.getDate() + 3);
    busySlots = await getCalendarBusySlots((client as any).google_calendar_id, timeMin, timeMax);
  }

  const { data: faqs } = (await supabaseAdmin
    .from('faq_base')
    .select('question, answer')
    .eq('client_id', (client as any).id)) as any;

  const faqList = faqs || [];
  const history = session?.history || [];
  const chatState = session?.state || { status: 'qualifying', leadPhone, leadName, channel: 'whatsapp' };

  const initialUserMessage = `[Formulário Meta Lead Ads] Olá, me chamo ${leadName} e acabei de me cadastrar pelo formulário.`;

  const agentResult = await runChatAgent(
    client,
    history,
    chatState,
    initialUserMessage,
    busySlots,
    faqList
  );

  const updatedHistory = [
    ...history,
    { role: 'user', text: initialUserMessage },
    { role: 'model', text: agentResult.reply }
  ].slice(-20);

  if (session) {
    await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: { ...chatState, ...agentResult.newState },
        last_interaction_by: 'model',
        last_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as any)
      .eq('id', session.id);
  } else {
    await supabaseAdmin.from('chat_sessions').insert({
      client_id: (client as any).id,
      lead_phone: leadPhone,
      channel: 'whatsapp',
      history: updatedHistory,
      state: { ...chatState, ...agentResult.newState },
      last_interaction_by: 'model',
      last_message_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    } as any);
  }

  await sendWhatsAppText(leadPhone, agentResult.reply);
  return { success: true };
}

// -----------------------------------------------------------------------------
// Google Lead Ads Retry Implementation
// -----------------------------------------------------------------------------
async function retryGoogleLeadAdsWebhook(item: DlqRecord): Promise<{ success: boolean; error?: string }> {
  const payload = (item.payload as Record<string, any>) || {};
  const userColumnData = Array.isArray(payload.user_column_data) ? payload.user_column_data : [];

  let rawLeadName: string | null = payload.full_name || payload.lead_name || payload.name || null;
  let rawLeadPhone: string | null = payload.phone_number || payload.lead_phone || payload.phone || null;
  let rawLeadEmail: string | null = payload.email || payload.lead_email || null;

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
  }

  const leadName = sanitizePromptInput(rawLeadName || 'Lead Google Ads');
  const leadPhone = normalizePhoneNumber(rawLeadPhone || '');

  if (!leadPhone) {
    return { success: false, error: 'Could not resolve valid lead phone number for Google Lead Ads retry.' };
  }

  let client: Client | null = null;
  if (item.client_id) {
    const { data: found } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, google_calendar_id, locale')
      .eq('id', item.client_id)
      .single();
    client = found;
  }

  if (!client) {
    const { data: demoClient } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, google_calendar_id, locale')
      .eq('slug', 'zelo-demo')
      .single();
    client = demoClient;
  }

  if (!client) {
    return { success: false, error: 'Client not found for Google Lead Ads retry.' };
  }

  const { data: session } = (await supabaseAdmin
    .from('chat_sessions')
    .select('*')
    .eq('client_id', (client as any).id)
    .eq('lead_phone', leadPhone)
    .eq('channel', 'whatsapp')
    .maybeSingle()) as any;

  if (session?.opted_out) {
    console.log(`[DLQ Retry Google] Lead ${leadPhone} has opted out. Skipping retry.`);
    return { success: true };
  }

  let busySlots: { start: string; end: string }[] = [];
  if ((client as any).google_calendar_id) {
    const timeMin = new Date();
    const timeMax = new Date();
    timeMax.setDate(timeMax.getDate() + 3);
    busySlots = await getCalendarBusySlots((client as any).google_calendar_id, timeMin, timeMax);
  }

  const { data: faqs } = (await supabaseAdmin
    .from('faq_base')
    .select('question, answer')
    .eq('client_id', (client as any).id)) as any;

  const faqList = faqs || [];
  const history = session?.history || [];
  const chatState = session?.state || { status: 'qualifying', leadPhone, leadName, channel: 'whatsapp' };

  const initialUserMessage = `[Formulário Google Ads] Olá, me chamo ${leadName} e acabei de me cadastrar pelo formulário.`;

  const agentResult = await runChatAgent(
    client,
    history,
    chatState,
    initialUserMessage,
    busySlots,
    faqList
  );

  const updatedHistory = [
    ...history,
    { role: 'user', text: initialUserMessage },
    { role: 'model', text: agentResult.reply }
  ].slice(-20);

  if (session) {
    await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: { ...chatState, ...agentResult.newState },
        last_interaction_by: 'model',
        last_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as any)
      .eq('id', session.id);
  } else {
    await supabaseAdmin.from('chat_sessions').insert({
      client_id: (client as any).id,
      lead_phone: leadPhone,
      channel: 'whatsapp',
      history: updatedHistory,
      state: { ...chatState, ...agentResult.newState },
      last_interaction_by: 'model',
      last_message_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    } as any);
  }

  await sendWhatsAppText(leadPhone, agentResult.reply);
  return { success: true };
}

// -----------------------------------------------------------------------------
// Mercado Pago Retry Implementation
// -----------------------------------------------------------------------------
async function retryMercadoPagoWebhook(item: DlqRecord): Promise<{ success: boolean; error?: string }> {
  const payload = (item.payload as Record<string, any>) || {};
  const type = String(payload.type || payload.action || '');
  const paymentId = String(payload.data?.id || payload.id || '');
  const status = String(payload.status || payload.data?.status || '');

  const isApproved = type.includes('approved') || status === 'approved' || (type === 'payment.created' && status === 'approved');
  const isFailed = type.includes('failed') || type.includes('rejected') || status === 'rejected' || status === 'cancelled';

  if (isApproved) {
    const amount = Number(payload.transaction_amount || payload.data?.transaction_amount || 299);
    const currency = String(payload.currency_code || payload.currency_id || payload.data?.currency_id || 'BRL');
    const tier = payload.metadata?.tier || payload.data?.metadata?.tier || 'intermediate';
    const phone = payload.payer?.phone?.number || payload.metadata?.phone || payload.external_reference;
    const clientId = item.client_id || payload.metadata?.client_id || payload.external_reference;
    const email = payload.payer?.email || payload.metadata?.email;
    const name = payload.payer?.first_name
      ? `${payload.payer.first_name} ${payload.payer.last_name || ''}`.trim()
      : payload.metadata?.name;
    const taxId = payload.payer?.identification?.number || payload.metadata?.tax_id;

    await processPaymentApproved({
      paymentId,
      clientId,
      phone,
      email,
      name,
      taxId,
      amount,
      currency,
      tier,
      status: 'approved',
      rawPayload: payload,
    });
    return { success: true };
  }

  if (isFailed) {
    const amount = Number(payload.transaction_amount || payload.data?.transaction_amount || 299);
    const currency = String(payload.currency_code || payload.currency_id || payload.data?.currency_id || 'BRL');
    const phone = payload.payer?.phone?.number || payload.metadata?.phone || payload.external_reference;
    const clientId = item.client_id || payload.metadata?.client_id || payload.external_reference;

    await processPaymentFailed({
      paymentId,
      clientId,
      phone,
      amount,
      currency,
      status: 'failed',
      reason: payload.status_detail || 'Payment failed or rejected (DLQ Retry)',
      rawPayload: payload,
    });
    return { success: true };
  }

  return { success: true };
}


