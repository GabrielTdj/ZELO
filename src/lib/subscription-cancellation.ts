export const CDC_WITHDRAWAL_DAYS = 7;
export const DATA_AND_FISCAL_RETENTION_DAYS = 30;

export type CancellationMode = 'cdc_art49_withdrawal' | 'end_of_cycle';

export interface CancellationPolicyInput {
  activeTier: string | null | undefined;
  lastApprovedPaymentAt: string | null | undefined;
  lastApprovedAmount?: number | null;
  now?: Date;
}

export interface CancellationPolicyDecision {
  mode: CancellationMode;
  withinWithdrawalWindow: boolean;
  daysSinceLastPayment: number | null;
  penaltyAmount: 0;
  refundEligible: boolean;
  immediateAccessRevocation: boolean;
  accessUntil: string;
  dataRetentionUntil: string;
  refundAmount: number;
  summary: string;
}

export function evaluateCancellationPolicy(input: CancellationPolicyInput): CancellationPolicyDecision {
  const now = input.now ?? new Date();
  const nowMs = now.getTime();
  const msPerDay = 86_400_000;

  let lastPaymentMs: number | null = null;
  if (input.lastApprovedPaymentAt) {
    const parsed = new Date(input.lastApprovedPaymentAt).getTime();
    if (Number.isFinite(parsed) && parsed <= nowMs) {
      lastPaymentMs = parsed;
    }
  }

  const daysSinceLastPayment = lastPaymentMs === null
    ? null
    : Math.floor((nowMs - lastPaymentMs) / msPerDay);

  const withinWithdrawalWindow = daysSinceLastPayment !== null && daysSinceLastPayment <= CDC_WITHDRAWAL_DAYS;
  const refundAmount = withinWithdrawalWindow && typeof input.lastApprovedAmount === 'number' && Number.isFinite(input.lastApprovedAmount) && input.lastApprovedAmount > 0
    ? Number(input.lastApprovedAmount.toFixed(2))
    : 0;

  if (withinWithdrawalWindow) {
    const retentionUntil = new Date(nowMs + DATA_AND_FISCAL_RETENTION_DAYS * msPerDay).toISOString();
    return {
      mode: 'cdc_art49_withdrawal',
      withinWithdrawalWindow: true,
      daysSinceLastPayment,
      penaltyAmount: 0,
      refundEligible: true,
      immediateAccessRevocation: true,
      accessUntil: now.toISOString(),
      dataRetentionUntil: retentionUntil,
      refundAmount,
      summary: 'Cancelamento dentro do prazo legal de 7 dias (CDC Art. 49), sem multa e elegível a reembolso integral; dados e registros fiscais preservados por 30 dias.',
    };
  }

  let cycleEndMs = nowMs + 30 * msPerDay;
  if (lastPaymentMs !== null) {
    const elapsedCycles = Math.max(1, Math.ceil((nowMs - lastPaymentMs) / (30 * msPerDay)));
    cycleEndMs = lastPaymentMs + elapsedCycles * 30 * msPerDay;
    if (cycleEndMs <= nowMs) {
      cycleEndMs = nowMs + 30 * msPerDay;
    }
  }
  const accessUntil = new Date(cycleEndMs).toISOString();
  const dataRetentionUntil = new Date(cycleEndMs + DATA_AND_FISCAL_RETENTION_DAYS * msPerDay).toISOString();

  return {
    mode: 'end_of_cycle',
    withinWithdrawalWindow: false,
    daysSinceLastPayment,
    penaltyAmount: 0,
    refundEligible: false,
    immediateAccessRevocation: false,
    accessUntil,
    dataRetentionUntil,
    refundAmount: 0,
    summary: 'Cancelamento sem fidelidade e sem multa: renovação encerrada com acesso mantido até o fim do ciclo atual e retenção de 30 dias para dados e registros fiscais.',
  };
}
