import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { validateCronSecret } from '@/lib/security';
import { processDlqItem, DlqRecord } from '@/lib/dlq';

export async function GET(request: NextRequest) {
  return handleDlqRetry(request);
}

export async function POST(request: NextRequest) {
  return handleDlqRetry(request);
}

async function handleDlqRetry(request: NextRequest) {
  // 1. Cron Secret Authorization Validation (Rule 3 & Invariants)
  if (!validateCronSecret(request)) {
    return NextResponse.json(
      { error: 'Não autorizado. Cabeçalho Authorization com CRON_SECRET é obrigatório.' },
      { status: 401 }
    );
  }

  try {
    // 2. Fetch up to 20 pending items with attempts < 5
    const { data: pendingItems, error: fetchErr } = await supabaseAdmin
      .from('failed_webhooks_dlq')
      .select('*')
      .eq('status', 'pending')
      .lt('attempts', 5)
      .order('created_at', { ascending: true })
      .limit(20);

    if (fetchErr) {
      console.error('[DLQ Cron Retry] Database error fetching pending items:', fetchErr);
      return NextResponse.json({ error: 'Erro ao consultar fila DLQ.' }, { status: 500 });
    }

    if (!pendingItems || pendingItems.length === 0) {
      return NextResponse.json({
        message: 'Nenhum webhook pendente encontrado para reprocessamento na DLQ.',
        processed: 0,
      }, { status: 200 });
    }

    let retriedCount = 0;
    let failedCount = 0;
    let abandonedCount = 0;

    // 3. Process each DLQ record sequentially
    for (const rawItem of pendingItems) {
      const item: DlqRecord = rawItem as DlqRecord;
      console.log(`[DLQ Cron Retry] Retrying item ${item.id} (Channel: ${item.channel}, Attempt: ${item.attempts + 1})...`);

      const result = await processDlqItem(item);
      const nextAttempts = item.attempts + 1;
      const isNowAbandoned = !result.success && nextAttempts >= 5;

      if (result.success) {
        retriedCount++;
        await supabaseAdmin
          .from('failed_webhooks_dlq')
          .update({
            status: 'retried',
            attempts: nextAttempts,
            last_error: null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.id);

        console.log(`[DLQ Cron Retry] Item ${item.id} successfully retried.`);
      } else {
        if (isNowAbandoned) {
          abandonedCount++;
        } else {
          failedCount++;
        }

        await supabaseAdmin
          .from('failed_webhooks_dlq')
          .update({
            status: isNowAbandoned ? 'abandoned' : 'pending',
            attempts: nextAttempts,
            last_error: result.error || 'Retry processing failed.',
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.id);

        console.warn(`[DLQ Cron Retry] Item ${item.id} retry failed (Attempt ${nextAttempts}/5). Status set to ${isNowAbandoned ? 'abandoned' : 'pending'}. Error: ${result.error}`);
      }
    }

    return NextResponse.json({
      success: true,
      summary: {
        total: pendingItems.length,
        retried: retriedCount,
        failed: failedCount,
        abandoned: abandonedCount,
      },
    }, { status: 200 });

  } catch (error: any) {
    console.error('[DLQ Cron Retry] Unexpected error running DLQ retry cron:', error);
    return NextResponse.json({ error: 'Erro interno ao processar retentativas DLQ.' }, { status: 500 });
  }
}
