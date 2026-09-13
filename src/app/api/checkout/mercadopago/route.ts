import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { validateApiSession, isSafeUrl } from '@/lib/security';
import { isMockMode } from '@/lib/supabase';
import { supabaseAdmin } from '@/lib/supabase-admin';
import {
  isPricingAddonId,
  isPricingCatalogApproved,
  isPricingPlanId,
  PRICING_CATALOG,
  resolveCatalogPrice,
  SupportedBillingCurrency,
} from '@/lib/pricing-catalog';

export async function POST(request: NextRequest) {
  // 1. Session Authentication Guardrail
  const auth = await validateApiSession(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const targetPlan = body.planTier || body.tier || 'intermediate';
    const requestedAddons: unknown[] = Array.isArray(body.addons) ? body.addons : [];
    const requestedClientId = typeof body.clientId === 'string' ? body.clientId : undefined;
    const sessionClientId = auth.profile?.client_id;

    if (!sessionClientId) {
      return NextResponse.json({ error: 'Usuário sem empresa vinculada.' }, { status: 403 });
    }
    if (requestedClientId && requestedClientId !== sessionClientId) {
      return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
    }

    if (!isPricingPlanId(targetPlan)) {
      return NextResponse.json({ error: 'Plano inválido.' }, { status: 400 });
    }
    if (requestedAddons.some((addon) => !isPricingAddonId(addon))) {
      return NextResponse.json({ error: 'Addon inválido.' }, { status: 400 });
    }
    const selectedAddons = requestedAddons.filter(isPricingAddonId);
    if (new Set(selectedAddons).size !== selectedAddons.length) {
      return NextResponse.json({ error: 'Addon duplicado.' }, { status: 400 });
    }

    const { data: client } = await supabaseAdmin
      .from('clients')
      .select('id, name, slug, locale, currency_code, currency_symbol')
      .eq('id', sessionClientId)
      .maybeSingle();

    if (!client) {
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }

    const currencyCode = String(client.currency_code || 'BRL').toUpperCase();
    if (!['BRL', 'USD', 'MXN'].includes(currencyCode)) {
      return NextResponse.json({ error: 'Moeda da empresa não suportada.' }, { status: 400 });
    }
    const currencySymbol = client.currency_symbol || (currencyCode === 'USD' ? '$' : currencyCode === 'MXN' ? '$' : 'R$');
    const billingCurrency = currencyCode as SupportedBillingCurrency;
    const targetPrice = PRICING_CATALOG.plans[targetPlan];
    let unitPrice = resolveCatalogPrice(targetPrice, billingCurrency);

    selectedAddons.forEach(addonId => {
      const addon = PRICING_CATALOG.addons[addonId];
      unitPrice += resolveCatalogPrice(addon, billingCurrency);
    });

    if (!isMockMode && !isPricingCatalogApproved()) {
      return NextResponse.json({ error: 'Catálogo de preços sem versão comercial aprovada.' }, { status: 503 });
    }

    const intentId = crypto.randomUUID();
    const { error: intentError } = await supabaseAdmin
      .from('payment_checkout_intents')
      .insert({
        id: intentId,
        client_id: client.id,
        plan_tier: targetPlan,
        expected_amount: unitPrice,
        currency: currencyCode,
        selected_addons: selectedAddons,
        status: isMockMode ? 'simulated' : 'initiated',
        updated_at: new Date().toISOString(),
      });
    if (intentError) {
      return NextResponse.json({ error: 'Não foi possível registrar a intenção de checkout.' }, { status: 500 });
    }
    const externalReference = `zelo:${intentId}`;

    const mpAccessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

    // 3. Explicit local test simulation. Missing real configuration never becomes success.
    if (isMockMode) {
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
        status: 'simulated',
        checkoutIntentId: intentId,
      });
    }

    if (process.env.REAL_PAYMENTS !== 'true' || !mpAccessToken || mpAccessToken.startsWith('placeholder-')) {
      await supabaseAdmin.from('payment_checkout_intents').update({ status: 'failed' }).eq('id', intentId).eq('client_id', client.id);
      return NextResponse.json({ error: 'Mercado Pago não configurado para execução real.' }, { status: 503 });
    }

    // 4. Real Mercado Pago API Call
    const mpEndpoint = 'https://api.mercadopago.com/checkout/preferences';
    const { safe: isEndpointSafe } = isSafeUrl(mpEndpoint);
    if (!isEndpointSafe) {
      return NextResponse.json({ error: 'Endpoint inseguro detectado.' }, { status: 400 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (!baseUrl || !isSafeUrl(baseUrl).safe || !baseUrl.startsWith('https://')) {
      await supabaseAdmin.from('payment_checkout_intents').update({ status: 'failed' }).eq('id', intentId).eq('client_id', client.id);
      return NextResponse.json({ error: 'URL pública HTTPS não configurada para checkout real.' }, { status: 503 });
    }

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
      external_reference: externalReference,
      metadata: { checkout_intent_id: intentId },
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
      await supabaseAdmin.from('payment_checkout_intents').update({ status: 'failed' }).eq('id', intentId).eq('client_id', client.id);
      return NextResponse.json({ error: 'Erro ao gerar preferência no Mercado Pago.' }, { status: 502 });
    }

    const data = await response.json();
    if (!data?.id || !(data.init_point || data.sandbox_init_point)) {
      await supabaseAdmin.from('payment_checkout_intents').update({ status: 'failed' }).eq('id', intentId).eq('client_id', client.id);
      return NextResponse.json({ error: 'Resposta inválida do Mercado Pago.' }, { status: 502 });
    }
    await supabaseAdmin
      .from('payment_checkout_intents')
      .update({ status: 'preference_created', provider_preference_id: String(data.id), updated_at: new Date().toISOString() })
      .eq('id', intentId)
      .eq('client_id', client.id);
    return NextResponse.json({
      success: true,
      init_point: data.init_point || data.sandbox_init_point,
      preferenceId: data.id,
      planTier: targetPlan,
      amount: unitPrice,
      currency: currencyCode,
      currencySymbol,
      provider: 'mercadopago',
      checkoutIntentId: intentId,
    });

  } catch (error) {
    console.error('Mercado Pago checkout error:', error);
    return NextResponse.json({ error: 'Erro interno no servidor de checkout.' }, { status: 500 });
  }
}
