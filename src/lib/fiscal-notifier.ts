/**
 * Fiscal Notifier Utility for Zelo.AI
 * Integrates with e-Notas / Focus NFE APIs to emit automatic NFS-e (Brazil)
 * and International Invoices (LatAm).
 */
import { isSafeUrl } from './security';

export interface FiscalNotificationPayload {
  clientId: string;
  clientName: string;
  clientEmail: string;
  taxId?: string; // CPF / CNPJ or Foreign Tax ID (RFC/RUT)
  amount: number;
  currency: string;
  planName: string;
  isInternational?: boolean;
}

export interface FiscalResult {
  success: boolean;
  invoiceId?: string;
  message?: string;
  provider: 'enotas' | 'mock';
}

export async function emitFiscalInvoiceNotification(
  payload: FiscalNotificationPayload
): Promise<FiscalResult> {
  const enotasApiKey = process.env.ENOTAS_API_KEY;

  if (!enotasApiKey) {
    console.log(`[Fiscal Notifier - Mock Mode] Emissão de NFS-e/Invoice simulada para ${payload.clientName} (${payload.currency} ${payload.amount})`);
    return {
      success: true,
      invoiceId: `nfe_mock_${Date.now()}`,
      message: 'Nota Fiscal/Invoice registrada em modo de simulação.',
      provider: 'mock',
    };
  }

  try {
    const enotasCompanyId = process.env.ENOTAS_COMPANY_ID || 'placeholder-company-id';
    const endpoint = `https://api.enotasgw.com.br/v2/empresas/${enotasCompanyId}/nfs-e`;

    const body = {
      tipo: payload.isInternational ? 'ExportacaoServico' : 'NFS-e',
      cliente: {
        nome: payload.clientName,
        email: payload.clientEmail,
        cpfCnpj: payload.taxId || '00000000000',
      },
      servico: {
        descricao: `Assinatura Plano ${payload.planName} Zelo.AI - Automação IA`,
        valorTotal: payload.amount,
      },
    };

    const endpointCheck = isSafeUrl(endpoint);
    if (!endpointCheck.safe) {
      console.error(`[SSRF Guard] Blocked unsafe fiscal API URL: ${endpointCheck.reason}`);
      return { success: false, message: `URL bloqueada por proteção SSRF: ${endpointCheck.reason}`, provider: 'enotas' as const };
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(enotasApiKey + ':').toString('base64')}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('e-Notas API error response:', errorText);
      return {
        success: false,
        message: `Falha na API do e-Notas: ${response.status}`,
        provider: 'enotas',
      };
    }

    const data = await response.json();
    return {
      success: true,
      invoiceId: data.nfeId || data.id || `nfe_${Date.now()}`,
      message: 'NFS-e emitida com sucesso via e-Notas.',
      provider: 'enotas',
    };
  } catch (error) {
    console.error('Error emitting fiscal invoice:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Erro interno na comunicação fiscal.',
      provider: 'enotas',
    };
  }
}
