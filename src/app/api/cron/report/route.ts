import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { validateCronSecret } from '@/lib/security';

export async function GET(request: NextRequest) {
  try {
    if (!validateCronSecret(request)) {
      return NextResponse.json({ error: 'Não autorizado. Cabeçalho Authorization inválido.' }, { status: 401 });
    }

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: clients, error: clientsError } = await supabaseAdmin
      .from('clients')
      .select('id, active_tier')
      .eq('weekly_report_enabled', true);
    if (clientsError) return NextResponse.json({ error: 'Falha ao consultar tenants habilitados.' }, { status: 500 });

    const reports = [];
    for (const client of clients || []) {
      const [appointments, chats, posts, recovered] = await Promise.all([
        supabaseAdmin.from('calendar_events').select('*', { count: 'exact', head: true }).eq('client_id', client.id).gte('created_at', sevenDaysAgo),
        supabaseAdmin.from('chat_sessions').select('*', { count: 'exact', head: true }).eq('client_id', client.id).gte('updated_at', sevenDaysAgo),
        supabaseAdmin.from('instagram_posts').select('*', { count: 'exact', head: true }).eq('client_id', client.id).gte('created_at', sevenDaysAgo),
        supabaseAdmin.from('calendar_events').select('*', { count: 'exact', head: true }).eq('client_id', client.id).eq('is_recovered', true).gte('created_at', sevenDaysAgo),
      ]);
      const queryFailed = [appointments, chats, posts, recovered].some((result) => Boolean(result.error));
      if (queryFailed) {
        reports.push({ clientId: client.id, status: 'failed', error: 'Falha parcial ao coletar métricas.' });
        continue;
      }
      reports.push({
        clientId: client.id,
        status: 'generated',
        evidence: 'observed_database_counts',
        metrics: {
          newAppointments: appointments.count || 0,
          chatsEngaged: chats.count || 0,
          postsCreated: posts.count || 0,
          recoveredAppointments: recovered.count || 0,
        },
        financials: {
          status: 'not_calculated',
          reason: 'Fórmula, parâmetros e catálogo ainda não possuem evidência/aprovação suficientes.',
        },
        delivery: {
          status: 'not_requested',
          reason: 'Este job apenas compila dados; não existe transporte de relatório configurado.',
        },
      });
    }

    return NextResponse.json({
      success: reports.every((report) => report.status === 'generated'),
      period: 'last_7_days',
      reportsCount: reports.length,
      reports,
    }, { status: reports.some((report) => report.status === 'failed') ? 207 : 200 });
  } catch (error) {
    console.error('[Report Cron] Failed to compile reports:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Falha ao compilar relatório.' }, { status: 500 });
  }
}
