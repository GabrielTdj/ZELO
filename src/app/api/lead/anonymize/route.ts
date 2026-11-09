import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { authorizeTenant, validateApiSession } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';

type ScopeResult = { status: 'completed' | 'not_found' | 'failed'; matched: number; error?: string };

export async function POST(request: NextRequest) {
  const auth = await validateApiSession(request);
  if (!auth.authorized || !auth.profile || !auth.userId) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
  const tenant = authorizeTenant(auth.profile, typeof body.clientId === 'string' ? body.clientId : undefined);
  if (!tenant.authorized) return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
  const targetPhone = normalizePhoneNumber(typeof body.leadPhone === 'string' ? body.leadPhone : '');
  if (targetPhone.length < 8 || targetPhone.length > 15) {
    return NextResponse.json({ error: 'Telefone do lead inválido.' }, { status: 400 });
  }

  const requestKey = crypto.createHash('sha256').update(`${tenant.clientId}|anonymize_lead|${targetPhone}`).digest('hex');
  const findRequest = () => supabaseAdmin
    .from('privacy_requests')
    .select('id, status, results')
    .eq('client_id', tenant.clientId)
    .eq('request_key', requestKey)
    .maybeSingle();
  const { data: existing, error: existingError } = await findRequest();
  if (existingError) return NextResponse.json({ error: 'Falha ao consultar solicitação de privacidade.' }, { status: 500 });
  if (existing?.status === 'completed') {
    return NextResponse.json({ success: true, idempotent_replay: true, requestId: existing.id, results: existing.results }, { status: 200 });
  }

  let requestId = existing?.id as string | undefined;
  if (!requestId) {
    const { data: created, error: createError } = await supabaseAdmin
      .from('privacy_requests')
      .insert({
        client_id: tenant.clientId,
        request_key: requestKey,
        request_type: 'anonymize_lead',
        status: 'processing',
        results: {},
        requested_by: auth.userId,
        updated_at: new Date().toISOString(),
      })
      .select('id')
      .maybeSingle();
    if (createError || !created) {
      const { data: raced } = await findRequest();
      if (!raced) return NextResponse.json({ error: 'Falha ao iniciar solicitação de privacidade.' }, { status: 500 });
      requestId = raced.id;
    } else {
      requestId = created.id;
    }
  }

  const results: Record<string, ScopeResult> = {};

  const { data: sessions, error: sessionsError } = await supabaseAdmin
    .from('chat_sessions')
    .select('id')
    .eq('client_id', tenant.clientId)
    .eq('lead_phone', targetPhone);
  if (sessionsError) {
    results.chat_sessions = { status: 'failed', matched: 0, error: 'lookup_failed' };
  } else if (!sessions?.length) {
    results.chat_sessions = { status: 'not_found', matched: 0 };
  } else {
    let failed = 0;
    for (const session of sessions) {
      const { error } = await supabaseAdmin.from('chat_sessions').update({
        lead_phone: `ANON_${String(session.id).slice(0, 8)}`,
        history: [],
        state: { status: 'anonymized', leadName: 'Usuário Anonimizado' },
        opted_out: true,
        updated_at: new Date().toISOString(),
      }).eq('id', session.id).eq('client_id', tenant.clientId);
      if (error) failed++;
    }
    results.chat_sessions = failed
      ? { status: 'failed', matched: sessions.length, error: `${failed}_updates_failed` }
      : { status: 'completed', matched: sessions.length };
  }

  const { data: events, error: eventsError } = await supabaseAdmin
    .from('calendar_events')
    .select('id')
    .eq('client_id', tenant.clientId)
    .eq('lead_phone', targetPhone);
  if (eventsError) {
    results.calendar_events = { status: 'failed', matched: 0, error: 'lookup_failed' };
  } else if (!events?.length) {
    results.calendar_events = { status: 'not_found', matched: 0 };
  } else {
    let failed = 0;
    for (const event of events) {
      const { error } = await supabaseAdmin.from('calendar_events').update({
        lead_name: 'Usuário Anonimizado',
        lead_phone: `ANON_${String(event.id).slice(0, 8)}`,
      }).eq('id', event.id).eq('client_id', tenant.clientId);
      if (error) failed++;
    }
    results.calendar_events = failed
      ? { status: 'failed', matched: events.length, error: `${failed}_updates_failed` }
      : { status: 'completed', matched: events.length };
  }

  const { data: dlqRecords, error: dlqLookupError } = await supabaseAdmin
    .from('failed_webhooks_dlq')
    .select('id, payload')
    .eq('client_id', tenant.clientId);
  if (dlqLookupError) {
    results.failed_webhooks_dlq = { status: 'failed', matched: 0, error: 'lookup_failed' };
  } else {
    const matches = (dlqRecords || []).filter((record: { id: string; payload?: unknown }) => JSON.stringify(record.payload || {}).includes(targetPhone));
    let failed = 0;
    for (const record of matches) {
      const { error } = await supabaseAdmin.from('failed_webhooks_dlq').delete().eq('id', record.id).eq('client_id', tenant.clientId);
      if (error) failed++;
    }
    results.failed_webhooks_dlq = matches.length === 0
      ? { status: 'not_found', matched: 0 }
      : failed
        ? { status: 'failed', matched: matches.length, error: `${failed}_deletes_failed` }
        : { status: 'completed', matched: matches.length };
  }

  const partial = Object.values(results).some((result) => result.status === 'failed');
  const finalStatus = partial ? 'partial' : 'completed';
  const { error: finalError } = await supabaseAdmin
    .from('privacy_requests')
    .update({ status: finalStatus, results, updated_at: new Date().toISOString() })
    .eq('id', requestId)
    .eq('client_id', tenant.clientId);
  if (finalError) return NextResponse.json({ error: 'Solicitação executada, mas o ledger não pôde ser finalizado.', results }, { status: 500 });

  return NextResponse.json({
    success: !partial,
    partial,
    idempotent_replay: false,
    requestId,
    results,
    retention_note: 'Registros financeiros/fiscais sujeitos a retenção legal não são apagados por este endpoint.',
  }, { status: partial ? 207 : 200 });
}
