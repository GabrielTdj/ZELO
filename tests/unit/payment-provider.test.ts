import { test, expect } from '@playwright/test';
import {
  MercadoPagoProvider,
  AsaasProvider,
  getPaymentProvider,
  PaymentChargeRequest,
} from '../../src/lib/payment/payment-provider';

test.describe('PIX Payment Providers Unit Test Suite (Mercado Pago & Asaas)', () => {
  const req: PaymentChargeRequest = {
    customerName: 'Carlos Gómez',
    phone: '+5511999991111',
    amount: 150.0,
    description: 'Consulta Médica Dermatologia',
    expirationMinutes: 30,
  };

  test('should instantiate correct provider via getPaymentProvider factory', () => {
    const mp = getPaymentProvider('mercadopago');
    expect(mp).toBeInstanceOf(MercadoPagoProvider);

    const asaas = getPaymentProvider('asaas');
    expect(asaas).toBeInstanceOf(AsaasProvider);

    const mpUpper = getPaymentProvider('MERCADOPAGO');
    expect(mpUpper).toBeInstanceOf(MercadoPagoProvider);

    expect(() => getPaymentProvider('stripe')).toThrow(
      "Gateway de pagamento 'stripe' não é suportado."
    );
  });

  test('should generate PIX charge with MercadoPagoProvider in mock/test mode', async () => {
    const provider = new MercadoPagoProvider();
    const res = await provider.createPixCharge(req, 'TEST-MERCADOPAGO-KEY');

    expect(res.paymentId).toContain('mp-mock-');
    expect(res.pixCopiaECola).toContain('BR.GOV.BCB.PIX');
    expect(res.pixCopiaECola).toContain('150.00');
    expect(res.qrCodeBase64).toBeDefined();
    expect(res.expiresAt).toBeDefined();
  });

  test('should generate PIX charge with AsaasProvider in mock/test mode', async () => {
    const provider = new AsaasProvider();
    const res = await provider.createPixCharge(req, 'TEST-ASAAS-KEY');

    expect(res.paymentId).toContain('asaas-mock-');
    expect(res.pixCopiaECola).toContain('BR.GOV.BCB.PIX');
    expect(res.pixCopiaECola).toContain('150.00');
    expect(res.qrCodeBase64).toBeDefined();
    expect(res.expiresAt).toBeDefined();
  });

  test('should fail closed when provider credentials are missing', async () => {
    await expect(new MercadoPagoProvider().createPixCharge(req, '')).rejects.toThrow('não configurada');
    await expect(new AsaasProvider().createPixCharge(req, '')).rejects.toThrow('não configurada');
  });

  test('should parse real Mercado Pago API HTTP response', async () => {
    const originalFetch = globalThis.fetch;
    try {
      const mockMpResponse = {
        id: 123456789,
        date_of_expiration: '2026-07-30T15:00:00.000-03:00',
        point_of_interaction: {
          transaction_data: {
            qr_code: '00020126580014BR.GOV.BCB.PIX0136mp-test-qr-code',
            qr_code_base64: 'mock_base64_string',
          },
        },
      };

      globalThis.fetch = async () =>
        ({
          ok: true,
          status: 200,
          json: async () => mockMpResponse,
          text: async () => JSON.stringify(mockMpResponse),
        } as Response);

      const provider = new MercadoPagoProvider();
      const res = await provider.createPixCharge(req, 'APP_USR-real-token-key');

      expect(res.paymentId).toBe('123456789');
      expect(res.pixCopiaECola).toBe('00020126580014BR.GOV.BCB.PIX0136mp-test-qr-code');
      expect(res.qrCodeBase64).toBe('mock_base64_string');
      expect(res.expiresAt).toBe('2026-07-30T15:00:00.000-03:00');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('should parse real Asaas API HTTP response', async () => {
    const originalFetch = globalThis.fetch;
    try {
      const mockAsaasPayment = { id: 'pay_987654321', invoiceUrl: 'https://asaas.com/i/987654321' };
      const mockAsaasQr = {
        payload: '00020126580014BR.GOV.BCB.PIX0136asaas-test-qr-code',
        encodedImage: 'asaas_mock_base64',
        expirationDate: '2026-07-30T16:00:00.000Z',
      };

      let callCount = 0;
      globalThis.fetch = async () => {
        callCount++;
        const body = callCount === 1 ? mockAsaasPayment : mockAsaasQr;
        return {
          ok: true,
          status: 200,
          json: async () => body,
          text: async () => JSON.stringify(body),
        } as Response;
      };

      const provider = new AsaasProvider();
      const res = await provider.createPixCharge(req, '$aact_real_asaas_key');

      expect(res.paymentId).toBe('pay_987654321');
      expect(res.pixCopiaECola).toBe('00020126580014BR.GOV.BCB.PIX0136asaas-test-qr-code');
      expect(res.qrCodeBase64).toBe('asaas_mock_base64');
      expect(res.expiresAt).toBe('2026-07-30T16:00:00.000Z');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
