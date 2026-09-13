import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { validateCronSecret } from '@/lib/security';

export const dynamic = 'force-dynamic';

type DlqSummaryRow = {
  id: string;
  client_id: string;
  channel: string;
  attempts: number;
};

async function inspectDlq(request: NextRequest) {
  if (!validateCronSecret(request)) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

  const { data, error } = await supabaseAdmin
    .from('failed_webhooks_dlq')
    .select('id, client_id, channel, attempts, status, created_at')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(20);
  if (error) return NextResponse.json({ error: 'Falha ao consultar DLQ.' }, { status: 500 });

  const pending = data || [];
  return NextResponse.json({
    success: true,
    action: 'manual_reconciliation_required',
    reason: 'Pagamentos, mensagens, leads e reservas nunca são reexecutados automaticamente a partir da DLQ.',
    summary: {
      inspected: pending.length,
      retried: 0,
      requires_manual_reconciliation: pending.length,
    },
    items: pending.map((item: DlqSummaryRow) => ({
      id: item.id,
      clientId: item.client_id,
      channel: item.channel,
      attempts: item.attempts,
    })),
  });
}

export async function GET(request: NextRequest) {
  return inspectDlq(request);
}

export async function POST(request: NextRequest) {
  return inspectDlq(request);
}
