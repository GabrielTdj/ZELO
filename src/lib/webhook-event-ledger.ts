import { supabaseAdmin } from './supabase-admin';

export type WebhookEventClaim =
  | { claimed: true; id: string }
  | { claimed: false; id: string; disposition: 'duplicate' | 'manual_review' };

export async function claimWebhookEvent(input: {
  provider: 'evolution' | 'instagram';
  clientId: string;
  eventKey: string;
}): Promise<WebhookEventClaim> {
  const find = async () => {
    const { data, error } = await supabaseAdmin
      .from('inbound_webhook_events')
      .select('id, status')
      .eq('provider', input.provider)
      .eq('client_id', input.clientId)
      .eq('event_key', input.eventKey)
      .maybeSingle();
    if (error) throw new Error('Failed to inspect inbound webhook ledger.');
    return data as { id: string; status: string } | null;
  };

  const existing = await find();
  if (existing) {
    return {
      claimed: false,
      id: existing.id,
      disposition: existing.status === 'completed' || existing.status === 'ignored' ? 'duplicate' : 'manual_review',
    };
  }

  const { data, error } = await supabaseAdmin
    .from('inbound_webhook_events')
    .insert({
      provider: input.provider,
      client_id: input.clientId,
      event_key: input.eventKey,
      status: 'processing',
      updated_at: new Date().toISOString(),
    })
    .select('id')
    .maybeSingle();
  if (!error && data) return { claimed: true, id: data.id };

  const raced = await find();
  if (raced) {
    return {
      claimed: false,
      id: raced.id,
      disposition: raced.status === 'completed' || raced.status === 'ignored' ? 'duplicate' : 'manual_review',
    };
  }
  throw new Error('Failed to claim inbound webhook event.');
}

export async function finishWebhookEvent(input: {
  id: string;
  clientId: string;
  status: 'completed' | 'ignored' | 'failed' | 'manual_review';
  error?: unknown;
}): Promise<void> {
  const { error } = await supabaseAdmin
    .from('inbound_webhook_events')
    .update({
      status: input.status,
      last_error: input.error instanceof Error ? input.error.message.slice(0, 500) : undefined,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.id)
    .eq('client_id', input.clientId);
  if (error) throw new Error('Failed to finish inbound webhook event.');
}
