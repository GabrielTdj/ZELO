'use client';

import React, { useState } from 'react';
import { TrendingUp, DollarSign, Clock, Users, ArrowUpRight, Calculator } from 'lucide-react';
import Link from 'next/link';
import { getDictionary, formatCurrency } from '@/lib/i18n';

interface RoiCalculatorSectionProps {
  locale?: string;
}

export default function RoiCalculatorSection({ locale = 'pt-BR' }: RoiCalculatorSectionProps) {
  const [leadsCount, setLeadsCount] = useState(350);
  const dict = getDictionary(locale);

  const projectedRevenue = Math.round(leadsCount * 114);
  const meetingsScheduled = Math.round(leadsCount * 0.34);
  const hoursSaved = Math.round((leadsCount * 12) / 60);

  return (
    <section id="calculadora" className="relative z-10 py-24 bg-transparent border-t border-zinc-200/80 dark:border-zinc-800/80 transition-colors duration-300">
      <div className="container max-w-7xl px-4 sm:px-6 mx-auto space-y-16">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
            <Calculator className="w-3.5 h-3.5 text-emerald-500" />
            <span>{dict.calculator.badge}</span>
          </div>

          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black font-display text-zinc-900 dark:text-zinc-50 tracking-[-0.035em]">
            {dict.calculator.title}
          </h2>
          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
            {dict.calculator.subtitle}
          </p>
        </div>

        {/* High-Impact Executive Command Center Card */}
        <div className="max-w-4xl mx-auto bg-zinc-950 text-white border border-zinc-800 p-8 sm:p-12 rounded-3xl shadow-2xl space-y-10">
          
          {/* Card Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <TrendingUp className="w-6 h-6 text-emerald-500" />
              </div>
              <div>
                <h3 className="text-2xl font-extrabold font-display tracking-tight text-white">
                  {dict.calculator.cardTitle}
                </h3>
                <p className="text-xs text-zinc-400 font-sans mt-0.5">
                  {dict.calculator.cardSubtitle}
                </p>
              </div>
            </div>
            
            <div className="px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono text-emerald-400 font-extrabold">
              {dict.calculator.conversionRate}
            </div>
          </div>

          {/* Controls & Tactile Range Slider */}
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-zinc-400 font-bold uppercase tracking-wider">{dict.calculator.leadsLabel}</span>
                <span className="text-emerald-400 font-extrabold text-base bg-emerald-500/10 px-4 py-1.5 rounded-full border border-emerald-500/20" suppressHydrationWarning>
                  {leadsCount} leads {dict.plans.perMonth}
                </span>
              </div>

              {/* Tactile Range Slider */}
              <input
                type="range"
                min="50"
                max="1000"
                step="25"
                value={leadsCount}
                onChange={(e) => setLeadsCount(Number(e.target.value))}
                className="w-full"
              />

              <div className="flex justify-between text-[11px] font-mono text-zinc-500 pt-1">
                <span>50 {(dict.dashboard?.lead || 'lead').toLowerCase()}s</span>
                <span>500 {(dict.dashboard?.lead || 'lead').toLowerCase()}s</span>
                <span>1.000 {(dict.dashboard?.lead || 'lead').toLowerCase()}s</span>
              </div>
            </div>

            {/* Impact Numerals Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              
              <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
                <div className="flex items-center gap-2 text-zinc-400 text-xs font-mono font-bold">
                  <Users className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{dict.calculator.meetingsLabel || 'Reuniões agendadas:'}</span>
                </div>
                <p className="text-3xl sm:text-4xl font-black font-mono text-white tracking-tight" suppressHydrationWarning>
                  ~{meetingsScheduled} <span className="text-xs text-zinc-500 font-normal">{dict.calculator.meetingsUnit || 'reuniões'}</span>
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
                <div className="flex items-center gap-2 text-zinc-400 text-xs font-mono font-bold">
                  <Clock className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{dict.calculator.timeSaved}</span>
                </div>
                <p className="text-3xl sm:text-4xl font-black font-mono text-white tracking-tight" suppressHydrationWarning>
                  {hoursSaved}h <span className="text-xs text-zinc-500 font-normal">{dict.plans.perMonth}</span>
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
                <div className="flex items-center gap-2 text-zinc-400 text-xs font-mono font-bold">
                  <DollarSign className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{dict.dashboard?.slaResponse ? dict.dashboard.slaResponse.split(':')[0] : 'SLA'}</span>
                </div>
                <p className="text-3xl sm:text-4xl font-black font-mono text-emerald-400 tracking-tight">
                  &lt;10s
                </p>
              </div>

            </div>

            {/* High Impact Profit Banner */}
            <div className="p-8 rounded-3xl bg-emerald-950/40 border border-emerald-500/30 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl backdrop-blur-xl">
              <div className="space-y-1 text-center md:text-left">
                <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest font-extrabold block">
                  {dict.calculator.moneySaved}
                </span>
                <p className="text-4xl sm:text-6xl font-black font-mono text-emerald-400 tracking-tight pt-1" suppressHydrationWarning>
                  + {formatCurrency(projectedRevenue, locale)} <span className="text-base text-zinc-400 font-sans font-normal">{dict.plans.perMonth}</span>
                </p>
              </div>

              <Link
                href="/login?signup=true"
                className="w-full md:w-auto btn btn-primary py-4 px-8 text-xs font-extrabold uppercase tracking-wider rounded-full shadow-xl flex items-center justify-center gap-2 hover:scale-105 shrink-0 whitespace-nowrap"
              >
                <span>{dict.nav.signup}</span>
                <ArrowUpRight className="w-4 h-4 text-white" />
              </Link>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
