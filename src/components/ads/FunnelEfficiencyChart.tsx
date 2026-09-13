'use client';

import { CalendarCheck, MessageCircle, ShieldAlert } from 'lucide-react';

interface FunnelEfficiencyChartProps {
  totalLeads?: number;
  totalBookings?: number;
  conversionRate?: number;
}

export default function FunnelEfficiencyChart({
  totalLeads = 0,
  totalBookings = 0,
  conversionRate = 0,
}: FunnelEfficiencyChartProps) {
  const hasObservedSample = totalLeads > 0;

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-slate-900/90 p-6 shadow-xl md:p-8" aria-labelledby="observed-funnel-title">
      <div className="flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 id="observed-funnel-title" className="flex items-center gap-2 text-xl font-bold text-white">
            <MessageCircle className="h-5 w-5 text-amber-400" aria-hidden="true" />
            Funil observado por UTM
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-400">
            Contagens locais de conversas atribuídas e agendamentos registrados. Impressões, cliques, gasto, receita, CPL e ROAS não são calculados sem dados medidos dos provedores.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          Evidência: banco local
        </span>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <article className="rounded-xl border border-white/10 bg-slate-950/60 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Conversas atribuídas</p>
          <p className="mt-2 text-3xl font-bold text-white">{totalLeads}</p>
        </article>
        <article className="rounded-xl border border-white/10 bg-slate-950/60 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Agendamentos registrados</p>
          <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-white">
            <CalendarCheck className="h-6 w-6 text-emerald-400" aria-hidden="true" />
            {totalBookings}
          </p>
        </article>
        <article className="rounded-xl border border-white/10 bg-slate-950/60 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Conversão observada</p>
          <p className="mt-2 text-3xl font-bold text-white">{hasObservedSample ? `${conversionRate}%` : 'Sem amostra'}</p>
        </article>
      </div>
    </section>
  );
}
