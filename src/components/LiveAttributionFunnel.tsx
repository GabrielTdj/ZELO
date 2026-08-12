'use client';

import React from 'react';
import { Target, MessageCircle, CalendarCheck, TrendingUp, ArrowRight } from 'lucide-react';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

interface LiveAttributionFunnelProps {
  locale?: SupportedLocale;
}

export default function LiveAttributionFunnel({ locale = 'pt-BR' }: LiveAttributionFunnelProps) {
  const dict = getDictionary(locale);

  const stages = [
    {
      label: dict.dashboard?.campaigns || 'Visitantes / Anúncios',
      count: '1.420 Cliques',
      conv: '100%',
      icon: Target,
      badge: 'Meta & Google Ads'
    },
    {
      label: dict.dashboard?.recentAttendances || 'Atendidos no WhatsApp',
      count: '1.180 Atendidos',
      conv: '83.1%',
      icon: MessageCircle,
      badge: 'Resposta em 5s'
    },
    {
      label: dict.dashboard?.completedAppointments || 'Reuniões Agendadas',
      count: '412 Agendamentos',
      conv: '34.9%',
      icon: CalendarCheck,
      badge: 'Google Calendar Sync'
    },
    {
      label: dict.dashboard?.revenueEstimated || 'Vendas Realizadas',
      count: 'R$ 384.000',
      conv: '24.2%',
      icon: TrendingUp,
      badge: 'Retorno 12.4x ROI'
    }
  ];

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 md:p-8 rounded-xl text-zinc-900 dark:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-sm">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h3 className="text-xl font-bold font-display text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            {dict.dashboard?.crm || 'Funil Comercial de Alta Conversão ao Vivo'}
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-sans">{dict.dashboard?.analytics || 'Rastreamento do primeiro clique no anúncio até o dinheiro no seu caixa'}</p>
        </div>
        <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-950 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold">
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          <span>ROAS Comercial: +840%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <div key={idx} className="relative group">
              <div className="p-5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-emerald-500">
                    <Icon className="w-5 h-5 text-emerald-500" />
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800">
                    {stage.conv}
                  </span>
                </div>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono block mb-1">{stage.badge}</span>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 font-display mb-1">{stage.label}</h4>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 font-mono">{stage.count}</p>
              </div>

              {idx < stages.length - 1 && (
                <div className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-400">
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
