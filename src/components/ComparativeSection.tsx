'use client';

import React from 'react';
import { XCircle, CheckCircle2, Clock, Zap, DollarSign, CalendarCheck, ShieldAlert, Bot } from 'lucide-react';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

interface ComparativeSectionProps {
  locale?: SupportedLocale;
}

export default function ComparativeSection({ locale = 'pt-BR' }: ComparativeSectionProps) {
  const dict = getDictionary(locale);

  const traditionalPoints = [
    {
      title: dict.comparison.trad1Title,
      desc: dict.comparison.trad1Desc,
      icon: Clock,
    },
    {
      title: dict.comparison.trad2Title,
      desc: dict.comparison.trad2Desc,
      icon: ShieldAlert,
    },
    {
      title: dict.comparison.trad3Title,
      desc: dict.comparison.trad3Desc,
      icon: DollarSign,
    },
    {
      title: dict.comparison.trad4Title,
      desc: dict.comparison.trad4Desc,
      icon: XCircle,
    },
  ];

  const zeloPoints = [
    {
      title: dict.comparison.zelo1Title,
      desc: dict.comparison.zelo1Desc,
      icon: Zap,
    },
    {
      title: dict.comparison.zelo2Title,
      desc: dict.comparison.zelo2Desc,
      icon: Bot,
    },
    {
      title: dict.comparison.zelo3Title,
      desc: dict.comparison.zelo3Desc,
      icon: CheckCircle2,
    },
    {
      title: dict.comparison.zelo4Title,
      desc: dict.comparison.zelo4Desc,
      icon: CalendarCheck,
    },
  ];

  return (
    <section id="comparativo" className="relative z-10 py-20 bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 transition-colors duration-300">
      <div className="container max-w-7xl px-4 sm:px-6 mx-auto space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="text-xs font-mono text-emerald-500 uppercase tracking-widest font-bold block">
            {dict.comparison.badge}
          </span>
          <h2 className="text-3xl sm:text-5xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
            {dict.comparison.title}
          </h2>
          <p className="text-base text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
            {dict.comparison.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Card Modo Antigo */}
          <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-6 md:p-8 rounded-xl text-zinc-600 dark:text-zinc-400 space-y-6 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div>
                  <span className="text-[11px] font-mono uppercase text-zinc-400 dark:text-zinc-500 font-bold block">
                    {dict.comparison.traditionalWay}
                  </span>
                  <h3 className="text-xl font-bold font-display text-zinc-800 dark:text-zinc-300 pt-0.5">
                    {dict.comparison.traditionalLabel}
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 text-xs font-mono font-bold">
                  {dict.comparison.traditionalBadge}
                </span>
              </div>

              <div className="space-y-4">
                {traditionalPoints.map((pt, idx) => {
                  const Icon = pt.icon;
                  return (
                    <div key={idx} className="flex items-start gap-3 p-3.5 rounded-lg bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80">
                      <Icon className="w-5 h-5 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold font-display text-zinc-800 dark:text-zinc-300">{pt.title}</h4>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">{pt.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-400 dark:text-zinc-500 text-center">
              {dict.comparison.tradResult}
            </div>
          </div>

          {/* Card Jeito Zelo.AI */}
          <div className="bg-zinc-100 dark:bg-zinc-900 border border-emerald-500/40 dark:border-zinc-700 p-6 md:p-8 rounded-xl text-zinc-900 dark:text-zinc-100 space-y-6 hover:border-emerald-500 dark:hover:border-zinc-600 transition-colors flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div>
                  <span className="text-[11px] font-mono uppercase text-emerald-600 dark:text-emerald-500 font-bold block">
                    {dict.comparison.zeloWay}
                  </span>
                  <h3 className="text-xl font-bold font-display text-zinc-900 dark:text-zinc-100 pt-0.5">
                    {dict.comparison.zeloLabel}
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold">
                  {dict.comparison.zeloBadge}
                </span>
              </div>

              <div className="space-y-4">
                {zeloPoints.map((pt, idx) => {
                  const Icon = pt.icon;
                  return (
                    <div key={idx} className="flex items-start gap-3 p-3.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                      <Icon className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold font-display text-zinc-900 dark:text-zinc-100">{pt.title}</h4>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">{pt.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs font-mono text-emerald-600 dark:text-emerald-400 text-center font-bold">
              {dict.comparison.zeloResult}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
