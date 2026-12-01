import { NextRequest, NextResponse } from 'next/server';
import { authorizeTenant, validateApiSession } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

const REQUIRED_EVIDENCE_FIELDS = ['source', 'period', 'sample', 'method', 'authorization'] as const;

type ClaimEvidenceInput = Partial<Record<(typeof REQUIRED_EVIDENCE_FIELDS)[number], unknown>>;

function validateClaimEvidence(raw: unknown): { valid: true; evidence: Record<string, string> } | { valid: false; missing: string[] } {
  const input = (raw && typeof raw === 'object' ? raw : {}) as ClaimEvidenceInput;
  const evidence: Record<string, string> = {};
  const missing: string[] = [];

  for (const field of REQUIRED_EVIDENCE_FIELDS) {
    const val = typeof input[field] === 'string' ? input[field].trim() : '';
    if (!val || val.length > 1000) {
      missing.push(field);
    } else {
      evidence[field] = val;
    }
  }

  if (missing.length > 0) {
    return { valid: false, missing };
  }
  return { valid: true, evidence };
}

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

  const { data: lp, error } = await supabaseAdmin
    .from('landing_pages')
    .select('id, client_id, headline, subheadline, sections, cta_destination, is_published, claim_review_status, claim_evidence, claim_reviewed_by, claim_reviewed_at, updated_at')
    .eq('client_id', tenant.clientId)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: 'Falha ao consultar landing page.' }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    landingPage: lp || null,
  });
}

export async function POST(request: NextRequest) {
  const auth = await validateApiSession(request);
  if (!auth.authorized || !auth.profile || !auth.userId) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }

  const requestedClientId = typeof body.clientId === 'string' ? body.clientId : undefined;
  const tenant = authorizeTenant(auth.profile, requestedClientId);
  if (!tenant.authorized) {
    return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  }

  const action = typeof body.action === 'string' ? body.action : '';
  if (!['submit_evidence', 'approve', 'reject', 'unpublish'].includes(action)) {
    return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
  }

  const { data: client, error: clientErr } = await supabaseAdmin
    .from('clients')
    .select('id, slug, active_tier, has_lp_addon')
    .eq('id', tenant.clientId)
    .maybeSingle();

  if (clientErr || !client) {
    return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  }

  const hasLpUnlocked = client.active_tier === 'premium' || client.has_lp_addon === true;
  if (!hasLpUnlocked) {
    return NextResponse.json(
      { error: 'Módulo de Landing Page não habilitado para este plano.' },
      { status: 403 },
    );
  }

  const { data: lp, error: lpErr } = await supabaseAdmin
    .from('landing_pages')
    .select('*')
    .eq('client_id', tenant.clientId)
    .maybeSingle();

  if (lpErr || !lp) {
    return NextResponse.json({ error: 'Rascunho de Landing Page não encontrado.' }, { status: 404 });
  }

  if (action === 'submit_evidence') {
    const check = validateClaimEvidence(body.claimEvidence);
    if (!check.valid) {
      return NextResponse.json(
        { error: `Campos obrigatórios de evidência ausentes: ${check.missing.join(', ')}.` },
        { status: 400 },
      );
    }

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from('landing_pages')
      .update({
        claim_evidence: check.evidence,
        claim_review_status: 'pending',
        is_published: false,
        claim_reviewed_by: null,
        claim_reviewed_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', lp.id)
      .eq('client_id', tenant.clientId)
      .select()
      .single();

    if (updateErr || !updated) {
      return NextResponse.json({ error: 'Falha ao enviar evidências para revisão.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      landingPage: updated,
      message: 'Evidências registradas; aguardando aprovação administrativa para publicação.',
    });
  }

  // Admin-only review actions (approve, reject, unpublish)
  if (auth.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Permissão insuficiente. Aprovação ou rejeição exige papel admin.' }, { status: 403 });
  }

  if (action === 'approve') {
    const rawEvidence = body.claimEvidence ?? lp.claim_evidence;
    const check = validateClaimEvidence(rawEvidence);
    if (!check.valid) {
      return NextResponse.json(
        { error: `Evidências obrigatórias incompletas para aprovação: ${check.missing.join(', ')}.` },
        { status: 400 },
      );
    }

    const nowIso = new Date().toISOString();
    const { data: updated, error: updateErr } = await supabaseAdmin
      .from('landing_pages')
      .update({
        claim_evidence: check.evidence,
        claim_review_status: 'approved',
        is_published: true,
        claim_reviewed_by: auth.userId,
        claim_reviewed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', lp.id)
      .eq('client_id', tenant.clientId)
      .select()
      .single();

    if (updateErr || !updated) {
      return NextResponse.json({ error: 'Falha ao aprovar e publicar landing page.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      landingPage: updated,
      publicPath: `/lp/${client.slug}`,
    });
  }

  if (action === 'reject') {
    const nowIso = new Date().toISOString();
    const { data: updated, error: updateErr } = await supabaseAdmin
      .from('landing_pages')
      .update({
        claim_review_status: 'rejected',
        is_published: false,
        claim_reviewed_by: auth.userId,
        claim_reviewed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', lp.id)
      .eq('client_id', tenant.clientId)
      .select()
      .single();

    if (updateErr || !updated) {
      return NextResponse.json({ error: 'Falha ao rejeitar landing page.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, landingPage: updated });
  }

  // unpublish
  const { data: updated, error: updateErr } = await supabaseAdmin
    .from('landing_pages')
    .update({
      is_published: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', lp.id)
    .eq('client_id', tenant.clientId)
    .select()
    .single();

  if (updateErr || !updated) {
    return NextResponse.json({ error: 'Falha ao despublicar landing page.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, landingPage: updated });
}
