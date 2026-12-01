import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { authorizeTenant, isSafeUrl, validateApiSession } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isMockMode } from '@/lib/supabase';
import { evaluateCancellationPolicy } from '@/lib/subscription-cancellation';

export const dynamic = 'force-dynamic';

type StoredCancellation = {
  status?: string;
  mode?: string;
  cancelAtPeriodEnd?: boolean;
  requestedAt?: string;
  accessUntil?: string;
  dataRetentionUntil?: string;
  penaltyAmount?: number;
  refundStatus?: string;
};

async function loadTenantCancellationContext(clientId: string) {
  const { data: client, error: clientErr } = await supabaseAdmin
    .from('clients')
    .select('id, name, active_tier, payment_gateway, brand_identity, created_at')
    .eq('id', clientId)
    .maybeSingle();

  if (clientErr || !client) return null;

  const { data: audits } = await supabaseAdmin
    .from('financial_audits')
    .select('id, event_type, amount, currency, created_at')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
    .limit(50);

  const relevantEvents = new Set(['payment_success', 'cancellation_cdc_art49', 'cancellation_end_of_cycle']);
  const auditList = ((audits || []) as Array<{
    id: string;
    event_type: string;
    amount: number;
    currency: string;
    created_at: string;
  }>).filter((row) => relevantEvents.has(row.event_type));

  const lastPayment = auditList.find((row) => row.event_type === 'payment_success') || null;
  const lastCdcCancel = auditList.find((row) => row.event_type === 'cancellation_cdc_art49') || null;
  const activePaymentForWithdrawal =
    lastPayment && (!lastCdcCancel || new Date(lastPayment.created_at).getTime() > new Date(lastCdcCancel.created_at).getTime())
      ? lastPayment
      : null;

  const policy = evaluateCancellationPolicy({
    activeTier: client.active_tier,
    lastApprovedPaymentAt: activePaymentForWithdrawal?.created_at ?? null,
    lastApprovedAmount: activePaymentForWithdrawal ? Number(activePaymentForWithdrawal.amount) : 0,
  });

  const brandIdentity = (client.brand_identity && typeof client.brand_identity === 'object'
    ? client.brand_identity
    : {}) as Record<string, unknown>;
  const existingCancellation = (brandIdentity.subscription_cancellation && typeof brandIdentity.subscription_cancellation === 'object'
    ? brandIdentity.subscription_cancellation
    : null) as StoredCancellation | null;

  return {
    client,
    brandIdentity,
    lastPayment: activePaymentForWithdrawal,
    policy,
    existingCancellation,
  };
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

  const context = await loadTenantCancellationContext(tenant.clientId);
  if (!context) {
    return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    clientId: context.client.id,
    activeTier: context.client.active_tier,
    policy: context.policy,
    currentCancellation: context.existingCancellation,
    fiscalRetentionNote: 'Registros fiscais e de auditoria financeira são preservados pelo prazo legal (janela mínima de 30 dias para dados operacionais).',
  });
}

export async function POST(request: NextRequest) {
  const auth = await validateApiSession(request);
  if (!auth.authorized || !auth.profile || !auth.userId) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const requestedClientId = typeof body.clientId === 'string' ? body.clientId : undefined;
  const tenant = authorizeTenant(auth.profile, requestedClientId);
  if (!tenant.authorized) {
    return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  }
  if (auth.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Permissão insuficiente. Apenas administradores podem cancelar a assinatura.' }, { status: 403 });
  }

  const context = await loadTenantCancellationContext(tenant.clientId);
  if (!context) {
    return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  }

  const { client, brandIdentity, lastPayment, policy, existingCancellation } = context;

  // Idempotency check: repeated cancellation returns current state without duplicate audit entries
  if (
    (client.active_tier === 'pending' && existingCancellation?.status === 'cancelled_cdc_art49')
    || (existingCancellation?.status === 'scheduled_cancel' && existingCancellation.mode === 'end_of_cycle' && policy.mode === 'end_of_cycle')
  ) {
    return NextResponse.json({
      success: true,
      idempotent_replay: true,
      mode: existingCancellation.mode || policy.mode,
      withinWithdrawalWindow: policy.withinWithdrawalWindow,
      penaltyAmount: 0,
      accessUntil: existingCancellation.accessUntil || policy.accessUntil,
      dataRetentionUntil: existingCancellation.dataRetentionUntil || policy.dataRetentionUntil,
      refundStatus: existingCancellation.refundStatus || (policy.withinWithdrawalWindow ? 'simulated' : 'not_applicable'),
      activeTier: client.active_tier,
      message: 'Solicitação de cancelamento já registrada anteriormente para este ciclo.',
      fiscalRetentionNote: 'Dados operacionais mantidos por 30 dias e registros fiscais preservados.',
    });
  }

  const nowIso = new Date().toISOString();
  let refundStatus: 'simulated' | 'refunded' | 'manual_review' | 'not_applicable' = 'not_applicable';

  if (policy.mode === 'cdc_art49_withdrawal') {
    if (isMockMode) {
      refundStatus = 'simulated';
    } else {
      const { data: latestEvent } = await supabaseAdmin
        .from('payment_webhook_events')
        .select('resource_id, status')
        .eq('client_id', client.id)
        .eq('provider', 'mercadopago')
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const mpToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
      const resourceId = latestEvent?.resource_id ? String(latestEvent.resource_id) : '';
      if (process.env.REAL_PAYMENTS === 'true' && mpToken && !mpToken.startsWith('placeholder-') && /^\d{1,32}$/.test(resourceId)) {
        const refundUrl = `https://api.mercadopago.com/v1/payments/${resourceId}/refunds`;
        if (isSafeUrl(refundUrl).safe) {
          try {
            const refundRes = await fetch(refundUrl, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${mpToken}`,
                'Content-Type': 'application/json',
                'X-Idempotency-Key': crypto.createHash('sha256').update(`${client.id}|cdc_refund|${resourceId}`).digest('hex'),
              },
              body: JSON.stringify({}),
              redirect: 'error',
              signal: AbortSignal.timeout(8_000),
            });
            refundStatus = refundRes.ok ? 'refunded' : 'manual_review';
          } catch {
            refundStatus = 'manual_review';
          }
        } else {
          refundStatus = 'manual_review';
        }
      } else {
        refundStatus = 'manual_review';
      }
    }

    const cancellationRecord: StoredCancellation = {
      status: 'cancelled_cdc_art49',
      mode: policy.mode,
      cancelAtPeriodEnd: false,
      requestedAt: nowIso,
      accessUntil: policy.accessUntil,
      dataRetentionUntil: policy.dataRetentionUntil,
      penaltyAmount: 0,
      refundStatus,
    };

    const { error: updateErr } = await supabaseAdmin
      .from('clients')
      .update({
        active_tier: 'pending',
        has_lp_addon: false,
        has_traffic_addon: false,
        has_whatsapp_bot: false,
        brand_identity: {
          ...brandIdentity,
          subscription_cancellation: cancellationRecord,
        },
      })
      .eq('id', client.id);

    if (updateErr) {
      return NextResponse.json({ error: 'Falha ao registrar cancelamento na assinatura.' }, { status: 500 });
    }

    const { error: auditErr } = await supabaseAdmin
      .from('financial_audits')
      .insert({
        client_id: client.id,
        event_type: 'cancellation_cdc_art49',
        amount: policy.refundAmount,
        currency: lastPayment?.currency || 'BRL',
        tax_status: 'exempt',
        dunning_stage: 0,
      });
    if (auditErr) {
      return NextResponse.json({ error: 'Cancelamento aplicado, mas auditoria fiscal falhou.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      idempotent_replay: false,
      mode: policy.mode,
      withinWithdrawalWindow: true,
      penaltyAmount: 0,
      accessUntil: policy.accessUntil,
      dataRetentionUntil: policy.dataRetentionUntil,
      refundAmount: policy.refundAmount,
      refundStatus,
      activeTier: 'pending',
      message: policy.summary,
      fiscalRetentionNote: 'Dados operacionais mantidos por 30 dias e registros fiscais preservados.',
    });
  }

  // After 7 days: keep current active_tier until cycle end, zero penalty, preserve 30d data + fiscal records
  const cancellationRecord: StoredCancellation = {
    status: 'scheduled_cancel',
    mode: 'end_of_cycle',
    cancelAtPeriodEnd: true,
    requestedAt: nowIso,
    accessUntil: policy.accessUntil,
    dataRetentionUntil: policy.dataRetentionUntil,
    penaltyAmount: 0,
    refundStatus: 'not_applicable',
  };

  const { error: updateErr } = await supabaseAdmin
    .from('clients')
    .update({
      brand_identity: {
        ...brandIdentity,
        subscription_cancellation: cancellationRecord,
      },
    })
    .eq('id', client.id);

  if (updateErr) {
    return NextResponse.json({ error: 'Falha ao agendar encerramento da renovação.' }, { status: 500 });
  }

  const { error: auditErr } = await supabaseAdmin
    .from('financial_audits')
    .insert({
      client_id: client.id,
      event_type: 'cancellation_end_of_cycle',
      amount: 0,
      currency: 'BRL',
      tax_status: 'exempt',
      dunning_stage: 0,
    });
  if (auditErr) {
    return NextResponse.json({ error: 'Renovação cancelada, mas auditoria fiscal falhou.' }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    idempotent_replay: false,
    mode: policy.mode,
    withinWithdrawalWindow: false,
    penaltyAmount: 0,
    accessUntil: policy.accessUntil,
    dataRetentionUntil: policy.dataRetentionUntil,
    refundAmount: 0,
    refundStatus: 'not_applicable',
    activeTier: client.active_tier,
    message: policy.summary,
    fiscalRetentionNote: 'Dados operacionais mantidos por 30 dias e registros fiscais preservados.',
  });
}
