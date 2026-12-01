import { NextRequest, NextResponse } from 'next/server';
import { authorizeTenant, validateApiSession } from '@/lib/security';
import { MemoryReviewDecision, reviewMemoryCandidate } from '@/lib/memory-review';
import { supabaseAdmin } from '@/lib/supabase-admin';

const decisions = new Set<MemoryReviewDecision>(['approve', 'reject', 'rollback']);

export async function GET(request: NextRequest) {
  const auth = await validateApiSession(request);
  if (!auth.authorized || !auth.profile) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const requestedClientId = searchParams.get('clientId') || undefined;
  const tenant = authorizeTenant(auth.profile, requestedClientId);
  if (!tenant.authorized) {
    return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  }

  const { data, error } = await supabaseAdmin
    .from('memory_review_queue')
    .select('id, client_id, candidate_type, source, content, status, provenance, reviewed_by, reviewed_at, created_at')
    .eq('client_id', tenant.clientId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: 'Falha ao consultar fila de revisão de memória.' }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    candidates: data || [],
  });
}

export async function POST(request: NextRequest) {
  const auth = await validateApiSession(request);
  if (!auth.authorized || !auth.profile || !auth.userId) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }
  const tenant = authorizeTenant(auth.profile);
  if (!tenant.authorized) return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  if (auth.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Permissão insuficiente.' }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
  const candidateId = typeof body.candidateId === 'string' ? body.candidateId.trim() : '';
  const decision = body.decision as MemoryReviewDecision;
  if (!candidateId || !decisions.has(decision)) {
    return NextResponse.json({ error: 'candidateId e decision válidos são obrigatórios.' }, { status: 400 });
  }

  try {
    const result = await reviewMemoryCandidate({
      candidateId,
      clientId: tenant.clientId,
      reviewerId: auth.userId,
      decision,
    });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Memory review failed.';
    if (message === 'Memory candidate not found.') {
      return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
    }
    if (/Only |failed activation schema|failed rollback schema/.test(message)) {
      return NextResponse.json({ error: message }, { status: 409 });
    }
    console.error('[Memory Review] Failed:', message);
    return NextResponse.json({ error: 'Falha ao revisar candidato.' }, { status: 500 });
  }
}
