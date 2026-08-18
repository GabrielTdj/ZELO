import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { validateWebhookSecret } from '@/lib/security';
import { processPaymentApproved, processPaymentFailed } from '@/lib/fiscal-subscription-agent';
import { saveWebhookToDlq } from '@/lib/dlq';
import { notifyAdmin } from '@/lib/admin-notifier';
import { withApiErrorHandler } from '@/lib/api-error-handler';

export interface MercadoPagoWebhookPayload {
  type?: string;
  action?: string;
  id?: string;
  status?: string;
  status_detail?: string;
  transaction_amount?: number;
  currency_code?: string;
  currency_id?: string;
  external_reference?: string;
  data?: {
    id?: string;
    status?: string;
    transaction_amount?: number;
    currency_id?: string;
    metadata?: {
      tier?: string;
    };
  };
  metadata?: {
    tier?: string;
    phone?: string;
    client_id?: string;
    email?: string;
    name?: string;
    tax_id?: string;
  };
  payer?: {
    email?: string;
    first_name?: string;
    last_name?: string;
    phone?: {
      number?: string;
    };
    identification?: {
      number?: string;
    };
  };
  [key: string]: unknown;
}

export const POST = withApiErrorHandler(async function POST(req: NextRequest) {
  let body: MercadoPagoWebhookPayload = {};
  try {
    const secretToValidate = process.env.MERCADOPAGO_WEBHOOK_SECRET;

    if (!validateWebhookSecret(req, secretToValidate)) {
      console.warn('[Mercado Pago Webhook] Signature mismatch or missing MERCADOPAGO_WEBHOOK_SECRET header.');
      return NextResponse.json({ error: 'Unauthorized webhook call' }, { status: 401 });
    }

    body = (await req.json().catch(() => ({}))) as MercadoPagoWebhookPayload;
    const { searchParams } = new URL(req.url);

    // Mercado Pago IPN sends type/action in payload or query params
    const type = String(body.type || body.action || searchParams.get('type') || searchParams.get('topic') || '');
    const paymentId = String(body.data?.id || body.id || searchParams.get('id') || searchParams.get('data.id') || '');
    const status = String(body.status || body.data?.status || searchParams.get('status') || '');

    console.log(`[Mercado Pago Webhook] Received type=${type}, paymentId=${paymentId}, status=${status}`);

    // Check for subscription / payment.approved or payment.failed events
    const isApproved = type.includes('approved') || status === 'approved' || (type === 'payment.created' && status === 'approved');
    const isFailed = type.includes('failed') || type.includes('rejected') || status === 'rejected' || status === 'cancelled';

    if (isApproved) {
      const amount = Number(body.transaction_amount || body.data?.transaction_amount || 299);
      const currency = String(body.currency_code || body.currency_id || body.data?.currency_id || 'BRL');
      const tier = body.metadata?.tier || body.data?.metadata?.tier || 'intermediate';
      const phone = body.payer?.phone?.number || body.metadata?.phone || body.external_reference;
      const clientId = body.metadata?.client_id || body.external_reference;
      const email = body.payer?.email || body.metadata?.email;
      const name = body.payer?.first_name
        ? `${body.payer.first_name} ${body.payer.last_name || ''}`.trim()
        : body.metadata?.name;
      const taxId = body.payer?.identification?.number || body.metadata?.tax_id;

      const result = await processPaymentApproved({
        paymentId,
        clientId,
        phone,
        email,
        name,
        taxId,
        amount,
        currency,
        tier,
        status: 'approved',
        rawPayload: body,
      });

      return NextResponse.json({
        success: true,
        event: 'payment.approved',
        result,
      });
    }

    if (isFailed) {
      const amount = Number(body.transaction_amount || body.data?.transaction_amount || 299);
      const currency = String(body.currency_code || body.currency_id || body.data?.currency_id || 'BRL');
      const phone = body.payer?.phone?.number || body.metadata?.phone || body.external_reference;
      const clientId = body.metadata?.client_id || body.external_reference;

      const result = await processPaymentFailed({
        paymentId,
        clientId,
        phone,
        amount,
        currency,
        status: 'failed',
        reason: body.status_detail || 'Payment failed or rejected',
        rawPayload: body,
      });

      return NextResponse.json({
        success: true,
        event: 'payment.failed',
        result,
      });
    }

    // Check legacy PIX transactions
    if (paymentId) {
      const { data: tx, error: findErr } = await supabaseAdmin
        .from('pix_transactions')
        .select('*')
        .eq('payment_id', paymentId)
        .maybeSingle();

      if (findErr) {
        console.error('[Mercado Pago Webhook] Error fetching PIX transaction:', findErr);
      }

      if (tx) {
        await supabaseAdmin
          .from('pix_transactions')
          .update({
            status: 'paid',
            updated_at: new Date().toISOString(),
          })
          .eq('id', tx.id);

        if (tx.lead_phone) {
          await sendWhatsAppText(
            tx.lead_phone,
            '🎉 Pagamento PIX confirmado! Seu pedido já está aprovado.'
          );
        }

        return NextResponse.json({ success: true, message: 'Pagamento PIX confirmado e notificação enviada.' });
      }
    }

    return NextResponse.json({ success: true, message: 'Evento recebido.' });
  } catch (error) {
    console.error('[Mercado Pago Webhook] Internal Error:', error);

    await saveWebhookToDlq({
      channel: 'mercadopago',
      payload: body,
      error,
    });

    void notifyAdmin({
      clientName: 'Mercado Pago',
      leadName: 'Transação Mercado Pago',
      leadPhone: '+5511999999999',
      channel: 'mercadopago',
      reason: `Falha no webhook Mercado Pago: ${error instanceof Error ? error.message : String(error)}`,
      triggerReason: 'escalated',
    });

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Webhook Error' },
      { status: 500 }
    );
  }
}, { channel: 'mercadopago', routeName: '/api/webhooks/mercadopago' });

