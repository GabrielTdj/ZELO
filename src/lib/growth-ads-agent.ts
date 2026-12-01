import { supabaseAdmin } from '@/lib/supabase-admin';
import { sanitizePromptInput } from '@/lib/security';
import { CalendarEvent, ChatSession, ChatSessionState } from '@/types/database.types';
import { ExternalAdNetworkMetrics, fetchExternalAdNetworkMetrics } from '@/lib/ads-metrics-adapter';

export interface FunnelConversionRates {
  impressions_to_clicks: number | null;
  clicks_to_captured: number | null;
  captured_to_qualified: number;
  qualified_to_scheduled: number;
  overall_conversion: number;
  evidence: 'observed_database_counts';
  details: {
    impressions: number | null;
    clicks: number | null;
    captured_leads: number;
    qualified_leads: number;
    scheduled_bookings: number;
  };
}

export interface FunnelBottleneck {
  stage: string;
  rate: number;
  threshold: number;
  issue: string;
  recommended_action: string;
}

export interface TopPerformingUtm {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  captured_leads: number;
  scheduled_bookings: number;
  conversion_rate: number;
  estimated_cpl: number | null;
}

export interface NewAdCopies {
  positioning: string;
  roi_comparison: { zelo_cost: string; agency_cost: string; savings_percentage: string };
  evidence_status: 'simulated';
  headlines: string[];
  descriptions: string[];
  hooks_used: string[];
  keywords_used: string[];
}

export interface BudgetRecommendation {
  channel: string;
  current_share: string;
  target_ideal_share: string;
  recommended_share: string;
  adjustment_velocity: string;
  efficiency_score: number;
  rationale: string;
}

export interface GrowthAdsAnalysisResult {
  success: boolean;
  timestamp: string;
  client_id: string;
  conversion_rates: FunnelConversionRates;
  funnel_bottlenecks: FunnelBottleneck[];
  top_performing_utms: TopPerformingUtm[];
  new_ad_copies: NewAdCopies;
  budget_allocation_recommendations: BudgetRecommendation[];
  learning_registered: boolean;
  external_metrics?: {
    meta_ads: ExternalAdNetworkMetrics;
    google_ads: ExternalAdNetworkMetrics;
  };
}

export interface BayesianEfficiencyResult {
  eta_c: number;
  phi_N: number;
  pacing_blocked: boolean;
  rationale?: string;
}

export interface PacingBoundaryResult {
  recommended_share: number;
  pacing_applied: boolean;
  locked_by_timer: boolean;
  rationale: string;
}

export function calculateBayesianEfficiency(
  leadsCaptured: number,
  qualificationRate: number,
  bookingRate: number,
  cpl: number,
  cplVariance: number,
  ltvValue: number,
): BayesianEfficiencyResult {
  const sample = Number.isFinite(leadsCaptured) ? Math.max(leadsCaptured, 0) : 0;
  if (sample < 10) {
    return { eta_c: 0, phi_N: 0, pacing_blocked: true, rationale: `Amostra reduzida (Nc=${sample} < 10 leads). Ajuste de pacing bloqueado para evitar ruído estatístico.` };
  }
  if (![qualificationRate, bookingRate, cpl, cplVariance, ltvValue].every(Number.isFinite) || cpl <= 0 || ltvValue <= 0 || cplVariance < 0) {
    return { eta_c: 0, phi_N: 0, pacing_blocked: true, rationale: 'Métricas financeiras observadas são obrigatórias; valores ausentes não recebem fallback.' };
  }
  const phiN = 1 - Math.exp(-sample / 30);
  const normalizedQualification = qualificationRate > 1 ? qualificationRate / 100 : qualificationRate;
  const normalizedBooking = bookingRate > 1 ? bookingRate / 100 : bookingRate;
  const eta = (normalizedBooking * ltvValue * normalizedQualification * normalizedQualification) / (cpl * (1 + cplVariance)) * phiN;
  return { eta_c: Math.round(eta * 1000) / 1000, phi_N: Math.round(phiN * 1000) / 1000, pacing_blocked: false };
}

export function calculateSigmoidalTargetShare(currentShare: number, etaC: number, meanEta: number, pacingBlocked = false): number {
  if (pacingBlocked || meanEta <= 0) return currentShare;
  return Math.round(currentShare * (1 + 0.15 * Math.tanh((etaC - meanEta) / meanEta)) * 10) / 10;
}

export function applyPacingAndBoundaries(currentShare: number, targetShare: number, lastAdjustmentAt: string | null): PacingBoundaryResult {
  const safeCurrent = Math.max(currentShare || 0, 0);
  if (lastAdjustmentAt) {
    const hoursElapsed = (Date.now() - new Date(lastAdjustmentAt).getTime()) / 3_600_000;
    if (Number.isFinite(hoursElapsed) && hoursElapsed < 48) {
      return { recommended_share: safeCurrent, pacing_applied: false, locked_by_timer: true, rationale: `Trava de 48h ativa: decorridas apenas ${hoursElapsed.toFixed(1)}h do período mínimo de 48h. Orçamento mantido em ${safeCurrent}%.` };
    }
  }
  const maximumDelta = safeCurrent * 0.15;
  const rawDelta = targetShare - safeCurrent;
  const pacedShare = safeCurrent + Math.sign(rawDelta) * Math.min(Math.abs(rawDelta), maximumDelta);
  const finalShare = Math.round(Math.min(Math.max(pacedShare, 10), 60) * 10) / 10;
  const changed = Math.abs(finalShare - safeCurrent) > 0.001;
  const delta = Math.round((finalShare - safeCurrent) * 10) / 10;
  return {
    recommended_share: finalShare,
    pacing_applied: changed,
    locked_by_timer: false,
    rationale: changed ? `Reajuste de ${delta >= 0 ? '+' : ''}${delta}% calculado com limite de 15%, piso 10% e teto 60%.` : `Alocação mantida em ${finalShare}%.`,
  };
}

function percentage(numerator: number, denominator: number): number {
  return denominator > 0 ? Math.round((numerator / denominator) * 1000) / 10 : 0;
}

export async function runGrowthAdsFunnelAgent(clientId: string): Promise<GrowthAdsAnalysisResult> {
  const safeClientId = sanitizePromptInput(clientId);
  if (!safeClientId || safeClientId !== clientId) throw new Error('Client ID inválido.');

  const { data: client, error: clientError } = await supabaseAdmin.from('clients').select('id, brand_identity').eq('id', safeClientId).maybeSingle();
  if (clientError || !client) throw new Error('Cliente não encontrado.');
  const brandIdentity = (client.brand_identity && typeof client.brand_identity === 'object'
    ? client.brand_identity
    : {}) as Record<string, unknown>;
  const externalMetrics = await fetchExternalAdNetworkMetrics({
    metaAdAccountId: typeof brandIdentity.meta_ad_account_id === 'string' ? brandIdentity.meta_ad_account_id : null,
    googleCustomerId: typeof brandIdentity.google_ads_customer_id === 'string' ? brandIdentity.google_ads_customer_id : null,
  });
  const totalExternalImpressions = (externalMetrics.meta_ads.impressions ?? 0) + (externalMetrics.google_ads.impressions ?? 0);
  const totalExternalClicks = (externalMetrics.meta_ads.clicks ?? 0) + (externalMetrics.google_ads.clicks ?? 0);
  const hasExternalImpressions = externalMetrics.meta_ads.status === 'available' || externalMetrics.google_ads.status === 'available';
  const [{ data: sessions, error: sessionsError }, { data: events, error: eventsError }] = await Promise.all([
    supabaseAdmin.from('chat_sessions').select('*').eq('client_id', safeClientId),
    supabaseAdmin.from('calendar_events').select('*').eq('client_id', safeClientId),
  ]);
  if (sessionsError || eventsError) throw new Error('Falha ao consultar métricas do funil.');

  const allSessions = (sessions || []) as ChatSession[];
  const allEvents = (events || []) as CalendarEvent[];
  const qualified = allSessions.filter((session) => {
    const status = ((session.state as unknown as ChatSessionState) || {}).status;
    return status === 'scheduling' || status === 'confirming' || status === 'completed';
  }).length;
  const scheduled = allEvents.filter((event) => event.status === 'scheduled').length;
  const qualificationRate = percentage(qualified, allSessions.length);
  const bookingRate = percentage(scheduled, qualified);
  const overallRate = percentage(scheduled, allSessions.length);

  const bottlenecks: FunnelBottleneck[] = [];
  if (allSessions.length >= 10 && qualificationRate < 40) {
    bottlenecks.push({ stage: 'Qualificação', rate: qualificationRate, threshold: 40, issue: 'A taxa observada ficou abaixo do limiar configurado.', recommended_action: 'Revisar a amostra e as perguntas com um operador antes de mudar o fluxo.' });
  }
  if (qualified >= 10 && bookingRate < 20) {
    bottlenecks.push({ stage: 'Solicitação confirmada', rate: bookingRate, threshold: 20, issue: 'A taxa observada ficou abaixo do limiar configurado.', recommended_action: 'Revisar disponibilidade, conflitos e confirmação humana antes de alterar a política.' });
  }

  const byUtm = new Map<string, { source: string; medium: string; campaign: string; captured: number; booked: number }>();
  for (const session of allSessions) {
    if (!session.utm_source && !session.utm_campaign) continue;
    const source = session.utm_source || 'unknown';
    const medium = session.utm_medium || 'unknown';
    const campaign = session.utm_campaign || 'unknown';
    const key = `${source}|${medium}|${campaign}`;
    const row = byUtm.get(key) || { source, medium, campaign, captured: 0, booked: 0 };
    row.captured += 1;
    if (allEvents.some((event) => event.status === 'scheduled' && event.lead_phone === session.lead_phone)) row.booked += 1;
    byUtm.set(key, row);
  }

  return {
    success: true,
    timestamp: new Date().toISOString(),
    client_id: safeClientId,
    conversion_rates: {
      impressions_to_clicks: hasExternalImpressions && totalExternalImpressions > 0 ? percentage(totalExternalClicks, totalExternalImpressions) : null,
      clicks_to_captured: hasExternalImpressions && totalExternalClicks > 0 ? percentage(allSessions.length, totalExternalClicks) : null,
      captured_to_qualified: qualificationRate,
      qualified_to_scheduled: bookingRate,
      overall_conversion: overallRate,
      evidence: 'observed_database_counts',
      details: {
        impressions: hasExternalImpressions ? totalExternalImpressions : null,
        clicks: hasExternalImpressions ? totalExternalClicks : null,
        captured_leads: allSessions.length,
        qualified_leads: qualified,
        scheduled_bookings: scheduled,
      },
    },
    funnel_bottlenecks: bottlenecks,
    top_performing_utms: [...byUtm.values()].map((row) => ({
      utm_source: row.source,
      utm_medium: row.medium,
      utm_campaign: row.campaign,
      captured_leads: row.captured,
      scheduled_bookings: row.booked,
      conversion_rate: percentage(row.booked, row.captured),
      estimated_cpl: null,
    })),
    new_ad_copies: {
      positioning: 'Da conversa à próxima ação revisada',
      roi_comparison: { zelo_cost: 'not_calculated', agency_cost: 'not_calculated', savings_percentage: 'not_calculated' },
      evidence_status: 'simulated',
      headlines: ['Organize o primeiro contato', 'Leve solicitações para revisão', 'Converse com contexto'],
      descriptions: ['Receba solicitações, registre o contexto e encaminhe a próxima ação para a equipe.', 'Consulte serviços e disponibilidade antes de confirmar qualquer agendamento.'],
      hooks_used: [],
      keywords_used: [],
    },
    budget_allocation_recommendations: [],
    learning_registered: false,
    external_metrics: externalMetrics,
  };
}
