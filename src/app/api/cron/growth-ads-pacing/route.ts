import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { validateCronSecret } from '@/lib/security';
import { runGrowthAdsFunnelAgent } from '@/lib/growth-ads-agent';

export async function GET(request: NextRequest) {
  if (!validateCronSecret(request)) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

  const { data: clients, error } = await supabaseAdmin.from('clients').select('id');
  if (error) return NextResponse.json({ error: 'Falha ao consultar tenants.' }, { status: 500 });

  const results = [];
  for (const client of clients || []) {
    try {
      const analysis = await runGrowthAdsFunnelAgent(client.id);
      results.push({
        clientId: client.id,
        status: 'analysis_only',
        evidence: analysis.conversion_rates.evidence,
        recommendations: analysis.budget_allocation_recommendations,
        externalBudgetChanged: false,
      });
    } catch (analysisError) {
      results.push({ clientId: client.id, status: 'failed', error: analysisError instanceof Error ? analysisError.message : 'Falha desconhecida.' });
    }
  }

  return NextResponse.json({
    success: results.every((result) => result.status === 'analysis_only'),
    action: 'analysis_only',
    reason: 'Métricas de gasto, catálogo e aprovação externa são obrigatórios antes de qualquer ajuste de orçamento.',
    results,
  }, { status: results.some((result) => result.status === 'failed') ? 207 : 200 });
}

export async function POST(request: NextRequest) {
  return GET(request);
}
