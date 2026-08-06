import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession, isSafeUrl } from '@/lib/security';
import { supabaseAdmin, isMockMode } from '@/lib/supabase';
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

    let isAdmin = profile?.role === 'admin';
    if (!isAdmin && userId && !isMockMode) {
      try {
        const { data: userProfile } = await supabaseAdmin
          .from('user_profiles')
          .select('role')
          .eq('id', userId)
          .maybeSingle();

        if (userProfile?.role === 'admin') {
          isAdmin = true;
        }
      } catch (dbErr) {
        console.error('[Preflight Status API] Erro ao consultar user_profiles:', dbErr);
      }
    }

    if (!isAdmin) {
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
          message: 'Conectividade Supabase e permissões RLS operacionais.',
        };
      }
    } catch (err: any) {
      databaseHealth = {
        status: 'error',
        latencyMs: Date.now() - dbStart,
        message: 'Falha na conexão com o banco de dados Supabase.',
      };
    }

    // 3. Service 2: Gemini AI Engine SDK / API Ping Check
    const aiStart = Date.now();
    let aiHealth: ServiceHealth;
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey.includes('placeholder')) {
        aiHealth = {
          status: 'unconfigured',
          latencyMs: 0,
          message: 'GEMINI_API_KEY ausente ou em modo placeholder.',
        };
      } else {
        const geminiPingUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
        const ssrfCheck = isSafeUrl(geminiPingUrl);

        if (!ssrfCheck.safe) {
          aiHealth = {
            status: 'error',
            message: ssrfCheck.reason || 'URL do Gemini rejeitada pelo guardrail SSRF.',
          };
        } else {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 4000);
          const res = await fetch(geminiPingUrl, { signal: controller.signal });
          clearTimeout(timer);
          const latencyMs = Date.now() - aiStart;

          if (res.ok) {
            aiHealth = {
              status: 'ok',
              latencyMs,
              message: 'Gemini AI API respondendo com sucesso (gemini-2.5-flash).',
            };
          } else {
            aiHealth = {
              status: 'error',
              latencyMs,
              message: `Gemini API respondeu com status HTTP ${res.status}.`,
            };
          }
        }
      }
    } catch (err: any) {
      aiHealth = {
        status: 'error',
        latencyMs: Date.now() - aiStart,
        message: 'Falha de comunicação com a API do Gemini.',
      };
    }

    // 4. Service 3: Evolution API (WhatsApp Instance Connectivity Status)
    const evoStart = Date.now();
    let evolutionHealth: ServiceHealth;
    try {
      const evoUrl = process.env.EVOLUTION_API_URL;
      const evoKey = process.env.EVOLUTION_API_KEY;

      if (!evoUrl || !evoKey || evoUrl.includes('placeholder') || evoKey.includes('placeholder')) {
        evolutionHealth = {
          status: 'unconfigured',
          latencyMs: 0,
          message: 'Evolution API (WhatsApp) não configurada no ambiente.',
        };
      } else {
        const fetchInstancesUrl = `${evoUrl.replace(/\/$/, '')}/instance/fetchInstances`;
        const ssrfCheck = isSafeUrl(fetchInstancesUrl);

        if (!ssrfCheck.safe) {
          evolutionHealth = {
            status: 'error',
            message: ssrfCheck.reason || 'URL da Evolution API rejeitada pelo guardrail SSRF.',
          };
        } else {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 4000);
          const res = await fetch(fetchInstancesUrl, {
            headers: { apikey: evoKey },
            signal: controller.signal,
          });
          clearTimeout(timer);
          const latencyMs = Date.now() - evoStart;

          if (res.ok) {
            const data = await res.json().catch(() => null);
            evolutionHealth = {
              status: 'ok',
              latencyMs,
              message: 'Instância WhatsApp ativa na Evolution API.',
              detail: Array.isArray(data) ? { active_instances: data.length } : undefined,
            };
          } else {
            evolutionHealth = {
              status: 'error',
              latencyMs,
              message: `Evolution API respondeu com status HTTP ${res.status}.`,
            };
          }
        }
      }
    } catch (err: any) {
      evolutionHealth = {
        status: 'error',
        latencyMs: Date.now() - evoStart,
        message: 'Falha de comunicação com a Evolution API.',
      };
    }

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
    } else if (statuses.includes('unconfigured') || dlqPendingCount > 5) {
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
  } catch (err: any) {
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
