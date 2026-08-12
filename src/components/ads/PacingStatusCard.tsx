'use client';

import React from 'react';
import { Activity, AlertTriangle, CheckCircle2, ShieldCheck, ArrowUpRight, ArrowDownRight, RefreshCw } from 'lucide-react';

export interface PacingAdjustmentLog {
  id: string;
  channel: string;
  previous_share: number;
  new_share: number;
  efficiency_score: number;
  bayesian_factor: number;
  pacing_applied: boolean;
  created_at: string;
}

interface PacingStatusCardProps {
  totalLeads: number;
  bayesianFactor?: number; // 0 to 1 or 0 to 100
  pacingHistory?: PacingAdjustmentLog[];
  channelCaps?: {
    meta_ads?: { share: number; budgetCap: number; status: 'learning' | 'optimized' };
    google_ads?: { share: number; budgetCap: number; status: 'learning' | 'optimized' };
  };
}

export default function PacingStatusCard({
  totalLeads = 0,
  bayesianFactor,
  pacingHistory = [],
  channelCaps
}: PacingStatusCardProps) {
  // Compute Bayesian Factor percentage: Phi(N_c) = min(1.0, N_c / 30)
  const calcFactor = bayesianFactor !== undefined 
    ? (bayesianFactor <= 1 ? Math.round(bayesianFactor * 100) : Math.round(bayesianFactor))
    : Math.min(100, Math.round((totalLeads / 30) * 100));

  const isLearning = totalLeads < 30 || calcFactor < 100;

  // Default channels if not provided
  const channels = channelCaps || {
    meta_ads: { share: 0.55, budgetCap: 1500, status: isLearning ? 'learning' : 'optimized' },
    google_ads: { share: 0.45, budgetCap: 1200, status: isLearning ? 'learning' : 'optimized' }
  };

  return (
    <div className="bg-slate-900/90 dark:bg-zinc-900 border border-white/10 dark:border-zinc-800 rounded-2xl p-6 space-y-6 shadow-xl backdrop-blur-md">
      {/* Header with Bayesian Efficiency & Sampling Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10 dark:border-zinc-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-bold font-outfit text-white dark:text-zinc-100 whitespace-nowrap">
              Motor Bayesian de Growth & Pacing
            </h3>
          </div>
          <p className="text-xs text-zinc-400 dark:text-zinc-400">
            Ajuste dinâmico de orçamento por probabilidade estatística posterior &Phi;(N_c)
          </p>
        </div>

        {/* Sampling Status Badge */}
        <div className="flex items-center gap-2 shrink-0">
          {isLearning ? (
            <span
              data-testid="pacing-sampling-badge"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap shadow-sm"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              Amostragem em Aprendizado ({totalLeads}/30 leads)
            </span>
          ) : (
            <span
              data-testid="pacing-sampling-badge"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 whitespace-nowrap shadow-sm"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              Amostragem Relevante ({totalLeads} leads)
            </span>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Metric 1: Bayesian Factor */}
        <div className="p-4 rounded-xl bg-slate-950/60 dark:bg-zinc-950 border border-white/5 dark:border-zinc-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider whitespace-nowrap">
              Fator Bayesiano &Phi;(N_c)
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold font-mono text-white dark:text-zinc-100">
              {calcFactor}%
            </span>
            <span className="text-[10px] font-mono text-zinc-500">
              ({totalLeads} de 30 min)
            </span>
          </div>
          <div className="w-full bg-slate-800 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${isLearning ? 'bg-amber-500' : 'bg-emerald-500'}`}
              style={{ width: `${Math.min(100, calcFactor)}%` }}
            />
          </div>
        </div>

        {/* Metric 2: Meta Ads Allocation & Cap */}
        <div className="p-4 rounded-xl bg-slate-950/60 dark:bg-zinc-950 border border-white/5 dark:border-zinc-800 space-y-2" data-testid="channel-card-meta">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider whitespace-nowrap">
              Meta Ads (Instagram/FB)
            </span>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 whitespace-nowrap" data-testid="meta-budget-cap">
              Teto: R$ {channels.meta_ads?.budgetCap || 1500}/mês
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-purple-300">
              {Math.round((channels.meta_ads?.share || 0.55) * 100)}%
            </span>
            <span className="text-xs font-mono text-zinc-400 whitespace-nowrap">
              Orçamento Ativo
            </span>
          </div>
          <div className="w-full bg-slate-800 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-500 transition-all duration-500"
              style={{ width: `${Math.round((channels.meta_ads?.share || 0.55) * 100)}%` }}
            />
          </div>
        </div>

        {/* Metric 3: Google Ads Allocation & Cap */}
        <div className="p-4 rounded-xl bg-slate-950/60 dark:bg-zinc-950 border border-white/5 dark:border-zinc-800 space-y-2" data-testid="channel-card-google">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider whitespace-nowrap">
              Google Search Ads
            </span>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 whitespace-nowrap" data-testid="google-budget-cap">
              Teto: R$ {channels.google_ads?.budgetCap || 1200}/mês
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-blue-300">
              {Math.round((channels.google_ads?.share || 0.45) * 100)}%
            </span>
            <span className="text-xs font-mono text-zinc-400 whitespace-nowrap">
              Orçamento Ativo
            </span>
          </div>
          <div className="w-full bg-slate-800 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-500"
              style={{ width: `${Math.round((channels.google_ads?.share || 0.45) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Warning banner if under-sampled (< 30 leads) */}
      {isLearning && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <h4 className="font-bold text-amber-300 font-outfit whitespace-nowrap">
              Aviso de Amostragem Reduzida (&lt; 30 leads)
            </h4>
            <p className="text-amber-200/80 leading-relaxed font-sans">
              O modelo estatístico está operando com prior bayesiano suavizado. Os reajustes de pacing estão limitados a &plusmn; 10% por ciclo até atingir a amostra mínima de 30 conversões.
            </p>
          </div>
        </div>
      )}

      {/* Pacing Adjustment Logs Table */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap">
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            Histórico de Reajustes de Pacing (&plusmn; %)
          </h4>
          <span className="text-[10px] font-mono text-zinc-500 whitespace-nowrap">
            Últimos registros automáticos
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/5 dark:border-zinc-800">
          <table className="w-full text-left font-sans text-xs">
            <thead>
              <tr className="bg-slate-950/80 dark:bg-zinc-950 border-b border-white/10 dark:border-zinc-800 font-mono text-zinc-400 uppercase text-[10px]">
                <th className="py-2.5 px-3.5 whitespace-nowrap">Canal</th>
                <th className="py-2.5 px-3.5 text-center whitespace-nowrap">Share Anterior</th>
                <th className="py-2.5 px-3.5 text-center whitespace-nowrap">Novo Share</th>
                <th className="py-2.5 px-3.5 text-center whitespace-nowrap">Variação (&plusmn; %)</th>
                <th className="py-2.5 px-3.5 text-center whitespace-nowrap">Score Eficiência</th>
                <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Data / Hora</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 dark:divide-zinc-800 bg-slate-900/40 dark:bg-zinc-900/40">
              {pacingHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-zinc-500 font-mono text-[11px]">
                    Nenhum reajuste automático executado ainda nesta janela de amostragem.
                  </td>
                </tr>
              ) : (
                pacingHistory.map((item: PacingAdjustmentLog) => {
                  const prevPct = Math.round(item.previous_share * 100);
                  const newPct = Math.round(item.new_share * 100);
                  const diff = newPct - prevPct;
                  const isPositive = diff >= 0;

                  return (
                    <tr key={item.id} className="hover:bg-white/5 dark:hover:bg-zinc-800/50 transition-colors">
                      <td className="py-2.5 px-3.5 font-bold text-white dark:text-zinc-200 capitalize whitespace-nowrap">
                        {item.channel.replace('_', ' ')}
                      </td>
                      <td className="py-2.5 px-3.5 text-center font-mono text-zinc-400 whitespace-nowrap">
                        {prevPct}%
                      </td>
                      <td className="py-2.5 px-3.5 text-center font-mono text-white dark:text-zinc-100 font-bold whitespace-nowrap">
                        {newPct}%
                      </td>
                      <td className="py-2.5 px-3.5 text-center font-mono font-bold whitespace-nowrap">
                        <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] ${
                          isPositive
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}>
                          {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                          {isPositive ? `+${diff}%` : `${diff}%`}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-center font-mono text-amber-300 whitespace-nowrap">
                        {item.efficiency_score.toFixed(2)}x
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono text-[10px] text-zinc-400 whitespace-nowrap">
                        {new Date(item.created_at).toLocaleString('pt-BR')}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
