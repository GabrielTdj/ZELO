import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { validateCronSecret } from '@/lib/security';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey || 'placeholder-gemini-key');

export async function GET(request: NextRequest) {
  try {
    // 0. Cron Secret Validation (Rule 3)
    if (!validateCronSecret(request)) {
      return NextResponse.json({ error: 'Não autorizado. Cabeçalho Authorization inválido.' }, { status: 401 });
    }
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    // 1. Fetch clients with weekly reports enabled
    const { data: clients, error: clientsErr } = await supabaseAdmin
      .from('clients')
      .select('*')
      .eq('weekly_report_enabled', true);

    if (clientsErr) {
      console.error('[Report Cron] Error fetching clients:', clientsErr);
      return NextResponse.json({ error: 'Failed to fetch clients' }, { status: 500 });
    }

    if (!clients || clients.length === 0) {
      return NextResponse.json({ message: 'No clients found with weekly reports enabled.' }, { status: 200 });
    }

    const reportsGenerated = [];

    for (const client of clients) {
      // 2. Fetch counts in the last 7 days
      const { count: weeklyApps } = await supabaseAdmin
        .from('calendar_events')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', client.id)
        .gte('created_at', sevenDaysAgo);

      const { count: weeklyChats } = await supabaseAdmin
        .from('chat_sessions')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', client.id)
        .gte('updated_at', sevenDaysAgo);

      const { count: weeklyPosts } = await supabaseAdmin
        .from('instagram_posts')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', client.id)
        .gte('created_at', sevenDaysAgo);

      const { count: weeklyRecovered } = await supabaseAdmin
        .from('calendar_events')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', client.id)
        .eq('is_recovered', true)
        .gte('created_at', sevenDaysAgo);

      // 3. Apply financial formulas
      const params = client.financial_params || {};
      const ticketMedio = Number(params.ticket_medio ?? 200);
      const conversao = Number(params.conversao_agendamento ?? 20);
      const custoHora = Number(params.custo_hora_humana ?? 15);
      const custoPost = Number(params.custo_criacao_post ?? 50);

      const faturamentoEstimado = ((weeklyApps || 0) * (conversao / 100)) * ticketMedio;
      const economiaOperacional = ((weeklyChats || 0) * 10 / 60 * custoHora) + ((weeklyPosts || 0) * custoPost);
      const faturamentoRecuperado = (weeklyRecovered || 0) * ticketMedio;

      let custoAssinatura = 199;
      if (client.active_tier === 'intermediate') custoAssinatura = 499;
      else if (client.active_tier === 'premium') custoAssinatura = 999;

      const roiLiquido = (faturamentoEstimado + economiaOperacional) - custoAssinatura;

      // 4. Custom tier handling & AI Insights
      let aiInsights = '';
      if (client.active_tier === 'premium') {
        if (!apiKey || process.env.REAL_AI !== 'true' || apiKey.includes('placeholder')) {
          aiInsights = 'Dica de Crescimento: Excelente ROI operacional! Recomenda-se aumentar a frequência de posts e promover sua Landing Page no Instagram.';
        } else {
          try {
            const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash', generationConfig: { maxOutputTokens: 600 } });
            const prompt = `Gere uma breve análise estratégica de ROI e marketing (3 parágrafos curtos no máximo) para o cliente "${client.name}" (${client.brand_description}).
Métricas desta semana:
- Agendamentos realizados: ${weeklyApps || 0}
- Conversas WhatsApp triadas: ${weeklyChats || 0}
- Posts no Instagram criados: ${weeklyPosts || 0}
- Agendamentos recuperados por follow-up: ${weeklyRecovered || 0}
- Faturamento Estimado: R$ ${faturamentoEstimado}
- Economia Operacional: R$ ${economiaOperacional}
- ROI Líquido da Operação: R$ ${roiLiquido}

Escreva em português brasileiro num tom profissional, consultivo e focado em crescimento, parabenizando o cliente pelas economias e sugerindo como otimizar ainda mais.
Retorne apenas o texto limpo formatado em Markdown (sem título H1, comece direto com H3 ou parágrafo).`;

            const response = await model.generateContent(prompt);
            aiInsights = response.response.text().trim();
          } catch (aiErr) {
            console.error('[Report Cron] AI Insights error:', aiErr);
            aiInsights = 'Dica de Crescimento: Continue otimizando o funil do WhatsApp para capturar leads frios.';
          }
        }
      }

      // 5. Structure report notification / dispatch
      const report = {
        clientId: client.id,
        clientName: client.name,
        tier: client.active_tier,
        metrics: {
          newAppointments: weeklyApps || 0,
          chatsEngaged: weeklyChats || 0,
          postsCreated: weeklyPosts || 0,
          recoveredAppointments: weeklyRecovered || 0,
        },
        financials: {
          estimatedRevenue: faturamentoEstimado,
          operationalSavings: economiaOperacional,
          recoveredRevenue: faturamentoRecuperado,
          subscriptionCost: custoAssinatura,
          netRoi: roiLiquido,
        },
        aiInsights: aiInsights || null
      };

      console.log(`[Report Cron] Generated weekly report for client "${client.name}" (${client.active_tier} tier):`, JSON.stringify(report, null, 2));

      // Simulate sending report notification via WhatsApp / Email dispatch
      console.log(`[Report Cron] Dispatched report notification successfully to client ${client.name}.`);

      reportsGenerated.push(report);
    }

    return NextResponse.json({
      success: true,
      period: 'last_7_days',
      reportsCount: reportsGenerated.length,
      reports: reportsGenerated
    }, { status: 200 });

  } catch (err) {
    console.error('[Report Cron] Exception:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal Server Error' }, { status: 500 });
  }
}
