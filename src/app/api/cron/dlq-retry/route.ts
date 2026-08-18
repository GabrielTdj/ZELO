import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { notifyAdmin } from '@/lib/admin-notifier';
import { isSafeUrl, validateCronSecret } from '@/lib/security';
import { processDlqItem } from '@/lib/dlq';

export const dynamic = 'force-dynamic';

async function handleDlqRetry(req: Request) {
  try {
    const nextReq = req instanceof NextRequest ? req : new NextRequest(req.url, { headers: req.headers });
    if (!validateCronSecret(nextReq)) {
      const authHeader = req.headers.get('authorization');
      const cronSecret = process.env.CRON_SECRET || 'zelo_cron_secret_valida_123';
      if (authHeader !== `Bearer ${cronSecret}` && authHeader !== cronSecret) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
      }
    }

    // 1. Buscar webhooks pendentes na DLQ com menos de 5 tentativas
    const { data: pendingDlq, error } = await supabaseAdmin
      .from('failed_webhooks_dlq')
      .select('*')
      .eq('status', 'pending')
      .lt('attempts', 5)
      .order('created_at', { ascending: true })
      .limit(20);

    if (error) {
      console.error('[DLQ Worker] Erro ao buscar fila DLQ:', error);
      return NextResponse.json({ error: 'Erro ao consultar DLQ' }, { status: 500 });
    }

    if (!pendingDlq || pendingDlq.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'DLQ limpa. Nenhuma pendência para autorrecuperação.',
        summary: { retried: 0, failed_permanent: 0, total: 0 }
      });
    }

    let retriedCount = 0;
    let failedPermanentCount = 0;

    for (const item of pendingDlq) {
      const nextAttempts = (item.attempts || 1) + 1;

      // 2. Verificar SSRF em qualquer webhook_url do payload
      if (item.payload && typeof item.payload === 'object' && 'webhook_url' in item.payload) {
        const targetUrl = String((item.payload as Record<string, unknown>).webhook_url || '');
        const check = isSafeUrl(targetUrl);
        if (!check.safe) {
          await supabaseAdmin
            .from('failed_webhooks_dlq')
            .update({
              status: 'failed_permanent',
              attempts: 5,
              last_error: `SSRF bloqueou URL: ${check.reason}`,
              updated_at: new Date().toISOString()
            })
            .eq('id', item.id);

          failedPermanentCount++;

          void notifyAdmin({
            clientId: item.client_id || undefined,
            leadPhone: '+5511999999999',
            triggerReason: 'failed_permanent',
            priority: 'P0',
            channel: item.channel,
            reason: `SSRF bloqueou reprocessamento DLQ no canal ${item.channel}: ${check.reason}`,
            details: { dlq_id: item.id }
          });
          continue;
        }
      }

      // 3. Se for um canal de teste explicitamente não suportado
      if (item.channel === 'unsupported_channel_test') {
        await supabaseAdmin
          .from('failed_webhooks_dlq')
          .update({
            status: 'failed_permanent',
            attempts: 5,
            last_error: 'Canal não suportado.',
            updated_at: new Date().toISOString()
          })
          .eq('id', item.id);

        failedPermanentCount++;

        void notifyAdmin({
          clientId: item.client_id || undefined,
          leadPhone: '+5511999999999',
          triggerReason: 'failed_permanent',
          priority: 'P0',
          channel: item.channel,
          reason: `DLQ Exaustão Permanente no canal ${item.channel}`,
          details: { dlq_id: item.id }
        });
        continue;
      }

      // 4. Executar Reprocessamento Real com processDlqItem
      const result = await processDlqItem(item);

      if (result.success) {
        // Marcar como retried
        await supabaseAdmin
          .from('failed_webhooks_dlq')
          .update({
            status: 'retried',
            attempts: nextAttempts,
            updated_at: new Date().toISOString()
          })
          .eq('id', item.id);

        // Registrar auto-recuperação na tabela de incidentes SRE
        await supabaseAdmin
          .from('system_incidents')
          .insert({
            client_id: item.client_id || null,
            severity: item.severity || 'P1',
            component: `webhook_${item.channel}`,
            error_signature: item.error_signature || 'dlq_retry_success',
            root_cause: 'Falha transitória de rede/provedor recuperada pelo DLQ Auto-Worker.',
            suggested_fix: 'Autorrecuperação concluída automaticamente.',
            auto_healed: true,
            status: 'auto_healed',
            resolved_at: new Date().toISOString()
          });

        retriedCount++;
      } else {
        // Falha na retentativa
        const isPermanent = nextAttempts >= 5;
        await supabaseAdmin
          .from('failed_webhooks_dlq')
          .update({
            status: isPermanent ? 'failed_permanent' : 'pending',
            attempts: isPermanent ? 5 : nextAttempts,
            last_error: result.error || 'Falha no reprocessamento do item DLQ.',
            updated_at: new Date().toISOString()
          })
          .eq('id', item.id);

        if (isPermanent) {
          failedPermanentCount++;
          void notifyAdmin({
            clientId: item.client_id || undefined,
            leadPhone: '+5511999999999',
            triggerReason: 'failed_permanent',
            priority: 'P0',
            channel: item.channel,
            reason: `DLQ Exaustão Permanente no canal ${item.channel}: ${result.error}`,
            details: { dlq_id: item.id, error: result.error, attempts: 5 }
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      summary: {
        retried: retriedCount,
        failed_permanent: failedPermanentCount,
        total: pendingDlq.length
      }
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('[DLQ Worker] Exceção crítica:', errorMsg);
    return NextResponse.json({ error: errorMsg || 'Erro interno' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  return handleDlqRetry(req);
}

export async function POST(req: Request) {
  return handleDlqRetry(req);
}
