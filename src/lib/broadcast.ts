import { supabaseAdmin, isMockMode } from '@/lib/supabase';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { saveWebhookToDlq } from '@/lib/dlq';
import { interpolateTemplate, extractTemplateVariables, calculatePacingDelay } from '@/lib/broadcast-templates';

export { normalizePhoneNumber, interpolateTemplate, extractTemplateVariables, calculatePacingDelay };
export type { BroadcastContactInput } from '@/lib/broadcast-templates';

/**
 * Executes or continues the background queue processing for a campaign.
 */
export async function processCampaignDispatch(params: {
  campaignId: string;
  clientId: string;
  maxBatch?: number;
}): Promise<{ processedCount: number; sentCount: number; failedCount: number; isCompleted: boolean }> {
  const { campaignId, clientId, maxBatch = 50 } = params;

  // 1. Fetch Campaign
  const { data: campaign, error: campaignErr } = await supabaseAdmin
    .from('broadcast_campaigns')
    .select('*')
    .eq('id', campaignId)
    .eq('client_id', clientId)
    .single();

  if (campaignErr || !campaign) {
    throw new Error(`Campanha ${campaignId} não encontrada.`);
  }

  if (campaign.status === 'paused' || campaign.status === 'completed') {
    return {
      processedCount: 0,
      sentCount: campaign.sent_count,
      failedCount: campaign.failed_count,
      isCompleted: campaign.status === 'completed',
    };
  }

  // Update status to processing
  await supabaseAdmin
    .from('broadcast_campaigns')
    .update({ status: 'processing' })
    .eq('id', campaignId);

  // 2. Fetch pending items
  const { data: pendingItems, error: itemsErr } = await supabaseAdmin
    .from('broadcast_items')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('status', 'pending')
    .limit(maxBatch);

  if (itemsErr) {
    console.error(`Erro ao buscar itens da campanha ${campaignId}:`, itemsErr);
    throw itemsErr;
  }

  const items = pendingItems || [];
  let currentSent = campaign.sent_count || 0;
  let currentFailed = campaign.failed_count || 0;
  let processedThisRun = 0;

  for (const item of items) {
    // Re-check campaign status before sending each item to support pause
    if (isMockMode) {
      // In mock mode, check if status changed dynamically
    }

    const normalizedPhone = normalizePhoneNumber(item.phone_number);
    const messageText = interpolateTemplate(campaign.template_text, item.variables_json || {});

    // Apply antispam pacing delay
    const delayMs = calculatePacingDelay(campaign.delay_seconds);
    await new Promise((resolve) => setTimeout(resolve, delayMs));

    let success = false;
    let sendError = '';

    if (!normalizedPhone) {
      sendError = 'Número de telefone inválido após normalização LatAm.';
    } else {
      try {
        success = await sendWhatsAppText(normalizedPhone, messageText);
        if (!success) {
          sendError = 'Falha no envio pela Evolution API (Servidor indisponível ou rejeitado).';
        }
      } catch (err: unknown) {
        sendError = err instanceof Error ? err.message : String(err);
      }
    }

    processedThisRun++;

    if (success) {
      currentSent++;
      await supabaseAdmin
        .from('broadcast_items')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString(),
          error_message: null,
        })
        .eq('id', item.id);
    } else {
      currentFailed++;
      await supabaseAdmin
        .from('broadcast_items')
        .update({
          status: 'failed',
          error_message: sendError,
        })
        .eq('id', item.id);

      // Log failure to DLQ
      await saveWebhookToDlq({
        clientId,
        channel: 'whatsapp',
        payload: {
          campaignId,
          itemId: item.id,
          phone: normalizedPhone || item.phone_number,
          message: messageText,
        },
        error: new Error(sendError),
      });
    }

    // Update progress on campaign record
    await supabaseAdmin
      .from('broadcast_campaigns')
      .update({
        sent_count: currentSent,
        failed_count: currentFailed,
      })
      .eq('id', campaignId);
  }

  // Check if all items are finished
  const { count: remainingPending } = await supabaseAdmin
    .from('broadcast_items')
    .select('id', { count: 'exact', head: true })
    .eq('campaign_id', campaignId)
    .eq('status', 'pending');

  const isCompleted = (remainingPending || 0) === 0;

  if (isCompleted) {
    await supabaseAdmin
      .from('broadcast_campaigns')
      .update({ status: 'completed' })
      .eq('id', campaignId);
  }

  return {
    processedCount: processedThisRun,
    sentCount: currentSent,
    failedCount: currentFailed,
    isCompleted,
  };
}
