import { supabaseAdmin } from '@/lib/supabase-admin';
import { getPlanPermissions, ActiveTier } from '@/lib/plan-gates';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { emitFiscalInvoiceNotification } from '@/lib/fiscal-notifier';

export interface PaymentEventPayload {
  paymentId: string;
  clientId?: string;
  phone?: string;
  email?: string;
  name?: string;
  taxId?: string;
  amount: number;
  currency?: string;
  tier?: ActiveTier | string;
  status: 'approved' | 'rejected' | 'failed' | 'pending';
  reason?: string;
  rawPayload?: Record<string, unknown>;
}

export interface FiscalInvoiceResult {
  invoiceNumber: string;
  taxStatus: 'issued' | 'exempt' | 'pending' | 'failed';
  taxCode: string;
  isLatAmExport: boolean;
  notes: string;
}

/**
 * Regra Fiscal de Exportação (LatAm):
 * Se a transação for originada fora do Brasil (moeda != BRL ou DDI do telefone != +55),
 * classifica a nota fiscal como Exportação de Serviços (Isenção de ISS/PIS/COFINS).
 */
export function isLatAmExport(currency?: string, phone?: string): boolean {
  const normCurrency = (currency || 'BRL').trim().toUpperCase();
  if (normCurrency !== 'BRL') {
    return true;
  }

  if (phone) {
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length >= 8 && !cleanPhone.startsWith('55')) {
      return true;
    }
  }

  return false;
}

/**
 * Emite/Regista nota fiscal eletrônica com regra fiscal LatAm.
 */
export function generateFiscalInvoice(
  amount: number,
  currency: string = 'BRL',
  phone?: string
): FiscalInvoiceResult {
  const exportLatAm = isLatAmExport(currency, phone);
  const timestamp = Date.now().toString(36).toUpperCase();

  if (exportLatAm) {
    return {
      invoiceNumber: `NFE-EXP-${timestamp}`,
      taxStatus: 'exempt',
      taxCode: 'EXPO-SERV-LATAM',
      isLatAmExport: true,
      notes: 'Exportação de Serviços (Isenção de ISS/PIS/COFINS - Lei Complementar 116/2003)',
    };
  }

  return {
    invoiceNumber: `NFE-BR-${timestamp}`,
    taxStatus: 'issued',
    taxCode: '001-NACIONAL',
    isLatAmExport: false,
    notes: 'Nota Fiscal Eletrônica de Serviços (Prestação Nacional - ISS Retido/Devido)',
  };
}

/**
 * 1. Processamento de Webhook Mercado Pago: payment.approved
 * Atualiza o plan_tier do cliente no Supabase, libera as permissões (getPlanPermissions)
 * e gera o registro fiscal de faturamento.
 */
export async function processPaymentApproved(payload: PaymentEventPayload) {
  const targetTier = (payload.tier || 'intermediate') as ActiveTier;
  const currency = payload.currency || 'BRL';
  const allowedTiers = new Set<ActiveTier | string>(['basic', 'intermediate', 'premium', 'growth_media_ads']);
  if (!payload.clientId || !allowedTiers.has(targetTier)) throw new Error('Payment event has no authorized client or plan.');
  if (!Number.isFinite(payload.amount) || payload.amount <= 0) throw new Error('Payment amount is invalid.');
  const clientId = payload.clientId;
  const { data: existingClient, error: existingClientError } = await supabaseAdmin
    .from('clients')
    .select('id, name, slug')
    .eq('id', clientId)
    .maybeSingle();
  if (existingClientError || !existingClient) throw new Error('Authorized payment client was not found.');

  // Emissão de Nota Fiscal conforme Regra Fiscal LatAm
  const fiscalInvoice = generateFiscalInvoice(payload.amount, currency, payload.phone);

  // Notificar provedor de emissão de NF-e (eNotas / NFe.io / Mock)
  const fiscalNotificationResult = await emitFiscalInvoiceNotification({
    clientId,
    clientName: payload.name || existingClient.name,
    clientEmail: payload.email || '',
    taxId: payload.taxId,
    amount: payload.amount,
    currency,
    planName: targetTier,
    isInternational: fiscalInvoice.isLatAmExport,
  });

  // Atualizar cliente no Supabase
  const { data: updatedClient, error: updateErr } = (await supabaseAdmin
    .from('clients')
    .update({
      active_tier: targetTier,
      payment_gateway: 'mercadopago',
    } as any)
    .eq('id', clientId)
    .select('*')
    .maybeSingle()) as any;

  if (updateErr) {
    throw new Error(`Failed to update client subscription: ${String(updateErr)}`);
  }

  // Liberar permissões
  const permissions = getPlanPermissions((updatedClient || { active_tier: targetTier }) as any);

  // Registrar auditoria financeira e fiscal em financial_audits
  const { data: audit, error: auditErr } = (await supabaseAdmin
    .from('financial_audits')
    .insert({
      client_id: clientId,
      event_type: 'payment_success',
      amount: payload.amount,
      currency: currency,
      invoice_number: fiscalNotificationResult.status === 'delivered' ? (fiscalNotificationResult.invoiceId || fiscalInvoice.invoiceNumber) : null,
      tax_status: fiscalNotificationResult.status === 'delivered' ? fiscalInvoice.taxStatus : 'pending',
      dunning_stage: 0,
    } as any)
    .select('*')
    .maybeSingle()) as any;

  if (auditErr) {
    throw new Error(`Failed to write financial audit: ${String(auditErr)}`);
  }

  // Notificar cliente via WhatsApp se telefone disponível
  if (payload.phone) {
    await sendWhatsAppText(
      payload.phone,
      `🎉 *Pagamento Aprovado!* Seu plano *${targetTier.toUpperCase()}* foi ativado no Zelo.AI.\n\n${fiscalNotificationResult.status === 'delivered' ? `Nota Fiscal: ${fiscalNotificationResult.invoiceId || fiscalInvoice.invoiceNumber}` : 'Emissão fiscal: pendente de confirmação do provedor.'}\nCota Mensal: ${permissions.monthlyMessageQuota} mensagens.`,
      existingClient.slug
    );
  }

  return {
    success: true,
    clientId,
    activeTier: targetTier,
    permissions,
    fiscalInvoice,
    fiscalNotificationResult,
    auditRecord: audit,
  };
}

/**
 * 3. Inadimplência & Dunning: payment.failed
 * Envia aviso de cobrança amigável via WhatsApp e atualiza dunning_stage.
 */
export async function processPaymentFailed(payload: PaymentEventPayload) {
  if (!payload.clientId) throw new Error('Payment failure has no authorized client.');
  if (!Number.isFinite(payload.amount) || payload.amount <= 0) throw new Error('Payment amount is invalid.');
  const clientId = payload.clientId;
  const { data: existingClient, error: existingClientError } = await supabaseAdmin
    .from('clients')
    .select('id, slug')
    .eq('id', clientId)
    .maybeSingle();
  if (existingClientError || !existingClient) throw new Error('Authorized payment client was not found.');

  // Buscar auditorias anteriores para determinar o dunning_stage atual
  const { data: previousAudits } = (await supabaseAdmin
    .from('financial_audits')
    .select('dunning_stage')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
    .limit(1)) as any;

  const lastStage = previousAudits?.[0]?.dunning_stage ?? 0;
  const currentStage = lastStage + 1;

  // Registrar falha em financial_audits
  const { data: audit, error: auditErr } = (await supabaseAdmin
    .from('financial_audits')
    .insert({
      client_id: clientId,
      event_type: 'payment_failed',
      amount: payload.amount,
      currency: payload.currency || 'BRL',
      tax_status: 'pending',
      dunning_stage: currentStage,
    } as any)
    .select('*')
    .maybeSingle()) as any;

  if (auditErr) {
    throw new Error(`Failed to write failed-payment audit: ${String(auditErr)}`);
  }

  // Enviar aviso amigável via WhatsApp
  if (payload.phone) {
    await sendWhatsAppText(
      payload.phone,
      `⚠️ *Aviso de Renovação Zelo.AI*\n\nIdentificamos uma falha ao tentar processar o pagamento da sua assinatura (R$ ${payload.amount.toFixed(2)}).\n\nPor favor, acesse o painel para atualizar a forma de pagamento e evitar o downgrade da sua conta em até 3 dias.`,
      existingClient.slug
    );
  }

  // Verificar se ultrapassou a janela de 3 dias para downgrade gracioso
  const downgradeResult = await checkAndApplyGracefulDowngrade(clientId, payload.phone || '');

  return {
    success: true,
    clientId,
    dunningStage: currentStage,
    auditRecord: audit,
    downgraded: downgradeResult.downgraded,
  };
}

/**
 * 3. Regra dos 3 Dias: Downgrade Gracioso
 * Se a inadimplência persistir por mais de 3 dias (72 horas) sem pagamento aprovado,
 * efetua o downgrade gracioso para o plano básico com 300 mensagens mensais.
 */
export async function checkAndApplyGracefulDowngrade(clientId: string, phone?: string) {
  // Buscar último payment_failed
  const { data: failedAudits } = (await supabaseAdmin
    .from('financial_audits')
    .select('*')
    .eq('client_id', clientId)
    .eq('event_type', 'payment_failed')
    .order('created_at', { ascending: false })
    .limit(1)) as any;

  const lastFailed = failedAudits?.[0];
  if (!lastFailed) {
    return { downgraded: false, reason: 'Nenhuma falha de pagamento registrada.' };
  }

  // Buscar se houve payment_success posterior
  const { data: successAudits } = (await supabaseAdmin
    .from('financial_audits')
    .select('*')
    .eq('client_id', clientId)
    .eq('event_type', 'payment_success')
    .gt('created_at', lastFailed.created_at)
    .limit(1)) as any;

  if (successAudits && successAudits.length > 0) {
    return { downgraded: false, reason: 'Pagamento já regularizado.' };
  }

  const failedTime = new Date(lastFailed.created_at).getTime();
  const now = Date.now();
  const hoursElapsed = (now - failedTime) / (1000 * 60 * 60);

  // Se já se passaram mais de 72 horas (3 dias)
  if (hoursElapsed >= 72) {
    const { data: client } = (await supabaseAdmin
      .from('clients')
      .select('*')
      .eq('id', clientId)
      .maybeSingle()) as any;

    if (client && client.active_tier !== 'basic') {
      // Downgrade gracioso para basic
      await supabaseAdmin
        .from('clients')
        .update({
          active_tier: 'basic',
        } as any)
        .eq('id', clientId);

      // Registrar downgrade gracioso na auditoria
      await supabaseAdmin
        .from('financial_audits')
        .insert({
          client_id: clientId,
          event_type: 'downgrade_graceful',
          amount: 0,
          currency: client.currency_code || 'BRL',
          tax_status: 'exempt',
          dunning_stage: lastFailed.dunning_stage || 3,
        } as any);

      // Executar análise de churn automática
      await analyzeChurnAndRetentionRisk(clientId);

      // Avisar via WhatsApp
      if (phone) {
        await sendWhatsAppText(
          phone,
          `🔻 *Downgrade Efetuado*\n\nComo o pagamento não foi regularizado após 3 dias, sua conta Zelo.AI foi alterada temporariamente para o plano *Básico* (300 msgs/mês).\n\nAcesse o painel a qualquer momento para reativar seu plano Premium ou Intermediário.`,
          client.slug
        );
      }

      return { downgraded: true, hoursElapsed, activeTier: 'basic' };
    }
  }

  return { downgraded: false, hoursElapsed, remainingHours: Math.max(0, 72 - hoursElapsed) };
}

/**
 * Loop de Aprendizado Contínuo:
 * Analisa padrões de cancelamento (churn) e atrasos de pagamento.
 * Registra sugestões de planos de retenção automaticamente.
 */
export async function analyzeChurnAndRetentionRisk(clientId: string) {
  const { data: audits, error: auditsError } = await supabaseAdmin
    .from('financial_audits')
    .select('*')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
    .limit(10);

  if (auditsError) {
    throw new Error('Financial audit history is unavailable.');
  }

  const failures = (audits || []).filter((a: { event_type?: string }) => a.event_type === 'payment_failed');
  const downgrades = (audits || []).filter((a: { event_type?: string }) => a.event_type === 'downgrade_graceful');

  let churnRiskScore = 20; // Base risk
  let primaryReason = 'Sem histórico grave de inadimplência';
  let retentionPlan = 'Manter oferta de renovação anual com 10% OFF';

  if (downgrades.length > 0 || failures.length >= 2) {
    churnRiskScore = 85;
    primaryReason = 'Recorrência de falha no cartão e downgrade gracioso aplicado';
    retentionPlan = 'Oferecer migração para PIX Recorrente mensal com 15% de desconto e suporte prioritário via WhatsApp';
  } else if (failures.length === 1) {
    churnRiskScore = 50;
    primaryReason = 'Primeira falha no pagamento da assinatura';
    retentionPlan = 'Enviar lembrete amigável + Link direto de atualização de cartão com 1 clique';
  }

  return {
    clientId,
    churnRiskScore,
    primaryReason,
    retentionPlan,
    analyzedAt: new Date().toISOString(),
  };
}
