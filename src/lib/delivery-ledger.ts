import crypto from 'crypto';
import { supabaseAdmin } from './supabase-admin';
import { DeliveryStatus } from './delivery-result';

export function buildDeliveryKey(input: { clientId: string; effectType: string; objectId: string }): string {
  return crypto.createHash('sha256')
    .update(`${input.clientId}|${input.effectType}|${input.objectId}`)
    .digest('hex');
}

export type DeliveryClaim =
  | { claimed: true; id: string }
  | { claimed: false; id: string; disposition: 'simulated' | 'delivered' | 'manual_review' };

export async function claimDeliveryEffect(input: {
  clientId: string;
  effectType: string;
  objectId: string;
  channel: 'whatsapp' | 'instagram' | 'admin' | 'fiscal';
}): Promise<DeliveryClaim> {
  const effectKey = buildDeliveryKey(input);
  const find = async () => {
    const { data, error } = await supabaseAdmin
      .from('outbound_delivery_effects')
      .select('id, status')
      .eq('client_id', input.clientId)
      .eq('effect_key', effectKey)
      .maybeSingle();
    if (error) throw new Error('Failed to inspect delivery ledger.');
    return data as { id: string; status: string } | null;
  };
  const existing = await find();
  if (existing) {
    return {
      claimed: false,
      id: existing.id,
      disposition: existing.status === 'delivered' ? 'delivered' : existing.status === 'simulated' ? 'simulated' : 'manual_review',
    };
  }
  const { data, error } = await supabaseAdmin
    .from('outbound_delivery_effects')
    .insert({
      client_id: input.clientId,
      effect_key: effectKey,
      effect_type: input.effectType,
      object_id: input.objectId,
      channel: input.channel,
      status: 'processing',
      updated_at: new Date().toISOString(),
    })
    .select('id')
    .maybeSingle();
  if (!error && data) return { claimed: true, id: data.id };
  const raced = await find();
  if (raced) return {
    claimed: false,
    id: raced.id,
    disposition: raced.status === 'delivered' ? 'delivered' : raced.status === 'simulated' ? 'simulated' : 'manual_review',
  };
  throw new Error('Failed to claim delivery effect.');
}

export async function finishDeliveryEffect(input: {
  id: string;
  clientId: string;
  status: DeliveryStatus | 'manual_review';
  error?: string;
}): Promise<void> {
  const { error } = await supabaseAdmin
    .from('outbound_delivery_effects')
    .update({
      status: input.status,
      last_error: input.error?.slice(0, 500),
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.id)
    .eq('client_id', input.clientId);
  if (error) throw new Error('Failed to finish delivery effect.');
}
