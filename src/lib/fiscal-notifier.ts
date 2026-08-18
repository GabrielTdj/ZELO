/**
 * Fiscal Notifier Utility for Zelo.AI
 * Integrates with e-Notas / NFe.io / Focus NFE APIs to emit automatic NFS-e (Brazil)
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
  provider: 'enotas' | 'nfeio' | 'mock';
  payloadSnapshot?: Record<string, unknown>;
}

export async function emitFiscalInvoiceNotification(
  payload: FiscalNotificationPayload
): Promise<FiscalResult> {
  const enotasApiKey = process.env.ENOTAS_API_KEY;
  const nfeioApiKey = process.env.NFEIO_API_KEY;

  // 1. NFe.io Provider Integration
  if (nfeioApiKey) {
    try {
      const companyId = process.env.NFEIO_COMPANY_ID || 'placeholder-company-id';
      const endpoint = `https://api.nfe.io/v1/companies/${companyId}/serviceinvoices`;

      const endpointCheck = isSafeUrl(endpoint);
      if (!endpointCheck.safe) {
        console.error(`[SSRF Guard] Blocked unsafe NFe.io URL: ${endpointCheck.reason}`);
        return { success: false, message: `URL bloqueada por proteção SSRF: ${endpointCheck.reason}`, provider: 'nfeio' };
      }

      const isExport = payload.isInternational || (payload.currency && payload.currency !== 'BRL');
      const body = {
        cityServiceCode: process.env.NFEIO_CITY_SERVICE_CODE || '0107',
        description: isExport
          ? `Exportação de Serviços - Plano ${payload.planName} Zelo.AI (Isenção ISS/PIS/COFINS - LC 116/2003)`
          : `Assinatura Plano ${payload.planName} Zelo.AI - Automação IA`,
        servicesAmount: payload.amount,
        issRequirementType: isExport ? 'Exportation' : 'Normal',
        borrower: {
          name: payload.clientName,
          email: payload.clientEmail,
          federalTaxNumber: payload.taxId ? payload.taxId.replace(/\D/g, '') : undefined,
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
          cpfCnpj: payload.taxId || '00000000000',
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
          message: `Falha na API da NFe.io: ${response.status}`,
          provider: 'nfeio',
          payloadSnapshot,
        };
      }

      const data = await response.json();
      return {
        success: true,
        invoiceId: data.id || data.number || `nfeio_${Date.now()}`,
        message: isExport ? 'Invoice de Exportação LatAm autorizada via NFe.io.' : 'NFS-e autorizada com sucesso via NFe.io.',
        provider: 'nfeio',
        payloadSnapshot,
      };
    } catch (error) {
      console.error('Error emitting NFe.io fiscal invoice:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Erro interno na comunicação com NFe.io.',
        provider: 'nfeio',
      };
    }
  }

  // 2. e-Notas Provider Integration
  if (enotasApiKey) {
    try {
      const enotasCompanyId = process.env.ENOTAS_COMPANY_ID || 'placeholder-company-id';
      const endpoint = `https://api.enotasgw.com.br/v2/empresas/${enotasCompanyId}/nfs-e`;

      const endpointCheck = isSafeUrl(endpoint);
      if (!endpointCheck.safe) {
        console.error(`[SSRF Guard] Blocked unsafe fiscal API URL: ${endpointCheck.reason}`);
        return { success: false, message: `URL bloqueada por proteção SSRF: ${endpointCheck.reason}`, provider: 'enotas' };
      }

      const isExport = payload.isInternational || (payload.currency && payload.currency !== 'BRL');
      const body = {
        tipo: isExport ? 'ExportacaoServico' : 'NFS-e',
        cliente: {
          nome: payload.clientName,
          email: payload.clientEmail,
          cpfCnpj: payload.taxId ? payload.taxId.replace(/\D/g, '') : '00000000000',
          estrangeiro: isExport,
        },
        servico: {
          descricao: isExport
            ? `Exportação de Serviços - Plano ${payload.planName} Zelo.AI (Isenção ISS/PIS/COFINS - LC 116/2003)`
            : `Assinatura Plano ${payload.planName} Zelo.AI - Automação IA`,
          valorTotal: payload.amount,
          codigoServicoMunicipal: process.env.ENOTAS_SERVICE_CODE || '0107',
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
          message: `Falha na API do e-Notas: ${response.status}`,
          provider: 'enotas',
          payloadSnapshot: body,
        };
      }

      const data = await response.json();
      return {
        success: true,
        invoiceId: data.nfeId || data.id || data.numero || `nfe_${Date.now()}`,
        message: isExport ? 'Invoice de Exportação LatAm emitida com sucesso via e-Notas.' : 'NFS-e emitida com sucesso via e-Notas.',
        provider: 'enotas',
        payloadSnapshot: body,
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

  // 3. Fallback / Mock Mode
  const simulatedSnapshot = {
    tipo: payload.isInternational ? 'ExportacaoServico' : 'NFS-e',
    cliente: {
      nome: payload.clientName,
      email: payload.clientEmail,
      cpfCnpj: payload.taxId || '00000000000',
    },
    servico: {
      descricao: payload.isInternational
        ? `Exportação de Serviços - Plano ${payload.planName} Zelo.AI (Isenção ISS/PIS/COFINS - LC 116/2003)`
        : `Assinatura Plano ${payload.planName} Zelo.AI - Automação IA`,
      valorTotal: payload.amount,
      moeda: payload.currency,
    },
  };

  console.log(`[Fiscal Notifier - Mock Mode] Emissão de NFS-e/Invoice simulada para ${payload.clientName} (${payload.currency} ${payload.amount})`);
  return {
    success: true,
    invoiceId: `nfe_mock_${Date.now()}`,
    message: 'Nota Fiscal/Invoice registrada em modo de simulação.',
    provider: 'mock',
    payloadSnapshot: simulatedSnapshot,
  };
}

