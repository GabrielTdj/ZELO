'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Zap, Star, ChevronDown } from 'lucide-react';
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
    <section className="relative overflow-hidden min-h-[100dvh] flex flex-col justify-between pt-20 sm:pt-22 lg:pt-20 pb-2 sm:pb-3 bg-transparent transition-colors duration-300">
      {/* Background Subtle Gradient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-emerald-500/10 dark:bg-emerald-500/15 blur-[120px] rounded-full pointer-events-none -z-10 animate-pulse-glow" />

      {/* Main Hero Container - Vertically Centered Across Any Viewport */}
      <div className="container max-w-7xl relative z-10 px-4 sm:px-6 lg:px-8 mx-auto my-auto">
        
        {/* Asymmetric Split Layout: Left Impact Copy (7 cols) + Right Live Bot Visualizer (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 items-center py-2 sm:py-3">
          
          {/* Left Column: Epic.new Style Bold Headline & Value Pitch */}
          <div className="lg:col-span-7 text-left space-y-3.5 sm:space-y-4 lg:space-y-4.5">
            
            {/* Top Monospaced Pill Tag */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
              <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-500 animate-pulse" />
              <span>{dict.hero.badge}</span>
            </div>
            
            {/* Direct Impact Headline */}
            <h1 className="text-3xl sm:text-4xl lg:text-[2.85rem] xl:text-[3.4rem] font-black font-display tracking-[-0.03em] leading-[1.1] sm:leading-[1.06] text-zinc-900 dark:text-zinc-50">
              {dict.hero.titleLine1}{' '}
              <span className="text-emerald-600 dark:text-emerald-400 underline decoration-emerald-500/30 underline-offset-4 sm:underline-offset-6">
                {dict.hero.titleGradient}
              </span>
              {dict.hero.titleLine2}
            </h1>

            {/* Sub-headline */}
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed font-sans font-normal">
              {dict.hero.subtitle}
            </p>

            {/* Grid de 4 Bullets Táticos em Cards Neomórficos com Texto Completo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 max-w-xl text-left pt-1">
              {checklistItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2.5 text-xs lg:text-[12.5px] font-bold text-zinc-800 dark:text-zinc-200 bg-white/90 dark:bg-[#1C1C20] py-2 px-3 rounded-xl border border-zinc-200/90 dark:border-zinc-800 shadow-xs backdrop-blur-sm">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            {/* Soft Lux Dual Pill CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center pt-1.5">
              <Link
                href="/login?signup=true"
                className="btn btn-primary text-xs sm:text-[13px] font-extrabold uppercase tracking-wider py-3 px-6 sm:px-7 rounded-full shadow-lg flex items-center justify-center gap-2 hover:scale-105 cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <span>{dict.hero.ctaPrimary}</span>
                <ArrowRight className="w-3.5 h-3.5 text-white" />
              </Link>

              <Link
                href="#precos"
                className="btn btn-secondary text-xs sm:text-[13px] font-bold uppercase tracking-wider py-3 px-5 sm:px-6 rounded-full border border-zinc-300 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-emerald-500/50 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <span>{dict.hero.ctaSecondary}</span>
              </Link>
            </div>

            {/* Social Proof Strip Inspired by epic.new */}
            <div className="pt-3 border-t border-zinc-200/80 dark:border-zinc-800/80 flex flex-wrap items-center gap-3.5 sm:gap-5">
              <div className="flex items-center -space-x-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/avatars/avatar_1.jpg"
                  alt="Cliente Zelo.AI"
                  className="w-8 h-8 rounded-full object-cover border-2 border-white dark:border-zinc-950 shadow-sm ring-1 ring-emerald-500/20"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/avatars/avatar_2.jpg"
                  alt="Cliente Zelo.AI"
                  className="w-8 h-8 rounded-full object-cover border-2 border-white dark:border-zinc-950 shadow-sm ring-1 ring-emerald-500/20"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/avatars/avatar_3.jpg"
                  alt="Cliente Zelo.AI"
                  className="w-8 h-8 rounded-full object-cover border-2 border-white dark:border-zinc-950 shadow-sm ring-1 ring-emerald-500/20"
                />
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-zinc-950 font-mono font-black text-[10px] flex items-center justify-center border-2 border-white dark:border-zinc-950 shadow-sm">
                  +500
                </div>
              </div>
              
              <div className="space-y-0.5">
                <div className="flex items-center gap-1 text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                  <span className="text-xs sm:text-[13px] font-bold text-zinc-900 dark:text-zinc-100 ml-1">4.9/5.0</span>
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

      {/* Scroll Down Indicator with Pulsing Scale Animation */}
      <div className="relative z-10 flex flex-col items-center justify-center pt-1 pb-1 shrink-0">
        <Link
          href="#problema"
          aria-label="Rolar para baixo"
          className="group flex flex-col items-center gap-1 text-zinc-400 dark:text-zinc-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all duration-300 cursor-pointer"
        >
          <div className="w-8 h-8 min-w-[32px] min-h-[32px] rounded-full border border-zinc-200/90 dark:border-zinc-800/90 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md flex items-center justify-center shadow-xs group-hover:border-emerald-500/50 group-hover:bg-emerald-500/10 group-hover:shadow-md transition-all duration-300 animate-scroll-pulse">
            <ChevronDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400 transition-transform duration-300 group-hover:translate-y-0.5" />
          </div>
        </Link>
      </div>
    </section>
  );
}
