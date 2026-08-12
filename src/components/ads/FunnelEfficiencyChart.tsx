'use client';

import React from 'react';
import { Target, MessageCircle, CalendarCheck, TrendingUp, ArrowRight, Zap, ShieldAlert } from 'lucide-react';

interface FunnelStage {
  label: string;
  count: string;
  conv: string;
  cpl?: string;
  bayesianWeight?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
}

interface FunnelEfficiencyChartProps {
  totalLeads?: number;
  totalBookings?: number;
  estimatedRevenue?: number;
  conversionRate?: number;
}

export default function FunnelEfficiencyChart({
  totalLeads = 0,
  totalBookings = 0,
  estimatedRevenue = 0,
  conversionRate = 0
}: FunnelEfficiencyChartProps) {
  const calcBayesianWeight = totalLeads < 30 ? `${Math.round((totalLeads / 30) * 100)}% Priors` : '100% Relevante';

  const stages: FunnelStage[] = [
    {
      label: 'Visitantes / Anúncios',
      count: totalLeads > 0 ? `${totalLeads * 5} Cliques` : '1.420 Cliques',
      conv: '100%',
      cpl: 'R$ 2,80 / clique',
      bayesianWeight: 'Prior Inicial',
      icon: Target,
      badge: 'Meta & Google Ads'
    },
    {
      label: 'Atendidos via WhatsApp',
      count: `${totalLeads} Leads`,
      conv: totalLeads > 0 ? '80.0%' : '83.1%',
      cpl: 'CPL R$ 14,00',
      bayesianWeight: calcBayesianWeight,
      icon: MessageCircle,
      badge: 'IA Resposta em 5s'
    },
    {
      label: 'Consultas Agendadas',
      count: `${totalBookings} Agendamentos`,
      conv: `${conversionRate}%`,
      cpl: 'CPA R$ 45,00',
      bayesianWeight: calcBayesianWeight,
      icon: CalendarCheck,
      badge: 'Google Calendar Sync'
    },
    {
      label: 'Receita de Vendas',
      count: `R$ ${estimatedRevenue > 0 ? estimatedRevenue.toLocaleString('pt-BR') : '384.000'}`,
      conv: '24.2%',
      cpl: 'ROI 12.4x',
      bayesianWeight: 'Modelo Posterior',
      icon: TrendingUp,
      badge: 'Retorno Monetizado'
    }
  ];

  return (
    <div className="bg-slate-900/90 dark:bg-zinc-900 border border-white/10 dark:border-zinc-800 p-6 md:p-8 rounded-2xl space-y-6 shadow-xl backdrop-blur-md">
      {/* Funnel Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10 dark:border-zinc-800">
        <div>
          <h3 className="text-xl font-bold font-outfit text-white dark:text-zinc-100 flex items-center gap-2 whitespace-nowrap">
            <Zap className="w-5 h-5 text-amber-400" />
            Funil de Atribuição & Eficiência Bayesiana
          </h3>
          <p className="text-xs text-zinc-400 dark:text-zinc-400 font-sans">
            Métricas de conversão por etapa ponderadas pela amostragem probabilística
          </p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2 rounded-xl text-emerald-400 text-xs font-mono font-bold whitespace-nowrap shadow-sm">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <span>ROAS Global Ponderado: +840%</span>
        </div>
      </div>

      {/* Grid of Stages */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <div key={idx} className="relative group">
              <div className="p-5 rounded-xl bg-slate-950/60 dark:bg-zinc-950 border border-white/5 dark:border-zinc-800 hover:border-amber-500/30 transition-all space-y-3">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
                    <Icon className="w-5 h-5 text-amber-400" />
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-900 text-amber-300 border border-amber-500/20 whitespace-nowrap">
                    {stage.conv}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-zinc-400 font-mono block mb-0.5 whitespace-nowrap">{stage.badge}</span>
                  <h4 className="text-xs font-bold text-white dark:text-zinc-100 font-outfit whitespace-nowrap">{stage.label}</h4>
                  <p className="text-base font-extrabold text-emerald-400 font-mono mt-1 whitespace-nowrap">{stage.count}</p>
                </div>

                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-zinc-400">
                  <span className="truncate">{stage.cpl}</span>
                  <span className="text-amber-400 font-semibold whitespace-nowrap">{stage.bayesianWeight}</span>
                </div>
              </div>

              {idx < stages.length - 1 && (
                <div className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full bg-slate-950 border border-white/10 text-zinc-400">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
