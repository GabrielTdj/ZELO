import { test, expect } from '@playwright/test';
import { NextRequest } from 'next/server';
import { POST } from '../../src/app/api/webhooks/mercadopago/route';
import { processPaymentApproved } from '../../src/lib/fiscal-subscription-agent';
import { emitFiscalInvoiceNotification } from '../../src/lib/fiscal-notifier';
import { validateWebhookSecret } from '../../src/lib/security';

test.describe('Mercado Pago Webhook & Fiscal Notification Integration Test Suite', () => {

  test('1. Status de Autorização: Deve rejeitar webhook não autorizado sem secret quando MERCADOPAGO_WEBHOOK_SECRET estiver ativo', () => {
    const originalSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
    const originalEnv = process.env.NODE_ENV;
    try {
      process.env.MERCADOPAGO_WEBHOOK_SECRET = 'super-secret-mp-token';
      (process.env as any).NODE_ENV = 'production';

      const mockReq = new NextRequest('http://127.0.0.1:3000/api/webhooks/mercadopago', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'payment.created', status: 'approved' }),
      });

      const isAuthorized = validateWebhookSecret(mockReq, process.env.MERCADOPAGO_WEBHOOK_SECRET);
      expect(isAuthorized).toBe(false);
    } finally {
      process.env.MERCADOPAGO_WEBHOOK_SECRET = originalSecret;
      (process.env as any).NODE_ENV = originalEnv;
    }
  });

  test('1. Status de Autorização: Deve autorizar webhook com cabeçalho x-signature ou x-mp-secret correto', () => {
    const originalSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
    try {
      process.env.MERCADOPAGO_WEBHOOK_SECRET = 'valid-mp-secret-123';

      const mockReq = new NextRequest('http://127.0.0.1:3000/api/webhooks/mercadopago', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-mp-secret': 'valid-mp-secret-123',
        },
        body: JSON.stringify({ action: 'payment.created', status: 'approved' }),
      });

      const isAuthorized = validateWebhookSecret(mockReq, process.env.MERCADOPAGO_WEBHOOK_SECRET);
      expect(isAuthorized).toBe(true);
    } finally {
      process.env.MERCADOPAGO_WEBHOOK_SECRET = originalSecret;
    }
  });

  test('2. Upgrade de Plano e Privilégios: Deve processar upgrade para os Tiers Basic, Intermediate e Premium', async () => {
    // Basic Tier
    const resBasic = await processPaymentApproved({
      paymentId: 'mp-sub-101',
      clientId: 'test-client-1',
      tier: 'basic',
      amount: 99,
      currency: 'BRL',
      status: 'approved',
    });
    expect(resBasic.success).toBe(true);
    expect(resBasic.activeTier).toBe('basic');
    expect(resBasic.permissions.monthlyMessageQuota).toBe(300);
    expect(resBasic.permissions.canUseBrandEngine).toBe(false);

    // Intermediate Tier
    const resInter = await processPaymentApproved({
      paymentId: 'mp-sub-102',
      clientId: 'test-client-1',
      tier: 'intermediate',
      amount: 299,
      currency: 'BRL',
      status: 'approved',
    });
    expect(resInter.success).toBe(true);
    expect(resInter.activeTier).toBe('intermediate');
    expect(resInter.permissions.monthlyMessageQuota).toBe(1500);
    expect(resInter.permissions.canGenerateAds).toBe(true);

    // Premium Tier
    const resPrem = await processPaymentApproved({
      paymentId: 'mp-sub-103',
      clientId: 'test-client-1',
      tier: 'premium',
      amount: 999,
      currency: 'BRL',
      status: 'approved',
    });
    expect(resPrem.success).toBe(true);
    expect(resPrem.activeTier).toBe('premium');
    expect(resPrem.permissions.monthlyMessageQuota).toBe(10000);
    expect(resPrem.permissions.canUseBrandEngine).toBe(true);
    expect(resPrem.permissions.canUseExclusiveLp).toBe(true);
  });

  test('3. Payload de Notificação Fiscal Estruturado: Deve estruturar emissão de NFS-e (Nacional) e Invoice (LatAm Export)', async () => {
    // Domestic (Brazil)
    const resultDomestic = await emitFiscalInvoiceNotification({
      clientId: 'client-br-01',
      clientName: 'Clínica Dermatológica Silva',
      clientEmail: 'contato@clinicasilva.com.br',
      taxId: '12345678000195',
      amount: 299.00,
      currency: 'BRL',
      planName: 'intermediate',
      isInternational: false,
    });

    expect(resultDomestic.success).toBe(true);
    expect(resultDomestic.payloadSnapshot).toBeDefined();
    expect((resultDomestic.payloadSnapshot as any)?.tipo).toBe('NFS-e');
    expect(((resultDomestic.payloadSnapshot as any)?.cliente as any)?.nome).toBe('Clínica Dermatológica Silva');

    // LatAm Export (International)
    const resultLatAm = await emitFiscalInvoiceNotification({
      clientId: 'client-latam-02',
      clientName: 'Estética Buenos Aires SRL',
      clientEmail: 'facturacion@esteticaba.ar',
      taxId: '30-71123456-7',
      amount: 89.00,
      currency: 'USD',
      planName: 'premium',
      isInternational: true,
    });

    expect(resultLatAm.success).toBe(true);
    expect(resultLatAm.payloadSnapshot).toBeDefined();
    expect((resultLatAm.payloadSnapshot as any)?.tipo).toBe('ExportacaoServico');
    expect(((resultLatAm.payloadSnapshot as any)?.servico as any)?.moeda).toBe('USD');
  });

  test('4. Endpoint Route Webhook: Deve retornar status 200 com evento payment.approved e dados do upgrade', async () => {
    const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET || process.env.EVOLUTION_WEBHOOK_SECRET || process.env.EVOLUTION_API_KEY || 'valid-mp-secret-123';
    const mockReq = new NextRequest('http://127.0.0.1:3000/api/webhooks/mercadopago', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-mp-secret': webhookSecret,
      },
      body: JSON.stringify({
        action: 'payment.created',
        status: 'approved',
        id: 'mp-pay-999',
        transaction_amount: 499,
        currency_id: 'BRL',
        metadata: {
          tier: 'premium',
          client_id: 'mock-client-123',
          email: 'usuario@exemplo.com.br',
          name: 'João Pedro',
          tax_id: '11122233344',
        },
      }),
    });

    const response = await POST(mockReq);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.event).toBe('payment.approved');
    expect(data.result.activeTier).toBe('premium');
    expect(data.result.fiscalNotificationResult.success).toBe(true);
  });
});
