import { expect, test } from '@playwright/test';
import { NextRequest } from 'next/server';
import { POST as checkoutPOST } from '../../src/app/api/checkout/mercadopago/route';
import { generateAdsCopy } from '../../src/lib/ai-agent';
import {
  isPricingCatalogApproved,
  PRICING_CATALOG,
  PRICING_CATALOG_VERSION,
  resolveCatalogPrice,
} from '../../src/lib/pricing-catalog';

const draftClient = {
  name: 'Empresa de teste',
  brand_description: 'Atendimento local com informações fornecidas pelo operador.',
  brand_identity: {},
  feedback_rules: [],
  locale: 'pt-BR',
};

test.describe('pricing and public-claim boundaries', () => {
  test('commercial catalog is approved and rejects mismatched version overrides', () => {
    expect(PRICING_CATALOG.status).toBe('approved');
    expect(PRICING_CATALOG.primaryCurrency).toBe('BRL');
    expect(PRICING_CATALOG.gateway).toBe('mercadopago');
    expect(isPricingCatalogApproved({})).toBe(true);
    expect(isPricingCatalogApproved({ APPROVED_PRICING_CATALOG_VERSION: 'different-version' })).toBe(false);
    expect(isPricingCatalogApproved({ APPROVED_PRICING_CATALOG_VERSION: PRICING_CATALOG_VERSION })).toBe(true);
    expect(resolveCatalogPrice(PRICING_CATALOG.plans.basic, 'BRL')).toBe(199);
    expect(resolveCatalogPrice(PRICING_CATALOG.plans.intermediate, 'BRL')).toBe(399);
    expect(resolveCatalogPrice(PRICING_CATALOG.plans.premium, 'BRL')).toBe(799);
    expect(resolveCatalogPrice(PRICING_CATALOG.plans.growth_media_ads, 'BRL')).toBe(299);
  });

  test('checkout rejects unknown and duplicate addons before creating an intent', async () => {
    const unknown = await checkoutPOST(new NextRequest('http://local/api/checkout/mercadopago', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ planTier: 'basic', addons: ['not-an-addon'] }),
    }));
    expect(unknown.status).toBe(400);

    const duplicate = await checkoutPOST(new NextRequest('http://local/api/checkout/mercadopago', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ planTier: 'basic', addons: ['extra_user', 'extra_user'] }),
    }));
    expect(duplicate.status).toBe(400);
  });

  test('test drafts are explicitly simulated and contain no fabricated commercial proof', async () => {
    const result = await generateAdsCopy(draftClient);
    expect(result.simulation_status).toBe('simulated');
    const serialized = JSON.stringify(result);
    expect(serialized).not.toMatch(/\b(?:24\s*\/\s*7|12\.4x|840%|4\.9|500 clientes)\b/i);
    expect(serialized).not.toMatch(/R\$\s*\d/i);
  });

  test('missing real AI configuration fails closed outside explicit test mode', async () => {
    const previous = {
      ZELO_TEST_MODE: process.env.ZELO_TEST_MODE,
      NEXT_PUBLIC_ZELO_TEST_MODE: process.env.NEXT_PUBLIC_ZELO_TEST_MODE,
      REAL_AI: process.env.REAL_AI,
      OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    };
    try {
      process.env.ZELO_TEST_MODE = 'false';
      process.env.NEXT_PUBLIC_ZELO_TEST_MODE = 'false';
      process.env.REAL_AI = 'false';
      process.env.OPENROUTER_API_KEY = '';
      process.env.GEMINI_API_KEY = '';
      await expect(generateAdsCopy(draftClient)).rejects.toThrow('Provedor de IA real não configurado');
    } finally {
      Object.entries(previous).forEach(([key, value]) => {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      });
    }
  });
});
