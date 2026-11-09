import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { PreflightStatusResponse, ServiceHealth } from '@/types/admin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    // 1. Session & Admin Role Verification (Rule 1)
    const { authorized, userId, profile } = await validateApiSession(req);

    if (!authorized || !userId) {
      return NextResponse.json(
        { error: 'Não autenticado. Token de sessão ausente ou inválido.' },
        { status: 401 }
      );
    }

    if (profile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Acesso negado. Esta rota requer privilégios de administrador.' },
        { status: 403 }
      );
    }

    // 2. Service 1: Supabase Database Connectivity & RLS Fast Query
    const dbStart = Date.now();
    let databaseHealth: ServiceHealth;
    try {
      const { error } = await supabaseAdmin
        .from('clients')
        .select('id', { count: 'exact', head: true });

      const latencyMs = Date.now() - dbStart;
      if (error) {
        databaseHealth = {
          status: 'error',
          latencyMs,
          message: `Erro na consulta Supabase RLS: ${error.message}`,
        };
      } else {
        databaseHealth = {
          status: 'ok',
          latencyMs,
          message: 'Consulta administrativa ao Supabase respondeu; service role não prova RLS de usuário.',
        };
      }
    } catch {
      databaseHealth = {
        status: 'error',
        latencyMs: Date.now() - dbStart,
        message: 'Falha na conexão com o banco de dados Supabase.',
      };
    }

    // 3. Provider configuration is reported without implicit external probes.
    // Connectivity belongs to the explicit sandbox runner or an authorized
    // environment-specific monitor, never to a dashboard GET.
    const geminiKey = process.env.GEMINI_API_KEY;
    const aiHealth: ServiceHealth = !geminiKey || geminiKey.includes('placeholder')
      ? {
          status: 'unconfigured',
          message: 'Gemini não configurado; nenhuma chamada externa foi feita.',
        }
      : {
          status: 'degraded',
          message: 'Gemini configurado, mas conectividade e ambiente não foram verificados por esta rota.',
        };

    const evolutionUrl = process.env.EVOLUTION_API_URL;
    const evolutionKey = process.env.EVOLUTION_API_KEY;
    const evolutionHealth: ServiceHealth = !evolutionUrl
      || !evolutionKey
      || evolutionUrl.includes('placeholder')
      || evolutionKey.includes('placeholder')
      ? {
          status: 'unconfigured',
          message: 'Evolution não configurada; nenhuma chamada externa foi feita.',
        }
      : {
          status: 'degraded',
          message: 'Evolution configurada, mas instância e conectividade não foram verificadas por esta rota.',
        };

    // 5. DLQ Pending Count (failed_webhooks_dlq table status = 'pending')
    let dlqPendingCount = 0;
    try {
      const { count, error: dlqErr } = await supabaseAdmin
        .from('failed_webhooks_dlq')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending');

      if (!dlqErr && typeof count === 'number') {
        dlqPendingCount = count;
      }
    } catch (dlqErr) {
      console.error('[Preflight Status API] Erro ao consultar failed_webhooks_dlq:', dlqErr);
    }

    // 6. Overall Status Determination
    const statuses = [databaseHealth.status, aiHealth.status, evolutionHealth.status];
    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    if (statuses.includes('error')) {
      overallStatus = 'unhealthy';
    } else if (statuses.includes('unconfigured') || statuses.includes('degraded') || dlqPendingCount > 5) {
      overallStatus = 'degraded';
    }

    const payload: PreflightStatusResponse = {
      timestamp: new Date().toISOString(),
      overall_status: overallStatus,
      services: {
        database: databaseHealth,
        ai_engine: aiHealth,
        evolution_api: evolutionHealth,
      },
      dlq_pending_count: dlqPendingCount,
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (err: unknown) {
    console.error('[Preflight Status API] Exceção crítica tratada:', err);
    return NextResponse.json(
      {
        error: 'Erro interno ao consultar diagnóstico de integridade dos serviços.',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
