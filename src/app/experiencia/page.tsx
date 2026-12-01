'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Sparkles,
  Zap,
  ArrowRight,
} from 'lucide-react';
import RevealOnScroll from '@/components/RevealOnScroll';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import NeuralBrainVisualizer from '@/components/NeuralBrainVisualizer';
import ThemeToggle from '@/components/ThemeToggle';
import LanguageSelector from '@/components/LanguageSelector';
import { getDictionary, SupportedLocale, formatCurrency } from '@/lib/i18n';

const supportedLocales = new Set<SupportedLocale>(['pt-BR', 'en-US', 'es-ES', 'es-MX', 'es-CO', 'es-AR']);

function subscribeToLocale(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener('zelo-locale-change', onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener('zelo-locale-change', onStoreChange);
  };
}

function getLocaleSnapshot(): SupportedLocale {
  const stored = window.localStorage.getItem('zelo_locale') as SupportedLocale | null;
  return stored && supportedLocales.has(stored) ? stored : 'pt-BR';
}

function getServerLocaleSnapshot(): SupportedLocale {
  return 'pt-BR';
}

export default function ExperiencePage() {
  const locale = useSyncExternalStore(subscribeToLocale, getLocaleSnapshot, getServerLocaleSnapshot);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);

  const setLocale = (nextLocale: SupportedLocale) => {
    window.localStorage.setItem('zelo_locale', nextLocale);
    window.dispatchEvent(new Event('zelo-locale-change'));
  };

  const dict = getDictionary(locale);

  const leadsCount = 100 * speedMultiplier;
  const timeSaved = Math.round((leadsCount * 15) / 60);
  const economy = timeSaved * 25 + 200;

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col bg-[var(--bg-primary)] text-[var(--fg-primary)] font-sans transition-colors duration-300">
      <ZeloThemeBackground />

      {/* Floating Pill Dock Header */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-6xl">
        <div className="floating-dock-pill py-2.5 px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-xs font-extrabold font-display hover:text-emerald-500 transition-colors cursor-pointer min-h-[44px]">
            <ArrowLeft className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{dict.comparison?.traditionalWay ? (locale.startsWith('es') ? 'Volver al Inicio' : locale.startsWith('en') ? 'Back to Home' : 'Voltar para o Início') : 'Voltar para o Início'}</span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSelector currentLocale={locale} onChangeLocale={setLocale} />
            <ThemeToggle />
            <Link href="/login" className="hidden sm:inline-flex text-xs font-bold font-display px-3.5 py-1.5 rounded-full border border-[var(--border-color)] text-[var(--fg-primary)] hover:border-emerald-500 transition-colors">
              {dict.nav.login}
            </Link>
            <Link href="/login?signup=true" className="btn btn-primary text-xs font-extrabold uppercase py-2 px-5 rounded-full shadow-sm flex items-center gap-1.5">
              <span>{dict.nav.signup}</span>
              <ArrowRight className="w-3.5 h-3.5 text-white" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Experience Showcase */}
      <main id="main-content" className="relative z-10 pt-32 pb-20 px-4">
        <div className="container max-w-5xl mx-auto space-y-12 text-center">
          <RevealOnScroll direction="up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold">
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-emerald-500" />
              <span>{dict.visualizer?.headerBadge ? `${dict.visualizer.headerBadge} • ${dict.visualizer.headerTitle}` : 'SIMULADOR AO VIVO'}</span>
            </div>
          </RevealOnScroll>

          <RevealOnScroll direction="up" delay={100}>
            <h1 className="text-4xl sm:text-6xl font-black font-display text-[var(--fg-primary)] tracking-[-0.035em] leading-tight">
              {dict.hero.titleLine1} <br />
              <span className="text-emerald-500">{dict.hero.titleGradient}</span>
            </h1>
          </RevealOnScroll>

          {/* Embedded Brain Telemetry */}
          <NeuralBrainVisualizer locale={locale} />

          {/* Interactive Flow Rate Controller */}
          <RevealOnScroll direction="up" delay={300}>
            <div className="bento-card max-w-2xl mx-auto space-y-6 text-left shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold uppercase flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-emerald-500" /> {dict.calculator?.badge || 'SIMULADOR DE ESCALA'}
                </span>
                <span className="text-xs font-mono text-[var(--fg-secondary)] font-bold">Speed: {speedMultiplier}x</span>
              </div>

              <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={speedMultiplier}
                onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
                aria-label="Ajustar velocidade de simulação"
                aria-valuemin={1}
                aria-valuemax={5}
                aria-valuenow={speedMultiplier}
                className="w-full cursor-pointer accent-emerald-500"
              />

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[var(--border-color)] text-center font-mono">
                <div>
                  <span className="text-[10px] text-[var(--fg-secondary)] uppercase block font-bold">{dict.hero.metricsLeads}</span>
                  <p className="text-2xl font-bold text-[var(--fg-primary)]" suppressHydrationWarning>{leadsCount}</p>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--fg-secondary)] uppercase block font-bold">{dict.hero.metricsHours}</span>
                  <p className="text-2xl font-bold text-emerald-500" suppressHydrationWarning>{timeSaved}h</p>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--fg-secondary)] uppercase block font-bold">{dict.calculator.moneySaved}</span>
                  <p className="text-2xl font-bold text-emerald-500" suppressHydrationWarning>{formatCurrency(economy, locale)}</p>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </main>
    </div>
  );
}
