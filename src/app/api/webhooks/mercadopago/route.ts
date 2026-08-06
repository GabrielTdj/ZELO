import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { validateWebhookSecret } from '@/lib/security';

export async function POST(req: NextRequest) {
  try {
    const secretToValidate = process.env.MERCADOPAGO_WEBHOOK_SECRET;

    if (!validateWebhookSecret(req, secretToValidate)) {
      console.warn('[Mercado Pago Webhook] Signature mismatch or missing MERCADOPAGO_WEBHOOK_SECRET header.');
      return NextResponse.json({ error: 'Unauthorized webhook call' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { searchParams } = new URL(req.url);

    // Mercado Pago IPN sends type/action in payload or query params
    const type = body.type || body.action || searchParams.get('type') || searchParams.get('topic');
    const paymentId = body.data?.id || body.id || searchParams.get('id') || searchParams.get('data.id');

    console.log(`[Mercado Pago Webhook] Received type=${type}, paymentId=${paymentId}`);

    if (paymentId) {
      const cleanPaymentId = String(paymentId);

      // 1. Fetch matching transaction in database
      const { data: tx, error: findErr } = await supabaseAdmin
        .from('pix_transactions')
        .select('*')
        .eq('payment_id', cleanPaymentId)
        .maybeSingle();

      if (findErr) {
        console.error('[Mercado Pago Webhook] Error fetching transaction:', findErr);
      }

      if (tx) {
        // 2. Mark transaction as paid
        await supabaseAdmin
          .from('pix_transactions')
          .update({
            status: 'paid',
            updated_at: new Date().toISOString(),
          })
          .eq('id', tx.id);

        // 3. Send WhatsApp confirmation message to lead
        if (tx.lead_phone) {
          await sendWhatsAppText(
            tx.lead_phone,
            '🎉 Pagamento PIX confirmado! Seu pedido já está aprovado.'
          );
        }

        return NextResponse.json({ success: true, message: 'Pagamento confirmado e notificação enviada.' });
      }
    }

    return NextResponse.json({ success: true, message: 'Evento recebido.' });
  } catch (error) {
    console.error('[Mercado Pago Webhook] Internal Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Webhook Error' },
      { status: 500 }
    );
  }
}
