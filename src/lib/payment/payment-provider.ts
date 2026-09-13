import { isExplicitTestMode } from '@/lib/runtime-mode';

export interface PaymentChargeRequest {
  customerName: string;
  phone: string;
  amount: number;
  description: string;
  expirationMinutes?: number;
}

export interface PaymentChargeResponse {
  paymentId: string;
  pixCopiaECola: string;
  qrCodeBase64?: string;
  expiresAt: string;
}

export interface IPaymentProvider {
  createPixCharge(req: PaymentChargeRequest, apiKey: string): Promise<PaymentChargeResponse>;
}

export class MercadoPagoProvider implements IPaymentProvider {
  async createPixCharge(req: PaymentChargeRequest, apiKey: string): Promise<PaymentChargeResponse> {
    if (!apiKey) throw new Error('Credencial Mercado Pago não configurada.');
    if (apiKey.startsWith('TEST-MERCADOPAGO-KEY') || apiKey === 'placeholder-key') {
      if (!isExplicitTestMode(process.env)) throw new Error('Credencial simulada proibida fora do modo de teste explícito.');
      const expMinutes = req.expirationMinutes || 30;
      const expiresAt = new Date(Date.now() + expMinutes * 60 * 1000).toISOString();
      return {
        paymentId: `mp-mock-${Date.now()}`,
        pixCopiaECola: `00020126580014BR.GOV.BCB.PIX0136mp-mock-${Date.now()}5204000053039865405${req.amount.toFixed(2)}5802BR5913Zelo AI Demo6009SAO PAULO62070503***6304ABCD`,
        qrCodeBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        expiresAt,
      };
    }

    const expMinutes = req.expirationMinutes || 30;
    const expiresAt = new Date(Date.now() + expMinutes * 60 * 1000).toISOString();
    const cleanPhone = req.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      throw new Error('Telefone válido é obrigatório para gerar uma cobrança PIX.');
    }
    const payerEmail = `lead_${cleanPhone}@zelo.ai`;

    const payload = {
      transaction_amount: Number(req.amount),
      description: req.description || 'Cobrança PIX Zelo.AI',
      payment_method_id: 'pix',
      payer: {
        email: payerEmail,
        first_name: req.customerName || 'Cliente',
      },
      date_of_expiration: expiresAt,
    };

    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': `zelo-pix-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Erro Mercado Pago (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const txData = data.point_of_interaction?.transaction_data;

    if (!txData?.qr_code) {
      throw new Error('Mercado Pago não retornou o código PIX Copia e Cola.');
    }

    return {
      paymentId: String(data.id),
      pixCopiaECola: txData.qr_code,
      qrCodeBase64: txData.qr_code_base64 || undefined,
      expiresAt: data.date_of_expiration || expiresAt,
    };
  }
}

export class AsaasProvider implements IPaymentProvider {
  async createPixCharge(req: PaymentChargeRequest, apiKey: string): Promise<PaymentChargeResponse> {
    if (!apiKey) throw new Error('Credencial Asaas não configurada.');
    if (apiKey.startsWith('TEST-ASAAS-KEY') || apiKey === 'placeholder-key') {
      if (!isExplicitTestMode(process.env)) throw new Error('Credencial simulada proibida fora do modo de teste explícito.');
      const expMinutes = req.expirationMinutes || 30;
      const expiresAt = new Date(Date.now() + expMinutes * 60 * 1000).toISOString();
      return {
        paymentId: `asaas-mock-${Date.now()}`,
        pixCopiaECola: `00020126580014BR.GOV.BCB.PIX0136asaas-mock-${Date.now()}5204000053039865405${req.amount.toFixed(2)}5802BR5913Zelo AI Demo6009SAO PAULO62070503***6304ABCD`,
        qrCodeBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        expiresAt,
      };
    }

    const expMinutes = req.expirationMinutes || 30;
    const expiresAt = new Date(Date.now() + expMinutes * 60 * 1000).toISOString();
    const dueDate = new Date().toISOString().split('T')[0];

    // 1. Criar cobrança no Asaas
    const payload = {
      billingType: 'PIX',
      value: Number(req.amount),
      dueDate,
      description: req.description || 'Cobrança PIX Zelo.AI',
    };

    const response = await fetch('https://www.asaas.com/api/v3/payments', {
      method: 'POST',
      headers: {
        'access_token': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Erro Asaas (${response.status}): ${errorText}`);
    }

    const paymentData = await response.json();
    const paymentId = paymentData.id;

    // 2. Buscar dados do QR Code e Copia e Cola PIX
    const qrResponse = await fetch(`https://www.asaas.com/api/v3/payments/${paymentId}/pixQrCode`, {
      method: 'GET',
      headers: {
        'access_token': apiKey,
        'Content-Type': 'application/json',
      },
    });

    let pixCopiaECola = paymentData.invoiceUrl || paymentId;
    let qrCodeBase64: string | undefined = undefined;
    let finalExpiration = expiresAt;

    if (qrResponse.ok) {
      const qrData = await qrResponse.json();
      pixCopiaECola = qrData.payload || pixCopiaECola;
      qrCodeBase64 = qrData.encodedImage || undefined;
      if (qrData.expirationDate) {
        finalExpiration = qrData.expirationDate;
      }
    }

    return {
      paymentId,
      pixCopiaECola,
      qrCodeBase64,
      expiresAt: finalExpiration,
    };
  }
}

export function getPaymentProvider(gatewayType: string): IPaymentProvider {
  const normalized = (gatewayType || '').toLowerCase().trim();
  switch (normalized) {
    case 'mercadopago':
      return new MercadoPagoProvider();
    case 'asaas':
      return new AsaasProvider();
    default:
      throw new Error(`Gateway de pagamento '${gatewayType}' não é suportado. Escolha 'mercadopago' ou 'asaas'.`);
  }
}
