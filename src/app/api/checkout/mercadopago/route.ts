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
    const { planTier, clientId } = body;

    if (!planTier || !['pro', 'premium'].includes(planTier)) {
      return NextResponse.json({ error: 'Valido planTier (pro ou premium) é obrigatório.' }, { status: 400 });
    }

    // 2. Fetch Client Info
    const targetClientId = clientId || auth.userId || 'mock-client-123';
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, name, slug, locale, currency_code, currency_symbol')
      .eq('id', targetClientId)
      .maybeSingle();

    if (clientErr || !client) {
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }

    const currencyCode = client.currency_code || 'BRL';
    const currencySymbol = client.currency_symbol || 'R$';
    const isBrl = currencyCode === 'BRL';

    // Pricing calculation
    const prices: Record<string, { brl: number; usd: number; name: string }> = {
      pro: { brl: 299, usd: 59, name: 'Plano Pro' },
      premium: { brl: 799, usd: 159, name: 'Plano Premium' },
    };

    const targetPrice = prices[planTier];
    const unitPrice = isBrl ? targetPrice.brl : targetPrice.usd;

    const mpAccessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

    // 3. Mock Mode / Fallback
    if (!mpAccessToken) {
      const mockInitPoint = `https://sandbox.mercadopago.com/checkout/v1/redirect?pref_id=mock_pref_${Date.now()}`;
      return NextResponse.json({
        success: true,
        init_point: mockInitPoint,
        preferenceId: `pref_mock_${Date.now()}`,
        planTier,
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
        planTier,
      }),
      back_urls: {
        success: `${baseUrl}/dashboard/settings?payment=success&tier=${planTier}`,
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
      planTier,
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
