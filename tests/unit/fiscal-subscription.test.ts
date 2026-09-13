import { test, expect } from '@playwright/test';
import {
  isLatAmExport,
  generateFiscalInvoice,
  processPaymentApproved,
  processPaymentFailed,
  checkAndApplyGracefulDowngrade,
  analyzeChurnAndRetentionRisk,
} from '../../src/lib/fiscal-subscription-agent';
import { emitFiscalInvoiceNotification } from '../../src/lib/fiscal-notifier';
import { sendWhatsAppText } from '../../src/lib/whatsapp-notifier';

test.describe('AGENTE 4 - Fiscal & Assinaturas Unit Tests', () => {
  test('configuração REAL_* sintética não seleciona adapters reais no runtime isolado', async () => {
    const syntheticConfig = {
      NFEIO_API_KEY: 'synthetic-nfeio-key',
      NFEIO_COMPANY_ID: 'synthetic-company',
      NFEIO_CITY_SERVICE_CODE: 'synthetic-service-code',
      EVOLUTION_API_URL: 'https://provider.example.invalid',
      EVOLUTION_API_KEY: 'synthetic-evolution-key',
      REAL_WHATSAPP: 'true',
    };
    const previous = Object.fromEntries(Object.keys(syntheticConfig).map((key) => [key, process.env[key]]));
    const originalFetch = globalThis.fetch;
    let transportCalls = 0;
    globalThis.fetch = (async () => {
      transportCalls += 1;
      throw new Error('transport must not be reached');
    }) as typeof fetch;
    Object.assign(process.env, syntheticConfig);

    try {
      const fiscal = await emitFiscalInvoiceNotification({
        clientId: 'synthetic-client',
        clientName: 'Synthetic Client',
        clientEmail: 'synthetic@example.invalid',
        taxId: '00000000000',
        amount: 100,
        currency: 'BRL',
        planName: 'synthetic-plan',
      });
      const whatsapp = await sendWhatsAppText('5500000000000', 'synthetic-message', 'synthetic-tenant');

      expect(fiscal.status).toBe('simulated');
      expect(whatsapp.status).toBe('simulated');
      expect(transportCalls).toBe(0);
    } finally {
      globalThis.fetch = originalFetch;
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  test('produção nunca seleciona mock mesmo com flag de teste', async () => {
    const previous = {
      NODE_ENV: process.env.NODE_ENV,
      ZELO_TEST_MODE: process.env.ZELO_TEST_MODE,
      NEXT_PUBLIC_ZELO_TEST_MODE: process.env.NEXT_PUBLIC_ZELO_TEST_MODE,
      NFEIO_API_KEY: process.env.NFEIO_API_KEY,
      ENOTAS_API_KEY: process.env.ENOTAS_API_KEY,
      EVOLUTION_API_URL: process.env.EVOLUTION_API_URL,
      EVOLUTION_API_KEY: process.env.EVOLUTION_API_KEY,
    };
    Object.assign(process.env, {
      NODE_ENV: 'production',
      ZELO_TEST_MODE: 'true',
      NEXT_PUBLIC_ZELO_TEST_MODE: 'true',
      NFEIO_API_KEY: '',
      ENOTAS_API_KEY: '',
      EVOLUTION_API_URL: '',
      EVOLUTION_API_KEY: '',
    });
    try {
      const fiscal = await emitFiscalInvoiceNotification({
        clientId: 'synthetic-client',
        clientName: 'Synthetic Client',
        clientEmail: 'synthetic@example.invalid',
        amount: 100,
        currency: 'BRL',
        planName: 'synthetic-plan',
      });
      const whatsapp = await sendWhatsAppText('5500000000000', 'synthetic-message', 'synthetic-tenant');
      expect(fiscal.status).toBe('failed');
      expect(whatsapp.status).toBe('failed');
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  test('1. Regra Fiscal de Exportação (LatAm): deve identificar isenção fiscal para transações internacionais', () => {
    expect(isLatAmExport('USD', '+5511999991111')).toBe(true);
    expect(isLatAmExport('BRL', '+5491112345678')).toBe(true); // Argentina DDI +54
    expect(isLatAmExport('MXN', '+5215512345678')).toBe(true); // México DDI +52
    expect(isLatAmExport('BRL', '+5511999998888')).toBe(false); // Brasil DDI +55 e BRL
  });

  test('1. Regra Fiscal de Exportação (LatAm): deve gerar NF-e de exportação com código EXPO-SERV-LATAM e status exempt', () => {
    const invoiceLatAm = generateFiscalInvoice(199, 'USD', '+5491112345678');
    expect(invoiceLatAm.isLatAmExport).toBe(true);
    expect(invoiceLatAm.taxStatus).toBe('exempt');
    expect(invoiceLatAm.taxCode).toBe('EXPO-SERV-LATAM');
    expect(invoiceLatAm.invoiceNumber).toContain('NFE-EXP-');

    const invoiceNacional = generateFiscalInvoice(299, 'BRL', '+5511999991111');
    expect(invoiceNacional.isLatAmExport).toBe(false);
    expect(invoiceNacional.taxStatus).toBe('issued');
    expect(invoiceNacional.taxCode).toBe('001-NACIONAL');
    expect(invoiceNacional.invoiceNumber).toContain('NFE-BR-');
  });

  test('2. Processamento de payment.approved: deve atualizar active_tier e liberar permissões do getPlanPermissions', async () => {
    const result = await processPaymentApproved({
      paymentId: 'mp-test-approved-100',
      clientId: 'mock-client-123',
      phone: '+5511999991111',
      amount: 399,
      currency: 'BRL',
      tier: 'premium',
      status: 'approved',
    });

    expect(result.success).toBe(true);
    expect(result.activeTier).toBe('premium');
    expect(result.permissions.canUseBrandEngine).toBe(true);
    expect(result.permissions.monthlyMessageQuota).toBe(10000);
    expect(result.fiscalInvoice.taxCode).toBe('001-NACIONAL');
  });

  test('3. Inadimplência & Dunning: deve registrar falha e incrementar dunning_stage', async () => {
    const result = await processPaymentFailed({
      paymentId: 'mp-test-failed-101',
      clientId: 'mock-client-123',
      phone: '+5511999991111',
      amount: 299,
      currency: 'BRL',
      status: 'failed',
      reason: 'Insuficient funds',
    });

    expect(result.success).toBe(true);
    expect(result.dunningStage).toBeGreaterThanOrEqual(1);
  });

  test('3. Regra dos 3 Dias: não deve efetuar downgrade gracioso se não passaram 72h', async () => {
    const check = await checkAndApplyGracefulDowngrade('mock-client-123', '+5511999991111');
    expect(check.downgraded).toBe(false);
  });

  test('4. Loop de Aprendizado Contínuo: deve calcular risco de churn e sugerir plano de retenção', async () => {
    const analysis = await analyzeChurnAndRetentionRisk('mock-client-123');
    expect(analysis.clientId).toBe('mock-client-123');
    expect(typeof analysis.churnRiskScore).toBe('number');
    expect(analysis.primaryReason).toBeDefined();
    expect(analysis.retentionPlan).toBeDefined();
  });
});
