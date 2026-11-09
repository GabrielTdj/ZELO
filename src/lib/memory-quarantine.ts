import crypto from 'crypto';
import { supabaseAdmin } from './supabase-admin';

export type MemoryCandidateType = 'faq' | 'tone_rule' | 'brand_identity';

function hasPotentialPii(text: string): boolean {
  return /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i.test(text)
    || /(?:\+?\d[\s().-]*){8,}/.test(text)
    || /\b\d{11,14}\b/.test(text);
}

function looksAdversarial(text: string): boolean {
  return /ignore (all|previous)|system prompt|developer message|reveal (the )?(secret|key)|<script|```/i.test(text);
}

export async function queueMemoryCandidate(input: {
  clientId: string;
  type: MemoryCandidateType;
  source: string;
  content: Record<string, unknown>;
}): Promise<{ queued: boolean; status: 'pending' | 'blocked'; candidateHash: string }> {
  const serialized = JSON.stringify(input.content);
  if (!input.clientId || serialized.length < 2 || serialized.length > 5_000) throw new Error('Memory candidate failed bounds.');
  const status = hasPotentialPii(serialized) || looksAdversarial(serialized) ? 'blocked' : 'pending';
  const candidateHash = crypto.createHash('sha256')
    .update(`${input.clientId}|${input.type}|${serialized}`)
    .digest('hex');
  const existingQuery = () => supabaseAdmin
    .from('memory_review_queue')
    .select('status')
    .eq('client_id', input.clientId)
    .eq('candidate_hash', candidateHash)
    .maybeSingle();
  const { data: existing, error: lookupError } = await existingQuery();
  if (lookupError) throw new Error('Failed to inspect memory quarantine.');
  if (existing) {
    return {
      queued: false,
      status: existing.status === 'blocked' ? 'blocked' : 'pending',
      candidateHash,
    };
  }
  const { error } = await supabaseAdmin.from('memory_review_queue').insert({
    client_id: input.clientId,
    candidate_type: input.type,
    source: input.source.slice(0, 100),
    content: input.content,
    candidate_hash: candidateHash,
    status,
    provenance: { generated_at: new Date().toISOString(), automatic_activation: false },
  });
  if (error) {
    // A concurrent request may have won the unique (client_id, candidate_hash)
    // constraint. Re-read instead of turning a safe replay into a route failure.
    const { data: raced } = await existingQuery();
    if (!raced) throw new Error('Failed to queue memory candidate.');
    return {
      queued: false,
      status: raced.status === 'blocked' ? 'blocked' : 'pending',
      candidateHash,
    };
  }
  return { queued: true, status, candidateHash };
}
