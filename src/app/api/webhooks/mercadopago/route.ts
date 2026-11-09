import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { processPaymentApproved, processPaymentFailed } from '@/lib/fiscal-subscription-agent';
import { saveWebhookToDlq } from '@/lib/dlq';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import {
  buildPaymentEventKey,
  claimMercadoPagoEvent,
  fetchMercadoPagoPayment,
  parseCheckoutIntentReference,
  validateMercadoPagoSignature,
} from '@/lib/mercadopago';

interface NotificationEnvelope {
  type?: unknown;
  data?: { id?: unknown };
}

interface CheckoutIntent {
  id: string;
  client_id: string;
  plan_tier: string;
  expected_amount: number | string;
  currency: string;
  status: string;
}

interface PaymentEventRecord {
  id: string;
  status: string;
}

async function findPaymentEvent(eventKey: string): Promise<PaymentEventRecord | null> {
  const { data } = await supabaseAdmin
    .from('payment_webhook_events')
    .select('id, status')
    .eq('provider', 'mercadopago')
    .eq('event_key', eventKey)
    .maybeSingle();
  return data as PaymentEventRecord | null;
}

export const POST = withApiErrorHandler(async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const dataId = url.searchParams.get('data.id');
  const requestId = req.headers.get('x-request-id');
  const signature = validateMercadoPagoSignature({
    xSignature: req.headers.get('x-signature'),
    xRequestId: requestId,
    dataId,
    secret: process.env.MERCADOPAGO_WEBHOOK_SECRET,
  });

  if (!signature.valid) {
    const status = signature.reason === 'missing_configuration' ? 503 : 401;
    return NextResponse.json({ error: 'Mercado Pago webhook authentication failed.' }, { status });
  }

  let clientId: string | null = null;
  let eventRecordId: string | null = null;
  try {
    const body = (await req.json()) as NotificationEnvelope;
    if (body.type !== 'payment') {
      return NextResponse.json({ received: true, status: 'ignored', reason: 'unsupported_topic' }, { status: 200 });
    }
    if (body.data?.id !== undefined && String(body.data.id) !== dataId) {
      return NextResponse.json({ error: 'Notification resource mismatch.' }, { status: 400 });
    }

    const payment = await fetchMercadoPagoPayment(dataId!, process.env.MERCADOPAGO_ACCESS_TOKEN);
    const intentId = parseCheckoutIntentReference(payment.externalReference);
    if (!intentId) {
      return NextResponse.json({ received: true, status: 'manual_review', reason: 'unmapped_reference' }, { status: 202 });
    }

    const { data: intentData, error: intentError } = await supabaseAdmin
      .from('payment_checkout_intents')
      .select('id, client_id, plan_tier, expected_amount, currency, status')
      .eq('id', intentId)
      .maybeSingle();
    const intent = intentData as CheckoutIntent | null;
    if (intentError || !intent) {
      return NextResponse.json({ received: true, status: 'manual_review', reason: 'intent_not_found' }, { status: 202 });
    }
    clientId = intent.client_id;

    const expectedAmount = Number(intent.expected_amount);
    if (
      !Number.isFinite(expectedAmount)
      || Math.round(expectedAmount * 100) !== Math.round(payment.transactionAmount * 100)
      || intent.currency !== payment.currencyId
      || !['basic', 'intermediate', 'premium', 'growth_media_ads'].includes(intent.plan_tier)
    ) {
      return NextResponse.json({ received: true, status: 'manual_review', reason: 'intent_payment_mismatch' }, { status: 202 });
    }

    const eventKey = buildPaymentEventKey(payment);
    const claim = await claimMercadoPagoEvent({
      find: () => findPaymentEvent(eventKey),
      create: async () => {
        const { data: insertedEvent, error: insertError } = await supabaseAdmin
          .from('payment_webhook_events')
          .insert({
            provider: 'mercadopago',
            event_key: eventKey,
            resource_id: payment.id,
            client_id: clientId,
            request_id: requestId!,
            status: 'processing',
            updated_at: new Date().toISOString(),
          })
          .select('id, status')
          .maybeSingle();
        if (insertError || !insertedEvent) throw new Error('Failed to claim Mercado Pago event.');
        return insertedEvent as PaymentEventRecord;
      },
    });
    if (!claim.claimed) {
      return NextResponse.json({
        received: true,
        status: claim.disposition,
      }, { status: claim.disposition === 'duplicate' ? 200 : 202 });
    }
    eventRecordId = claim.record.id;

    let result: unknown = { observedStatus: payment.status };
    if (payment.status === 'approved') {
      result = await processPaymentApproved({
        paymentId: payment.id,
        clientId,
        phone: payment.payer.phone,
        email: payment.payer.email,
        name: payment.payer.name,
        taxId: payment.payer.taxId,
        amount: payment.transactionAmount,
        currency: payment.currencyId,
        tier: intent.plan_tier,
        status: 'approved',
      });
      await supabaseAdmin
        .from('payment_checkout_intents')
        .update({ status: 'processed', updated_at: new Date().toISOString() })
        .eq('id', intent.id)
        .eq('client_id', clientId);
    } else if (payment.status === 'rejected' || payment.status === 'cancelled') {
      result = await processPaymentFailed({
        paymentId: payment.id,
        clientId,
        phone: payment.payer.phone,
        amount: payment.transactionAmount,
        currency: payment.currencyId,
        status: 'failed',
        reason: payment.statusDetail || payment.status,
      });
      await supabaseAdmin
        .from('payment_checkout_intents')
        .update({ status: 'failed', updated_at: new Date().toISOString() })
        .eq('id', intent.id)
        .eq('client_id', clientId);
    } else if (payment.status === 'refunded' || payment.status === 'charged_back') {
      await supabaseAdmin
        .from('payment_webhook_events')
        .update({ status: 'manual_review', updated_at: new Date().toISOString() })
        .eq('id', eventRecordId)
        .eq('client_id', clientId);
      return NextResponse.json({ received: true, status: 'manual_review', reason: payment.status }, { status: 202 });
    }

    const { error: completeError } = await supabaseAdmin
      .from('payment_webhook_events')
      .update({ status: 'completed', updated_at: new Date().toISOString() })
      .eq('id', eventRecordId)
      .eq('client_id', clientId);
    if (completeError) throw new Error('Failed to complete Mercado Pago idempotency record.');

    return NextResponse.json({ success: true, status: 'processed', paymentStatus: payment.status, result });
  } catch (error) {
    if (eventRecordId && clientId) {
      await supabaseAdmin
        .from('payment_webhook_events')
        .update({
          status: 'failed',
          last_error: error instanceof Error ? error.message.slice(0, 500) : 'Unknown processing error',
          updated_at: new Date().toISOString(),
        })
        .eq('id', eventRecordId)
        .eq('client_id', clientId);
    }
    await saveWebhookToDlq({
      clientId,
      channel: 'mercadopago',
      payload: { paymentId: dataId, requestId, recoveryPolicy: 'manual_review_only' },
      error,
    });
    return NextResponse.json({ error: 'Mercado Pago reconciliation failed.' }, { status: 502 });
  }
}, { channel: 'mercadopago', routeName: '/api/webhooks/mercadopago' });
