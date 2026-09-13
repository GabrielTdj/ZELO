import { supabaseAdmin } from './supabase-admin';
import { mergeEditableBrandIdentity, pickEditableBrandIdentity, restoreEditableBrandIdentity } from './brand-identity-policy';

export type MemoryReviewDecision = 'approve' | 'reject' | 'rollback';

type ReviewCandidate = {
  id: string;
  client_id: string;
  candidate_type: 'faq' | 'tone_rule' | 'brand_identity';
  content: Record<string, unknown>;
  status: 'pending' | 'blocked' | 'approved' | 'rejected' | 'rolled_back';
};

function boundedText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  return normalized.length > 0 && normalized.length <= max ? normalized : null;
}

async function setCandidateStatus(input: {
  candidateId: string;
  clientId: string;
  reviewerId: string;
  status: 'approved' | 'rejected' | 'rolled_back';
}): Promise<void> {
  const { error } = await supabaseAdmin
    .from('memory_review_queue')
    .update({
      status: input.status,
      reviewed_by: input.reviewerId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', input.candidateId)
    .eq('client_id', input.clientId);
  if (error) throw new Error('Failed to record memory review.');
}

export async function reviewMemoryCandidate(input: {
  candidateId: string;
  clientId: string;
  reviewerId: string;
  decision: MemoryReviewDecision;
}): Promise<{ status: 'approved' | 'rejected' | 'rolled_back' }> {
  const { data, error } = await supabaseAdmin
    .from('memory_review_queue')
    .select('id, client_id, candidate_type, content, status')
    .eq('id', input.candidateId)
    .eq('client_id', input.clientId)
    .maybeSingle();
  if (error) throw new Error('Failed to read memory candidate.');
  if (!data) throw new Error('Memory candidate not found.');
  const candidate = data as ReviewCandidate;

  if (input.decision === 'reject') {
    if (candidate.status !== 'pending' && candidate.status !== 'blocked') {
      throw new Error('Only pending or blocked candidates can be rejected.');
    }
    await setCandidateStatus({ ...input, status: 'rejected' });
    return { status: 'rejected' };
  }

  if (input.decision === 'approve') {
    if (candidate.status !== 'pending') throw new Error('Only pending candidates can be approved.');

    if (candidate.candidate_type === 'faq') {
      const question = boundedText(candidate.content.question, 500);
      const answer = boundedText(candidate.content.answer, 2_000);
      if (!question || !answer) throw new Error('FAQ candidate failed activation schema.');
      const { error: activationError } = await supabaseAdmin.from('faq_base').insert({
        client_id: input.clientId,
        question,
        answer,
        source_candidate_id: candidate.id,
      });
      if (activationError) throw new Error('Failed to activate FAQ candidate.');
      try {
        await setCandidateStatus({ ...input, status: 'approved' });
      } catch (reviewError) {
        await supabaseAdmin.from('faq_base').delete().eq('source_candidate_id', candidate.id).eq('client_id', input.clientId);
        throw reviewError;
      }
    } else if (candidate.candidate_type === 'tone_rule') {
      const rule = boundedText(candidate.content.rule, 500);
      if (!rule) throw new Error('Tone candidate failed activation schema.');
      const { data: client, error: clientError } = await supabaseAdmin
        .from('clients')
        .select('feedback_rules')
        .eq('id', input.clientId)
        .maybeSingle();
      if (clientError || !client) throw new Error('Client not found for memory activation.');
      const previous = Array.isArray(client.feedback_rules) ? client.feedback_rules.filter((item: unknown) => typeof item === 'string') : [];
      const next = previous.includes(rule) ? previous : [...previous, rule].slice(-50);
      const { error: activationError } = await supabaseAdmin.from('clients').update({ feedback_rules: next }).eq('id', input.clientId);
      if (activationError) throw new Error('Failed to activate tone candidate.');
      try {
        await setCandidateStatus({ ...input, status: 'approved' });
      } catch (reviewError) {
        await supabaseAdmin.from('clients').update({ feedback_rules: previous }).eq('id', input.clientId);
        throw reviewError;
      }
    } else {
      const proposed = pickEditableBrandIdentity(candidate.content.proposed);
      if (Object.keys(proposed).length === 0 || JSON.stringify(proposed).length > 5_000) {
        throw new Error('Brand identity candidate failed activation schema.');
      }
      const { data: client, error: clientError } = await supabaseAdmin
        .from('clients')
        .select('brand_identity')
        .eq('id', input.clientId)
        .maybeSingle();
      if (clientError || !client) throw new Error('Client not found for brand identity activation.');
      const previousCurrent = client.brand_identity || {};
      const merged = mergeEditableBrandIdentity(previousCurrent, proposed);
      const { error: activationError } = await supabaseAdmin
        .from('clients')
        .update({ brand_identity: merged })
        .eq('id', input.clientId);
      if (activationError) throw new Error('Failed to activate brand identity candidate.');
      try {
        await setCandidateStatus({ ...input, status: 'approved' });
      } catch (reviewError) {
        await supabaseAdmin.from('clients').update({ brand_identity: previousCurrent }).eq('id', input.clientId);
        throw reviewError;
      }
    }
    return { status: 'approved' };
  }

  if (candidate.status !== 'approved') throw new Error('Only approved candidates can be rolled back.');
  if (candidate.candidate_type === 'faq') {
    const { error: rollbackError } = await supabaseAdmin
      .from('faq_base')
      .delete()
      .eq('source_candidate_id', candidate.id)
      .eq('client_id', input.clientId);
    if (rollbackError) throw new Error('Failed to roll back FAQ candidate.');
  } else if (candidate.candidate_type === 'tone_rule') {
    const rule = boundedText(candidate.content.rule, 500);
    if (!rule) throw new Error('Tone candidate failed rollback schema.');
    const { data: client, error: clientError } = await supabaseAdmin
      .from('clients')
      .select('feedback_rules')
      .eq('id', input.clientId)
      .maybeSingle();
    if (clientError || !client) throw new Error('Client not found for memory rollback.');
    const current = Array.isArray(client.feedback_rules) ? client.feedback_rules.filter((item: unknown) => typeof item === 'string') : [];
    const { error: rollbackError } = await supabaseAdmin
      .from('clients')
      .update({ feedback_rules: current.filter((item: string) => item !== rule) })
      .eq('id', input.clientId);
    if (rollbackError) throw new Error('Failed to roll back tone candidate.');
  } else {
    const { data: client, error: clientError } = await supabaseAdmin
      .from('clients')
      .select('brand_identity')
      .eq('id', input.clientId)
      .maybeSingle();
    if (clientError || !client) throw new Error('Client not found for brand identity rollback.');
    const restored = restoreEditableBrandIdentity(
      client.brand_identity,
      candidate.content.proposed,
      candidate.content.previous,
    );
    const { error: rollbackError } = await supabaseAdmin
      .from('clients')
      .update({ brand_identity: restored })
      .eq('id', input.clientId);
    if (rollbackError) throw new Error('Failed to roll back brand identity candidate.');
  }
  await setCandidateStatus({ ...input, status: 'rolled_back' });
  return { status: 'rolled_back' };
}
