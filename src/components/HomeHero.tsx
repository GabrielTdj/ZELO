'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Sparkles, Zap, Star } from 'lucide-react';
import NeuralBrainVisualizer from '@/components/NeuralBrainVisualizer';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

interface HomeHeroProps {
  locale?: SupportedLocale;
}

export default function HomeHero({ locale = 'pt-BR' }: HomeHeroProps) {
  const dict = getDictionary(locale);

  const checklistItems = [
    dict.hero.bullet1,
    dict.hero.bullet2,
    dict.hero.bullet3,
    dict.hero.bullet4,
  ];

  return (
    <section className="relative overflow-hidden pt-28 sm:pt-32 lg:pt-36 pb-20 bg-transparent transition-colors duration-300">
      {/* Background Subtle Gradient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-emerald-500/10 dark:bg-emerald-500/15 blur-[120px] rounded-full pointer-events-none -z-10 animate-pulse-glow" />

      <div className="container max-w-7xl relative z-10 px-4 sm:px-6 mx-auto">
        
        {/* Asymmetric Split Layout: Left Impact Copy (7 cols) + Right Live Bot Visualizer (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          
          {/* Left Column: Epic.new Style Bold Headline & Value Pitch */}
          <div className="lg:col-span-7 text-left space-y-6">
            
            {/* Top Monospaced Pill Tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
              <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-500 animate-pulse" />
              <span>{dict.hero.badge}</span>
            </div>
            
            {/* Direct Impact Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black font-display tracking-[-0.025em] leading-[1.12] sm:leading-[1.05] text-zinc-900 dark:text-zinc-50">
              {dict.hero.titleLine1}{' '}
              <span className="text-emerald-600 dark:text-emerald-400 underline decoration-emerald-500/30 underline-offset-4 sm:underline-offset-8">
                {dict.hero.titleGradient}
              </span>
              {dict.hero.titleLine2}
            </h1>

            {/* Sub-headline */}
            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed font-sans font-normal">
              {dict.hero.subtitle}
            </p>

            {/* Grid de 4 Bullets Táticos em Cards Neomórficos com fundo Branco Puro */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl text-left pt-2">
              {checklistItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 text-xs font-bold text-zinc-800 dark:text-zinc-200 bg-white dark:bg-[#1C1C20] p-3.5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 shadow-sm backdrop-blur-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            {/* Soft Lux Dual Pill CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center pt-3">
              <Link
                href="/login?signup=true"
                className="btn btn-primary text-xs font-extrabold uppercase tracking-wider py-4 px-8 rounded-full shadow-xl flex items-center justify-center gap-2 hover:scale-105 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{dict.hero.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4 text-white" />
              </Link>

              <Link
                href="/experiencia"
                className="btn btn-secondary text-xs font-bold uppercase tracking-wider py-4 px-6 rounded-full border border-zinc-300 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-emerald-500/50 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4 text-emerald-500" />
                <span>{dict.hero.ctaSecondary}</span>
              </Link>
            </div>

            {/* Social Proof Strip Inspired by epic.new */}
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-6">
              <div className="flex items-center -space-x-2">
                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-mono font-bold text-xs flex items-center justify-center border-2 border-white dark:border-zinc-950 shadow-sm">
                  DR
                </div>
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-mono font-bold text-xs flex items-center justify-center border-2 border-white dark:border-zinc-950 shadow-sm">
                  MC
                </div>
                <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-mono font-bold text-xs flex items-center justify-center border-2 border-white dark:border-zinc-950 shadow-sm">
                  AL
                </div>
                <div className="w-8 h-8 rounded-full bg-amber-500 text-zinc-950 font-mono font-bold text-xs flex items-center justify-center border-2 border-white dark:border-zinc-950 shadow-sm">
                  +500
                </div>
              </div>
              
              <div className="space-y-0.5">
                <div className="flex items-center gap-1 text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 ml-1">4.9/5.0</span>
                </div>
                <p className="text-[11px] font-sans text-zinc-500 dark:text-zinc-400">
                  {dict.hero.rating}
                </p>
              </div>
            </div>

          </div>

          {/* Right Column: Interactive Zelo Robot Simulator (5 cols) */}
          <div className="lg:col-span-5 relative">
            <div className="relative z-10">
              <NeuralBrainVisualizer locale={locale} />
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
