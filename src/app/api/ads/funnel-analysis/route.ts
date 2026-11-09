import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { authorizeTenant, validateApiSession } from '@/lib/security';
import { runGrowthAdsFunnelAgent } from '@/lib/growth-ads-agent';

export async function POST(request: NextRequest) {
  try {
    // 0. Session Auth Check
    const { authorized, profile } = await validateApiSession(request);
    if (!authorized || !profile) {
      return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
    }

    const body = await request.json();
    const { clientId } = body;

    if (!clientId) {
      return NextResponse.json({ error: 'ID do cliente é obrigatório.' }, { status: 400 });
    }
    const tenant = authorizeTenant(profile, clientId);
    if (!tenant.authorized) return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });

    // 1. Fetch Client info
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('*')
      .eq('id', tenant.clientId)
      .single();

    if (clientErr || !client) {
      console.error('Error fetching client for funnel analysis:', clientErr);
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }

    // 2. Gate check: has_traffic_addon || active_tier === 'premium' || active_tier === 'growth_media_ads'
    const isUnlocked = client.has_traffic_addon || client.active_tier === 'premium' || client.active_tier === 'growth_media_ads';
    if (!isUnlocked) {
      return NextResponse.json(
        { error: 'O módulo de Tráfego Pago & Análise de Funil não está habilitado para esta empresa.' },
        { status: 403 }
      );
    }

    // 3. Execute Autonomous Growth Ads & Funnel Agent
    const analysisResult = await runGrowthAdsFunnelAgent(tenant.clientId);

    return NextResponse.json(analysisResult, { status: 200 });

  } catch (error) {
    console.error('Error in /api/ads/funnel-analysis:', error);
    return NextResponse.json({ error: 'Erro interno no servidor ao analisar funil e gerar anúncios.' }, { status: 500 });
  }
}
