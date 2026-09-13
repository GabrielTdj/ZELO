import { supabaseAdmin } from './supabase-admin';

export type AgentActionClaim =
  | { claimed: true; id: string }
  | { claimed: false; disposition: 'duplicate' | 'manual_review'; id: string };

export async function claimAgentActionEffect(input: {
  clientId: string;
  actionKey: string;
  actionType: 'create_booking' | 'reschedule_booking';
}): Promise<AgentActionClaim> {
  const find = async () => {
    const { data } = await supabaseAdmin
      .from('agent_action_effects')
      .select('id, status')
      .eq('client_id', input.clientId)
      .eq('action_key', input.actionKey)
      .maybeSingle();
    return data as { id: string; status: string } | null;
  };
  const existing = await find();
  if (existing) {
    return { claimed: false, disposition: existing.status === 'completed' || existing.status === 'simulated' ? 'duplicate' : 'manual_review', id: existing.id };
  }

  const { data, error } = await supabaseAdmin
    .from('agent_action_effects')
    .insert({
      client_id: input.clientId,
      action_key: input.actionKey,
      action_type: input.actionType,
      status: 'processing',
      updated_at: new Date().toISOString(),
    })
    .select('id, status')
    .maybeSingle();
  if (!error && data) return { claimed: true, id: data.id };

  const raced = await find();
  if (raced) return { claimed: false, disposition: raced.status === 'completed' || raced.status === 'simulated' ? 'duplicate' : 'manual_review', id: raced.id };
  throw new Error('Failed to claim agent action effect.');
}

export async function finishAgentActionEffect(input: {
  clientId: string;
  id: string;
  status: 'simulated' | 'completed' | 'failed' | 'manual_review';
  error?: unknown;
}): Promise<void> {
  const { error } = await supabaseAdmin
    .from('agent_action_effects')
    .update({
      status: input.status,
      last_error: input.error instanceof Error ? input.error.message.slice(0, 500) : undefined,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.id)
    .eq('client_id', input.clientId);
  if (error) throw new Error('Failed to update agent action ledger.');
}
