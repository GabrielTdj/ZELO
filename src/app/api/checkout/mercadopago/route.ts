import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession, isSafeUrl } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  // 1. Session Authentication Guardrail
  const auth = await validateApiSession(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const targetPlan = body.planTier || body.tier || 'intermediate';
    const selectedAddons: string[] = Array.isArray(body.addons) ? body.addons : [];
    const clientId = body.clientId;

    const validPlans = ['basic', 'intermediate', 'premium', 'growth_media_ads', 'pro'];
    if (!validPlans.includes(targetPlan)) {
      return NextResponse.json({ error: `Plano inválido (${targetPlan}). Planos válidos: ${validPlans.join(', ')}` }, { status: 400 });
    }

    const targetClientId = clientId || auth.profile?.client_id || 'mock-client-123';
    let { data: client } = await supabaseAdmin
      .from('clients')
      .select('id, name, slug, locale, currency_code, currency_symbol')
      .eq('id', targetClientId)
      .maybeSingle();

    if (!client) {
      const { data: firstClient } = await supabaseAdmin.from('clients').select('id, name, slug, locale, currency_code, currency_symbol').limit(1).maybeSingle();
      client = firstClient;
    }
    if (!client && (process.env.REAL_DB !== 'true' || process.env.NODE_ENV !== 'production')) {
      client = {
        id: 'mock-client-123',
        name: 'Minha Empresa',
        slug: 'minha-empresa',
        locale: 'pt-BR',
        currency_code: 'BRL',
        currency_symbol: 'R$',
      };
    }

    if (!client) {
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }

    const currencyCode = body.currency || client.currency_code || 'BRL';
    const currencySymbol = client.currency_symbol || (currencyCode === 'USD' ? '$' : currencyCode === 'MXN' ? '$' : 'R$');
    const isBrl = currencyCode === 'BRL';

    // Pricing calculation
    const prices: Record<string, { brl: number; usd: number; mxn: number; name: string }> = {
      basic: { brl: 199, usd: 39, mxn: 699, name: 'Plano Básico' },
      intermediate: { brl: 399, usd: 79, mxn: 1399, name: 'Plano Intermediário' },
      premium: { brl: 799, usd: 159, mxn: 2799, name: 'Plano Premium' },
      growth_media_ads: { brl: 299, usd: 59, mxn: 1049, name: 'Plano Growth Mídia Paga' },
      pro: { brl: 299, usd: 59, mxn: 1049, name: 'Plano Pro' },
    };

    const addonsPricing: Record<string, { brl: number; usd: number; mxn: number }> = {
      extra_user: { brl: 49, usd: 10, mxn: 179 },
      extra_whatsapp: { brl: 99, usd: 20, mxn: 349 },
      lp_addon: { brl: 99, usd: 20, mxn: 349 },
      traffic_addon: { brl: 99, usd: 20, mxn: 349 },
    };

    const targetPrice = prices[targetPlan] || prices.intermediate;
    let unitPrice = isBrl ? targetPrice.brl : (currencyCode === 'MXN' ? targetPrice.mxn : targetPrice.usd);

    selectedAddons.forEach(addonId => {
      const addon = addonsPricing[addonId];
      if (addon) {
        unitPrice += isBrl ? addon.brl : (currencyCode === 'MXN' ? addon.mxn : addon.usd);
      }
    });

    const mpAccessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

    // 3. Mock Mode / Fallback
    if (process.env.REAL_PAYMENTS !== 'true' || !mpAccessToken || mpAccessToken.startsWith('placeholder-')) {
      const mockInitPoint = `https://sandbox.mercadopago.com/checkout/v1/redirect?pref_id=mock_pref_${Date.now()}`;
      return NextResponse.json({
        success: true,
        init_point: mockInitPoint,
        preferenceId: `pref_mock_${Date.now()}`,
        planTier: targetPlan,
        amount: unitPrice,
        currency: currencyCode,
        currencySymbol,
        provider: 'mock',
      });
    }

    // 4. Real Mercado Pago API Call
    const mpEndpoint = 'https://api.mercadopago.com/checkout/preferences';
    const { safe: isEndpointSafe } = isSafeUrl(mpEndpoint);
    if (!isEndpointSafe) {
      return NextResponse.json({ error: 'Endpoint inseguro detectado.' }, { status: 400 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const preferenceBody = {
      items: [
        {
          title: `Zelo.AI - ${targetPrice.name}`,
          description: `Assinatura mensal do Zelo.AI para a empresa ${client.name}`,
          quantity: 1,
          currency_id: currencyCode,
          unit_price: unitPrice,
        },
      ],
      payer: {
        name: client.name,
      },
      external_reference: JSON.stringify({
        clientId: client.id,
        planTier: targetPlan,
      }),
      back_urls: {
        success: `${baseUrl}/dashboard/settings?payment=success&tier=${targetPlan}`,
        failure: `${baseUrl}/dashboard/settings?payment=failed`,
        pending: `${baseUrl}/dashboard/settings?payment=pending`,
      },
      auto_return: 'approved',
    };

    const response = await fetch(mpEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mpAccessToken}`,
      },
      body: JSON.stringify(preferenceBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Mercado Pago Preference API error:', errorText);
      return NextResponse.json({ error: 'Erro ao gerar preferência no Mercado Pago.' }, { status: 502 });
    }

    const data = await response.json();
    return NextResponse.json({
      success: true,
      init_point: data.init_point || data.sandbox_init_point,
      preferenceId: data.id,
      planTier: targetPlan,
      amount: unitPrice,
      currency: currencyCode,
      currencySymbol,
      provider: 'mercadopago',
    });

  } catch (error) {
    console.error('Mercado Pago checkout error:', error);
    return NextResponse.json({ error: 'Erro interno no servidor de checkout.' }, { status: 500 });
  }
}
