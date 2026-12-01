import { NextRequest, NextResponse } from 'next/server';
import { authorizeTenant, redactObject, validateApiSession } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

const ALLOWED_MANUAL_DECISIONS = new Set(['abandoned', 'failed_permanent']);

export async function GET(request: NextRequest) {
  const auth = await validateApiSession(request);
  if (!auth.authorized || !auth.profile) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }
  if (auth.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Permissão insuficiente.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const requestedClientId = searchParams.get('clientId') || undefined;
  const tenant = authorizeTenant(auth.profile, requestedClientId);
  if (!tenant.authorized) {
    return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  }

  const { data, error } = await supabaseAdmin
    .from('failed_webhooks_dlq')
    .select('id, client_id, channel, attempts, last_error, diagnostic_tag, error_signature, severity, status, created_at, updated_at')
    .eq('client_id', tenant.clientId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: 'Falha ao consultar fila DLQ.' }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    items: redactObject(data || []),
  });
}

export async function POST(request: NextRequest) {
  const auth = await validateApiSession(request);
  if (!auth.authorized || !auth.profile || !auth.userId) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }
  if (auth.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Permissão insuficiente.' }, { status: 403 });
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

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  const decision = typeof body.decision === 'string' ? body.decision.trim() : '';
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 240) : '';

  if (!id || !ALLOWED_MANUAL_DECISIONS.has(decision)) {
    return NextResponse.json(
      { error: 'id e decision ("abandoned" ou "failed_permanent") são obrigatórios. Reexecução automática não é permitida.' },
      { status: 400 },
    );
  }

  const { data: existing, error: fetchErr } = await supabaseAdmin
    .from('failed_webhooks_dlq')
    .select('id, client_id, status, last_error')
    .eq('id', id)
    .eq('client_id', tenant.clientId)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: 'Item DLQ não encontrado para este tenant.' }, { status: 404 });
  }

  const reconciliationTag = `[manual:${auth.userId.slice(0, 8)}:${new Date().toISOString()}]${note ? ` ${note}` : ''}`;
  const updatedError = existing.last_error
    ? `${String(existing.last_error).slice(0, 400)} | ${reconciliationTag}`
    : reconciliationTag;

  const { data: updated, error: updateErr } = await supabaseAdmin
    .from('failed_webhooks_dlq')
    .update({
      status: decision,
      last_error: updatedError,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('client_id', tenant.clientId)
    .select('id, client_id, channel, status, last_error, updated_at')
    .single();

  if (updateErr || !updated) {
    return NextResponse.json({ error: 'Falha ao reconciliar item DLQ.' }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    item: redactObject(updated),
    replayed: false,
  });
}
