/**
 * Fiscal Notifier Utility for Zelo.AI
 * Integrates with e-Notas / NFe.io / Focus NFE APIs to emit automatic NFS-e (Brazil)
 * and International Invoices (LatAm).
 */
import { isSafeUrl } from './security';
import { DeliveryStatus } from './delivery-result';
import { resolveTestRuntimeBoundary } from './runtime-mode';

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
  status: DeliveryStatus;
  invoiceId?: string;
  message?: string;
  provider: 'enotas' | 'nfeio' | 'mock';
  payloadSnapshot?: Record<string, unknown>;
}

export async function emitFiscalInvoiceNotification(
  payload: FiscalNotificationPayload
): Promise<FiscalResult> {
  const testBoundary = resolveTestRuntimeBoundary(process.env);
  if (testBoundary === 'isolated') {
    const simulatedSnapshot = {
      tipo: payload.isInternational ? 'ExportacaoServico' : 'NFS-e',
      cliente: {
        nome: payload.clientName,
        email: payload.clientEmail,
        cpfCnpj: payload.taxId ? '[redacted]' : 'not_provided',
      },
      servico: {
        descricao: payload.isInternational
          ? `Exportação de Serviços - Plano ${payload.planName} Zelo.AI (Isenção ISS/PIS/COFINS - LC 116/2003)`
          : `Assinatura Plano ${payload.planName} Zelo.AI - Automação IA`,
        valorTotal: payload.amount,
        moeda: payload.currency,
      },
    };
    console.log('[Fiscal Notifier - Mock Mode] Fiscal request simulated; no provider effect occurred.');
    return {
      success: false,
      status: 'simulated',
      message: 'Nota Fiscal/Invoice registrada em modo de simulação.',
      provider: 'mock',
      payloadSnapshot: simulatedSnapshot,
    };
  }
  if (testBoundary === 'unsafe') {
    return { success: false, status: 'failed', message: 'Test runtime is not network-isolated.', provider: 'mock' };
  }

  // Credentials are read only after the test boundary has either selected a
  // safe simulation or failed closed.
  const enotasApiKey = process.env.ENOTAS_API_KEY;
  const nfeioApiKey = process.env.NFEIO_API_KEY;

  // 1. NFe.io Provider Integration
  if (nfeioApiKey) {
    try {
      const companyId = process.env.NFEIO_COMPANY_ID;
      if (!companyId) return { success: false, status: 'failed', message: 'NFEIO_COMPANY_ID is not configured.', provider: 'nfeio' };
      const endpoint = `https://api.nfe.io/v1/companies/${companyId}/serviceinvoices`;
      const taxId = payload.taxId?.replace(/\D/g, '');
      const cityServiceCode = process.env.NFEIO_CITY_SERVICE_CODE;
      if (!taxId || !cityServiceCode) {
        return { success: false, status: 'failed', message: 'Tax ID and NFE.io service code are required.', provider: 'nfeio' };
      }

      const endpointCheck = isSafeUrl(endpoint);
      if (!endpointCheck.safe) {
        console.error(`[SSRF Guard] Blocked unsafe NFe.io URL: ${endpointCheck.reason}`);
        return { success: false, status: 'failed', message: `URL bloqueada por proteção SSRF: ${endpointCheck.reason}`, provider: 'nfeio' };
      }

      const isExport = payload.isInternational || (payload.currency && payload.currency !== 'BRL');
      const body = {
        cityServiceCode,
        description: isExport
          ? `Exportação de Serviços - Plano ${payload.planName} Zelo.AI (Isenção ISS/PIS/COFINS - LC 116/2003)`
          : `Assinatura Plano ${payload.planName} Zelo.AI - Automação IA`,
        servicesAmount: payload.amount,
        issRequirementType: isExport ? 'Exportation' : 'Normal',
        borrower: {
          name: payload.clientName,
          email: payload.clientEmail,
          federalTaxNumber: taxId,
          type: isExport ? 'Foreigner' : 'Undefined',
        },
        meta: {
          isInternational: isExport,
          currency: payload.currency || 'BRL',
          clientId: payload.clientId,
        },
      };

      const payloadSnapshot = {
        ...body,
        tipo: isExport ? 'ExportacaoServico' : 'NFS-e',
        cliente: {
          nome: payload.clientName,
          email: payload.clientEmail,
          cpfCnpj: '[redacted]',
        },
        servico: {
          descricao: body.description,
          valorTotal: payload.amount,
          moeda: payload.currency,
        },
      };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${nfeioApiKey}`,
          'X-NFe-ApiKey': nfeioApiKey,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('NFe.io API error response:', errorText);
        return {
          success: false,
          status: 'failed',
          message: `Falha na API da NFe.io: ${response.status}`,
          provider: 'nfeio',
          payloadSnapshot,
        };
      }

      const data = await response.json();
      const invoiceId = data.id || data.number;
      if (!invoiceId) return { success: false, status: 'failed', message: 'NFe.io response did not confirm an invoice identifier.', provider: 'nfeio', payloadSnapshot };
      return {
        success: true,
        status: 'delivered',
        invoiceId: String(invoiceId),
        message: isExport ? 'Invoice de Exportação LatAm autorizada via NFe.io.' : 'NFS-e autorizada com sucesso via NFe.io.',
        provider: 'nfeio',
        payloadSnapshot,
      };
    } catch (error) {
      console.error('Error emitting NFe.io fiscal invoice:', error);
      return {
        success: false,
        status: 'failed',
        message: error instanceof Error ? error.message : 'Erro interno na comunicação com NFe.io.',
        provider: 'nfeio',
      };
    }
  }

  // 2. e-Notas Provider Integration
  if (enotasApiKey) {
    try {
      const enotasCompanyId = process.env.ENOTAS_COMPANY_ID;
      if (!enotasCompanyId) return { success: false, status: 'failed', message: 'ENOTAS_COMPANY_ID is not configured.', provider: 'enotas' };
      const endpoint = `https://api.enotasgw.com.br/v2/empresas/${enotasCompanyId}/nfs-e`;
      const taxId = payload.taxId?.replace(/\D/g, '');
      const serviceCode = process.env.ENOTAS_SERVICE_CODE;
      if (!taxId || !serviceCode) {
        return { success: false, status: 'failed', message: 'Tax ID and e-Notas service code are required.', provider: 'enotas' };
      }

      const endpointCheck = isSafeUrl(endpoint);
      if (!endpointCheck.safe) {
        console.error(`[SSRF Guard] Blocked unsafe fiscal API URL: ${endpointCheck.reason}`);
        return { success: false, status: 'failed', message: `URL bloqueada por proteção SSRF: ${endpointCheck.reason}`, provider: 'enotas' };
      }

      const isExport = payload.isInternational || (payload.currency && payload.currency !== 'BRL');
      const body = {
        tipo: isExport ? 'ExportacaoServico' : 'NFS-e',
        cliente: {
          nome: payload.clientName,
          email: payload.clientEmail,
          cpfCnpj: taxId,
          estrangeiro: isExport,
        },
        servico: {
          descricao: isExport
            ? `Exportação de Serviços - Plano ${payload.planName} Zelo.AI (Isenção ISS/PIS/COFINS - LC 116/2003)`
            : `Assinatura Plano ${payload.planName} Zelo.AI - Automação IA`,
          valorTotal: payload.amount,
          codigoServicoMunicipal: serviceCode,
          issRetido: false,
          moeda: payload.currency || 'BRL',
        },
      };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${Buffer.from(enotasApiKey + ':').toString('base64')}`,
          apiKey: enotasApiKey,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('e-Notas API error response:', errorText);
        return {
          success: false,
          status: 'failed',
          message: `Falha na API do e-Notas: ${response.status}`,
          provider: 'enotas',
          payloadSnapshot: body,
        };
      }

      const data = await response.json();
      const invoiceId = data.nfeId || data.id || data.numero;
      if (!invoiceId) return { success: false, status: 'failed', message: 'e-Notas response did not confirm an invoice identifier.', provider: 'enotas', payloadSnapshot: body };
      return {
        success: true,
        status: 'delivered',
        invoiceId: String(invoiceId),
        message: isExport ? 'Invoice de Exportação LatAm emitida com sucesso via e-Notas.' : 'NFS-e emitida com sucesso via e-Notas.',
        provider: 'enotas',
        payloadSnapshot: body,
      };
    } catch (error) {
      console.error('Error emitting fiscal invoice:', error);
      return {
        success: false,
        status: 'failed',
        message: error instanceof Error ? error.message : 'Erro interno na comunicação fiscal.',
        provider: 'enotas',
      };
    }
  }

  // Missing real provider configuration remains fail-closed.
  return { success: false, status: 'failed', message: 'Fiscal provider is not configured.', provider: 'mock' };
}
