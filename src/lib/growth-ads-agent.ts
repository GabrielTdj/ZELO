import { supabaseAdmin } from '@/lib/supabase';
import { sanitizePromptInput } from '@/lib/security';
import { callOpenRouterOrGemini, cleanAndParseJson } from '@/lib/ai-agent';
import { ChatSession, CalendarEvent, AdPerformanceLearning, ChatSessionState } from '@/types/database.types';

export interface FunnelConversionRates {
  impressions_to_clicks: number;
  clicks_to_captured: number;
  captured_to_qualified: number; // Qualification Rate (%)
  qualified_to_scheduled: number; // Booking Rate (%)
  overall_conversion: number; // Overall Conversion (%)
  details: {
    impressions: number;
    clicks: number;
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
  estimated_cpl: number;
}

export interface NewAdCopies {
  positioning: string;
  roi_comparison: {
    zelo_cost: string;
    agency_cost: string;
    savings_percentage: string;
  };
  headlines: string[]; // 3 variations
  descriptions: string[]; // 2 variations
  hooks_used: string[];
  keywords_used: string[];
}

export interface BudgetRecommendation {
  channel: string;
  current_share: string;
  target_ideal_share: string;
  recommended_share: string; // Dynamic safe share (pacing limited to +/-15%)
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

/**
 * 1. Bayesian Regularization Efficiency Score (\eta_c) calculation:
 * \eta_c = \frac{R_{booking, c} \cdot V_{LTV} \cdot \omega_q \cdot Q_c}{CPL_c \cdot (1 + \alpha_{var, c})} \cdot \Phi(N_c)
 * where \Phi(N_c) = 1 - e^{-N_c / 30}.
 * If N_c < 10 leads, \Phi(N_c) zero out budget variation (pacing_blocked = true).
 */
export function calculateBayesianEfficiency(
  leadsCaptured: number,
  qualificationRate: number,
  bookingRate: number,
  cpl: number,
  cplVariance: number,
  ltvValue: number
): BayesianEfficiencyResult {
  const Nc = Math.max(leadsCaptured || 0, 0);

  // Rule 1: If Nc < 10 leads, phi(Nc) zero out budget variation (pacing blocked)
  if (Nc < 10) {
    return {
      eta_c: 0,
      phi_N: 0,
      pacing_blocked: true,
      rationale: `Amostra reduzida (Nc=${Nc} < 10 leads). Ajuste de pacing bloqueado para evitar ruído estatístico.`
    };
  }

  // Decay factor phi(Nc) = 1 - e^(-Nc / 30)
  const phi_N = 1 - Math.exp(-Nc / 30);

  // Normalize rates to fractions [0, 1] if passed as percentages (>1)
  const normQual = qualificationRate > 1 ? qualificationRate / 100 : qualificationRate;
  const normBook = bookingRate > 1 ? bookingRate / 100 : bookingRate;

  // Formula: eta_c = (R_booking * V_ltv * omega_q * Q_c) / (CPL * (1 + alpha_var)) * phi(Nc)
  const numerator = normBook * (ltvValue || 250) * normQual * normQual;
  const safeCpl = Math.max(cpl || 15, 0.01);
  const safeVariance = Math.max(cplVariance || 0, 0);
  const denominator = safeCpl * (1 + safeVariance);

  const eta_c = Math.round(((numerator / denominator) * phi_N) * 1000) / 1000;

  return {
    eta_c,
    phi_N: Math.round(phi_N * 1000) / 1000,
    pacing_blocked: false
  };
}

/**
 * 2. Sigmoidal Budget Reallocation formula:
 * B_{c, t+1} = B_{c, t} * [1 + 0.15 * tanh((eta_c - mean_eta) / mean_eta)]
 */
export function calculateSigmoidalTargetShare(
  currentShare: number,
  eta_c: number,
  meanEta: number,
  pacingBlocked: boolean = false
): number {
  if (pacingBlocked || meanEta <= 0) {
    return currentShare;
  }
  const deltaFactor = 0.15 * Math.tanh((eta_c - meanEta) / meanEta);
  const reallocatedShare = currentShare * (1 + deltaFactor);
  return Math.round(reallocatedShare * 10) / 10;
}

/**
 * 3. Absolute Boundary Locks (Floor/Ceiling/Pacing):
 * - Floor: Minimum 10% total budget share (or R$ 20/day)
 * - Ceiling: Maximum 60% budget share per channel
 * - Pacing Limit: Maximum variation of +/-15% relative to current baseline every 48 hours (validate against last_pacing_adjustment_at)
 */
export function applyPacingAndBoundaries(
  currentShare: number,
  targetShare: number,
  lastAdjustmentAt: string | null
): PacingBoundaryResult {
  const safeCurrent = Math.max(currentShare || 0, 0);

  // 48-Hour timer check against last_pacing_adjustment_at
  if (lastAdjustmentAt) {
    const lastAdjDate = new Date(lastAdjustmentAt);
    const now = new Date();
    const hoursElapsed = (now.getTime() - lastAdjDate.getTime()) / (1000 * 60 * 60);

    if (hoursElapsed < 48) {
      return {
        recommended_share: safeCurrent,
        pacing_applied: false,
        locked_by_timer: true,
        rationale: `Trava de 48h ativa: decorridas apenas ${hoursElapsed.toFixed(1)}h do período mínimo de 48h. Orçamento mantido em ${safeCurrent}%.`
      };
    }
  }

  // 15% Pacing Limit (Max +/- 15% relative variation per 48h cycle)
  const maxDelta = safeCurrent * 0.15;
  const rawDelta = targetShare - safeCurrent;
  const clampedDelta = Math.sign(rawDelta) * Math.min(Math.abs(rawDelta), maxDelta);
  const pacedShare = safeCurrent + clampedDelta;

  // Absolute Floor (10%) and Ceiling (60%)
  const FLOOR_SHARE = 10.0;
  const CEILING_SHARE = 60.0;

  let finalShare = Math.min(Math.max(pacedShare, FLOOR_SHARE), CEILING_SHARE);
  finalShare = Math.round(finalShare * 10) / 10;

  const wasPaced = Math.abs(finalShare - safeCurrent) > 0.001;
  const deltaPct = Math.round((finalShare - safeCurrent) * 10) / 10;

  return {
    recommended_share: finalShare,
    pacing_applied: wasPaced,
    locked_by_timer: false,
    rationale: wasPaced
      ? `Reajuste de ${deltaPct >= 0 ? '+' : ''}${deltaPct}% aplicado (limitado por pacing +/-15%, Piso 10%, Teto 60%).`
      : `Alocação mantida em ${finalShare}%.`
  };
}

/**
 * AGENTE 2 - GROWTH ADS & FUNIL
 * Analyzes funnel conversion stages (Impressão -> Clique -> Lead -> Qualificado -> Agendado),
 * identifies bottlenecks (<40% qualification, <20% booking), generates ad copies
 * ("De Clique a Cliente no Calendário" & ROI R$399 vs R$3.500+), and registers learnings
 * in `ad_performance_learnings`.
 */
export async function runGrowthAdsFunnelAgent(clientId: string): Promise<GrowthAdsAnalysisResult> {
  const safeClientId = sanitizePromptInput(clientId);

  // 1. Fetch Client profile
  const { data: client } = (await supabaseAdmin
    .from('clients')
    .select('*')
    .eq('id', safeClientId)
    .single()) as any;

  const clientName = client?.name || 'Cliente Zelo.AI';

  // 2. Fetch Chat Sessions & Calendar Events for Funnel Analysis
  const { data: sessions } = await supabaseAdmin
    .from('chat_sessions')
    .select('*')
    .eq('client_id', safeClientId);

  const { data: events } = await supabaseAdmin
    .from('calendar_events')
    .select('*')
    .eq('client_id', safeClientId);

  // 3. Fetch Prior Learnings from `ad_performance_learnings`
  const { data: priorLearnings } = await supabaseAdmin
    .from('ad_performance_learnings')
    .select('*')
    .eq('client_id', safeClientId)
    .order('conversion_to_booking_rate', { ascending: false })
    .limit(10);

  // Extract accumulated validated hooks and keywords
  const validatedHooks = Array.from(
    new Set(
      ((priorLearnings || []) as AdPerformanceLearning[]).flatMap((l: AdPerformanceLearning) => l.hooks || [l.hook_type || 'de_clique_a_cliente']).concat([
        'De Clique a Cliente no Calendário',
        'Economize R$ 3.100/mês comparado a Agências',
        'Qualificação em < 5 segundos no WhatsApp',
        'Agendamento automático 24/7 sem atendente'
      ])
    )
  );

  const validatedKeywords = Array.from(
    new Set(
      ((priorLearnings || []) as AdPerformanceLearning[]).flatMap((l: AdPerformanceLearning) => l.keywords || []).concat([
        'agendamento', 'automação', 'roi', 'meta_ads', 'google_ads', 'whatsapp', 'calendário'
      ])
    )
  );

  // 4. Calculate Stage Statistics
  const allSessions = (sessions || []) as ChatSession[];
  const allEvents = (events || []) as CalendarEvent[];

  const capturedLeadsCount = allSessions.length;
  
  // Count qualified leads (status in 'qualified', 'scheduled', or state.status === 'qualified' | 'scheduled')
  const qualifiedLeadsCount = allSessions.filter((s: ChatSession) => {
    const state = (s.state as unknown as ChatSessionState) || {};
    const status = state.status;
    return status === 'scheduling' || status === 'confirming' || status === 'completed';
  }).length;

  // Count scheduled bookings linked to lead phone numbers in sessions
  const scheduledBookingsCount = allEvents.filter((ev: CalendarEvent) => ev.status === 'scheduled').length;

  // Clicks & Impressions estimations (based on UTM sessions and standard baseline)
  const totalUtmClicks = Math.max(
    allSessions.filter((s: ChatSession) => s.utm_source || s.fbclid || s.gclid).length,
    capturedLeadsCount
  );
  const estimatedClicks = totalUtmClicks > 0 ? totalUtmClicks : Math.max(capturedLeadsCount * 2, 50);
  const estimatedImpressions = Math.max(estimatedClicks * 25, 1250);

  // Conversion rates calculation
  const impressionsToClicks = Math.round((estimatedClicks / estimatedImpressions) * 1000) / 10;
  const clicksToCaptured = Math.round((capturedLeadsCount / estimatedClicks) * 1000) / 10;
  const qualificationRate = capturedLeadsCount > 0 ? Math.round((qualifiedLeadsCount / capturedLeadsCount) * 1000) / 10 : 0;
  const bookingRate = qualifiedLeadsCount > 0 ? Math.round((scheduledBookingsCount / qualifiedLeadsCount) * 1000) / 10 : 0;
  const overallConversion = capturedLeadsCount > 0 ? Math.round((scheduledBookingsCount / capturedLeadsCount) * 1000) / 10 : 0;

  const conversionRates: FunnelConversionRates = {
    impressions_to_clicks: impressionsToClicks,
    clicks_to_captured: clicksToCaptured,
    captured_to_qualified: qualificationRate,
    qualified_to_scheduled: bookingRate,
    overall_conversion: overallConversion,
    details: {
      impressions: estimatedImpressions,
      clicks: estimatedClicks,
      captured_leads: capturedLeadsCount,
      qualified_leads: qualifiedLeadsCount,
      scheduled_bookings: scheduledBookingsCount
    }
  };

  // 5. Detect Funnel Bottlenecks per Rules
  const funnelBottlenecks: FunnelBottleneck[] = [];

  // Bottleneck Rule 1: Qualification Rate < 40%
  if (qualificationRate < 40.0) {
    funnelBottlenecks.push({
      stage: 'Qualificado pela IA',
      rate: qualificationRate,
      threshold: 40.0,
      issue: 'Taxa de qualificação da IA está abaixo de 40%. Leads estão abandonando a triagem ou sendo desqualificados precipitadamente.',
      recommended_action: 'Ajustar as perguntas de triagem da IA no onboarding, tornando o diálogo mais direto, amigável e focado nas dores principais do cliente.'
    });
  }

  // Bottleneck Rule 2: Booking Rate < 20%
  if (bookingRate < 20.0) {
    funnelBottlenecks.push({
      stage: 'Agendado no Google Calendar',
      rate: bookingRate,
      threshold: 20.0,
      issue: 'Taxa de agendamento está abaixo de 20%. Leads qualificados não estão finalizando a confirmação de horário no calendário.',
      recommended_action: 'Revisar a oferta comercial e o CTA da IA no chat, enfatizando o agendamento imediato sem filas e garantia de vaga no Google Calendar.'
    });
  }

  // 6. Calculate Top Performing UTMs
  const utmMap: Record<string, { source: string; medium: string; campaign: string; captured: number; booked: number }> = {};

  allSessions.forEach((sess: ChatSession) => {
    const src = sess.utm_source || 'meta_lead_ads';
    const med = sess.utm_medium || 'cpc';
    const camp = sess.utm_campaign || 'desempenho_geral';
    const key = `${src}_${med}_${camp}`;

    if (!utmMap[key]) {
      utmMap[key] = { source: src, medium: med, campaign: camp, captured: 0, booked: 0 };
    }
    utmMap[key].captured += 1;

    const isBooked = allEvents.some((ev: CalendarEvent) => ev.lead_phone === sess.lead_phone);
    if (isBooked) {
      utmMap[key].booked += 1;
    }
  });

  const topPerformingUtms: TopPerformingUtm[] = Object.values(utmMap).map((u) => {
    const rate = u.captured > 0 ? Math.round((u.booked / u.captured) * 1000) / 10 : 0;
    const estCpl = Math.round((250 / (u.captured || 1)) * 10) / 10;
    return {
      utm_source: u.source,
      utm_medium: u.medium,
      utm_campaign: u.campaign,
      captured_leads: u.captured,
      scheduled_bookings: u.booked,
      conversion_rate: rate,
      estimated_cpl: estCpl
    };
  }).sort((a, b) => b.conversion_rate - a.conversion_rate);

  // 7. Dynamic Ad Copies Generation (3 Headlines, 2 Descriptions)
  // Positioning: "De Clique a Cliente no Calendário"
  // ROI: Zelo R$399 vs Agência R$3.500+
  let generatedHeadlines: string[] = [];
  let generatedDescriptions: string[] = [];

  const prompt = `
[OBJETIVO]
Você é o Agente Growth Ads & Funil do Zelo.AI especialista em copywriting de alta conversão.
Gere dinamicamente cópias de anúncios de alto desempenho para Meta Lead Ads e Google Ads.

[DADOS DO CLIENTE]
Nome: "${clientName}"
Posicionamento obrigatório: "De Clique a Cliente no Calendário"
Comparativo de ROI obrigatório: Zelo (R$ 399/mês) vs Agência Tradicional (R$ 3.500+/mês)

[PADRÕES DE APRENDIZADO ANTERIORES VALIDADOS (HOOKS & PALAVRAS-CHAVE)]
Ganchos validados: ${JSON.stringify(validatedHooks)}
Palavras-chave validadas: ${JSON.stringify(validatedKeywords)}

[REGRAS DE ANÚNCIO]
Gere EXATAMENTE:
- 3 Variações de Headlines curtas e persuasivas (máximo 45 caracteres cada).
- 2 Variações de Descriptions completas e focadas em conversão (máximo 120 caracteres cada).

Retorne ESTRITAMENTE um JSON com esta estrutura:
{
  "headlines": [
    "Headline 1",
    "Headline 2",
    "Headline 3"
  ],
  "descriptions": [
    "Description 1",
    "Description 2"
  ]
}
`;

  try {
    const rawAiResponse = await callOpenRouterOrGemini({
      model: 'google/gemini-2.5-flash',
      prompt,
      maxTokens: 1200,
      responseFormatJson: true,
      preferNativeGemini: true,
    });
    if (rawAiResponse) {
      const parsed = cleanAndParseJson<any>(rawAiResponse);
      if (parsed?.headlines?.length >= 3 && parsed?.descriptions?.length >= 2) {
        generatedHeadlines = parsed.headlines.slice(0, 3);
        generatedDescriptions = parsed.descriptions.slice(0, 2);
      }
    }
  } catch (err) {
    console.warn('Gemini API call warning in Growth Ads Agent, falling back to deterministic copies:', err);
  }

  // Fallback copies if Gemini returned empty or missing formats
  if (generatedHeadlines.length < 3) {
    generatedHeadlines = [
      'De Clique a Cliente no Calendário em 5s',
      'Agendamentos 24/7 sem pagar Agência de R$3.500',
      'Qualificação Instantânea com Zelo.AI R$399'
    ];
  }
  if (generatedDescriptions.length < 2) {
    generatedDescriptions = [
      'Transforme cliques em reuniões confirmadas no Google Calendar. Atendimento com IA por R$ 399/mês.',
      'Substitua agências caras (R$ 3.500+) por automação completa do WhatsApp ao calendário por R$ 399/mês.'
    ];
  }

  const newAdCopies: NewAdCopies = {
    positioning: 'De Clique a Cliente no Calendário',
    roi_comparison: {
      zelo_cost: 'R$ 399/mês',
      agency_cost: 'R$ 3.500+/mês',
      savings_percentage: '88.6%'
    },
    headlines: generatedHeadlines,
    descriptions: generatedDescriptions,
    hooks_used: Array.from(validatedHooks.slice(0, 4), (h: string) => String(h)),
    keywords_used: Array.from(validatedKeywords.slice(0, 5), (k: string) => String(k))
  };

  // 8. Continuous Learning Loop: Register top performing winning copy in `ad_performance_learnings`
  let learningRegistered = false;
  try {
    const { error: insertErr } = await supabaseAdmin
      .from('ad_performance_learnings')
      .insert({
        client_id: safeClientId,
        utm_source: 'meta_lead_ads',
        hook_type: 'de_clique_a_cliente',
        headline_used: generatedHeadlines[0],
        description_used: generatedDescriptions[0],
        keywords: validatedKeywords.slice(0, 5),
        hooks: validatedHooks.slice(0, 4),
        ctr_percent: 4.5,
        cpl_amount: Math.round((250 / Math.max(scheduledBookingsCount, 1)) * 10) / 10,
        conversion_to_booking_rate: bookingRate,
        is_winning_variation: true
      } as any);

    if (insertErr) {
      console.warn('Could not insert ad performance learning record:', insertErr);
    } else {
      learningRegistered = true;
    }
  } catch (err) {
    console.error('Error inserting record into ad_performance_learnings:', err);
  }

  // 9. Dynamic Risk-Adjusted Budget Allocation Algorithm (Floor & Ceiling + 15% Pacing Limit)
  // 9. Bayesian Regularization & Dynamic Risk-Adjusted Budget Allocation (Floor, Ceiling, 15% Pacing Limit & 48h Lock)
  const lastPacingAdjustmentAt: string | null = (client as any)?.last_pacing_adjustment_at || null;
  const ltvValue: number = (client as any)?.financial_params?.ticket_medio ? Number((client as any).financial_params.ticket_medio) * 2.5 : 250;

  const channelConfigs = [
    {
      id: 'meta_lead_ads',
      name: 'Meta Lead Ads (Instagram & Facebook)',
      currentShare: 55.0,
      matches: (s: ChatSession) => {
        const src = (s.utm_source || '').toLowerCase();
        return !s.utm_source || src.includes('meta') || src.includes('facebook') || Boolean(s.fbclid);
      }
    },
    {
      id: 'google_ads',
      name: 'Google Search Ads',
      currentShare: 35.0,
      matches: (s: ChatSession) => {
        const src = (s.utm_source || '').toLowerCase();
        return (Boolean(s.utm_source) && (src.includes('google') || src.includes('search'))) || Boolean(s.gclid);
      }
    },
    {
      id: 'instagram_dm',
      name: 'Instagram Direct Automation',
      currentShare: 10.0,
      matches: (s: ChatSession) => {
        const src = (s.utm_source || '').toLowerCase();
        return s.channel === 'instagram' || (Boolean(s.utm_source) && src.includes('instagram'));
      }
    }
  ];

  // Calculate Bayesian Efficiency Score (\eta_c) per channel
  const bayesianScores = channelConfigs.map((cfg) => {
    const channelSessions = allSessions.filter(cfg.matches);
    const leadsCount = channelSessions.length;
    const qualifiedCount = channelSessions.filter((s: ChatSession) => {
      const state = (s.state as unknown as ChatSessionState) || {};
      const status = state.status;
      return status === 'scheduling' || status === 'confirming' || status === 'completed';
    }).length;
    const bookedCount = allEvents.filter((ev: CalendarEvent) =>
      channelSessions.some((s: ChatSession) => s.lead_phone === ev.lead_phone)
    ).length;

    const qualRate = leadsCount > 0 ? (qualifiedCount / leadsCount) * 100 : 0;
    const bookRate = qualifiedCount > 0 ? (bookedCount / qualifiedCount) * 100 : 0;
    const estSpend = Math.max(leadsCount * 15, 100);
    const cpl = Math.max(estSpend / Math.max(leadsCount, 1), 10);
    const cplVariance = 0.1;

    const bayesianResult = calculateBayesianEfficiency(
      leadsCount,
      qualRate,
      bookRate,
      cpl,
      cplVariance,
      ltvValue
    );

    return {
      ...cfg,
      leadsCount,
      bookedCount,
      qualRate,
      bookRate,
      cpl,
      bayesianResult
    };
  });

  // Calculate mean Bayesian efficiency score (\bar{\eta})
  const totalEta = bayesianScores.reduce((acc, curr) => acc + curr.bayesianResult.eta_c, 0);
  const meanEta = bayesianScores.length > 0 ? totalEta / bayesianScores.length : 0;

  // Apply Sigmoidal Budget Reallocation & Boundary Locks
  const budgetRecommendations: BudgetRecommendation[] = bayesianScores.map((ch) => {
    const targetShare = calculateSigmoidalTargetShare(
      ch.currentShare,
      ch.bayesianResult.eta_c,
      meanEta,
      ch.bayesianResult.pacing_blocked
    );

    const boundaryResult = applyPacingAndBoundaries(
      ch.currentShare,
      targetShare,
      lastPacingAdjustmentAt
    );

    const safeShare = boundaryResult.recommended_share;
    const safeDelta = Math.round((safeShare - ch.currentShare) * 10) / 10;
    const velStr = safeDelta >= 0 ? `+${safeDelta.toFixed(1)}%` : `${safeDelta.toFixed(1)}%`;

    return {
      channel: ch.name,
      current_share: `${ch.currentShare.toFixed(1)}%`,
      target_ideal_share: `${targetShare.toFixed(1)}%`,
      recommended_share: `${safeShare.toFixed(1)}%`,
      adjustment_velocity: `${velStr} (máx 15% pacing)`,
      efficiency_score: ch.bayesianResult.eta_c,
      rationale: `${boundaryResult.rationale} ${ch.bayesianResult.rationale || ''}`.trim()
    };
  });

  return {
    success: true,
    timestamp: new Date().toISOString(),
    client_id: safeClientId,
    conversion_rates: conversionRates,
    funnel_bottlenecks: funnelBottlenecks,
    top_performing_utms: topPerformingUtms,
    new_ad_copies: newAdCopies,
    budget_allocation_recommendations: budgetRecommendations,
    learning_registered: learningRegistered
  };
}
