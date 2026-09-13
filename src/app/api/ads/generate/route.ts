import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { generateAdsCopy } from '@/lib/ai-agent';
import { authorizeTenant, validateApiSession } from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    // 0. Session Auth Check (Rule 3)
    const { authorized, profile } = await validateApiSession(request);
    if (!authorized || !profile) {
      return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
    }

    const body = await request.json();
    const { clientId, campaignObjective } = body;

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
      console.error('Error fetching client for ads generation:', clientErr);
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }

    // 2. Gate check: has_traffic_addon || active_tier === 'premium' || active_tier === 'growth_media_ads'
    const isUnlocked = client.has_traffic_addon || client.active_tier === 'premium' || client.active_tier === 'growth_media_ads';
    if (!isUnlocked) {
      return NextResponse.json(
        { error: 'O módulo de Tráfego Pago não está habilitado para este tenant.' },
        { status: 403 }
      );
    }

    // 3. Generate Ads Copy via Gemini API
    const adsResult = await generateAdsCopy(
      {
        name: client.name,
        brand_description: client.brand_description || 'PME de Serviços',
        brand_identity: client.brand_identity || {},
        feedback_rules: client.feedback_rules || [],
        locale: client.locale || 'pt-BR',
        external_lp_url: client.external_lp_url || null,
      },
      campaignObjective || 'Agendamentos via WhatsApp'
    );

    return NextResponse.json({
      success: true,
      clientName: client.name,
      variations: adsResult.variations || [],
      status: 'simulation_status' in adsResult ? adsResult.simulation_status : 'draft',
      requiresHumanReview: true,
    }, { status: 200 });

  } catch (error) {
    console.error('Error in /api/ads/generate:', error);
    return NextResponse.json({ error: 'Erro interno no servidor ao gerar anúncios.' }, { status: 500 });
  }
}
