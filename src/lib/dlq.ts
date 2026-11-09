import { supabaseAdmin } from '@/lib/supabase-admin';
import { redactCredentials } from '@/lib/security';
import { Json } from '@/types/database.types';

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

export async function saveWebhookToDlq(params: {
  clientId?: string | null;
  channel: DlqRecord['channel'];
  payload: unknown;
  error: unknown;
}): Promise<void> {
  const rawMessage = params.error instanceof Error ? params.error.message : String(params.error || 'Unknown webhook processing error');
  const errorMessage = redactCredentials(rawMessage).slice(0, 1_000);
  const { error } = await supabaseAdmin.from('failed_webhooks_dlq').insert({
    client_id: params.clientId || null,
    channel: params.channel,
    payload: params.payload && typeof params.payload === 'object' ? params.payload : {},
    attempts: 1,
    last_error: errorMessage,
    status: 'pending',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error('Falha ao persistir item na DLQ.');
}

export const logFailedWebhookToDLQ = saveWebhookToDlq;

export async function processDlqItem(item: DlqRecord): Promise<{ success: false; error: string }> {
  const knownHighRisk = new Set(['whatsapp', 'instagram', 'meta_lead_ads', 'google_lead_ads', 'mercadopago']);
  if (knownHighRisk.has(item.channel)) {
    return {
      success: false,
      error: 'High-risk events are never replayed automatically; provider state, tenant and idempotency ledger require manual reconciliation.',
    };
  }
  if (item.channel === 'cron_growth_ads_pacing') {
    return { success: false, error: 'Budget pacing requires measured spend and manual approval before any external change.' };
  }
  return { success: false, error: `Canal de webhook desconhecido: ${item.channel}` };
}
