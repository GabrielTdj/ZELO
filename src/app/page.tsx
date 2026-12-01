'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ShieldCheck,
  Zap,
  ArrowRight,
  Users,
  Smartphone,
  Globe,
  BarChart3,
  Plus,
} from 'lucide-react';
import Navbar from '@/components/navbar';
import RevealOnScroll from '@/components/RevealOnScroll';
import HomeHero from '@/components/HomeHero';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import { getDictionary, SupportedLocale } from '@/lib/i18n';
import RoiCalculatorSection from '@/components/RoiCalculatorSection';
import ComparativeSection from '@/components/ComparativeSection';
import BentoGridFeatures from '@/components/BentoGridFeatures';
import ProblemAgitationSection from '@/components/ProblemAgitationSection';
import TestimonialsSection from '@/components/TestimonialsSection';
import FaqSection from '@/components/FaqSection';
import FinalCtaSection from '@/components/FinalCtaSection';
import JsonLd from '@/components/JsonLd';
import { generateFaqSchema } from '@/lib/seo';

const supportedLocales = new Set<SupportedLocale>(['pt-BR', 'es-MX', 'es-CO', 'es-AR', 'es-ES', 'en-US']);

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

export default function ExecutiveHomePage() {
  const locale = useSyncExternalStore(subscribeToLocale, getLocaleSnapshot, getServerLocaleSnapshot);

  const setLocale = (nextLocale: SupportedLocale) => {
    window.localStorage.setItem('zelo_locale', nextLocale);
    window.dispatchEvent(new Event('zelo-locale-change'));
  };

  const dict = getDictionary(locale);

  const homeFaqs = [
    { question: dict.faq?.q1 || 'É difícil de configurar?', answer: dict.faq?.a1 || 'Não. Você escaneia o QR Code do WhatsApp e em menos de 5 minutos já está funcionando.' },
    { question: dict.faq?.q2 || 'Meus clientes vão perceber que é um robô?', answer: dict.faq?.a2 || 'A IA do Zelo conversa de forma natural, no tom de voz da sua marca.' },
    { question: dict.faq?.q3 || 'Funciona para o meu tipo de negócio?', answer: dict.faq?.a3 || 'Sim. O Zelo funciona para qualquer negócio de serviço que receba clientes pelo WhatsApp.' },
    { question: dict.faq?.q4 || 'Posso continuar atendendo manualmente?', answer: dict.faq?.a4 || 'Sim. O Zelo opera em modo híbrido e pausa automaticamente quando você assume.' },
    { question: dict.faq?.q5 || 'E se eu quiser cancelar?', answer: dict.faq?.a5 || 'Sem fidelidade e sem multa. Você cancela quando quiser direto no painel.' },
    { question: dict.faq?.q6 || 'A IA vai substituir minha equipe?', answer: dict.faq?.a6 || 'Não. O Zelo cuida do trabalho repetitivo para liberar sua equipe.' },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col bg-[var(--bg-primary)] text-zinc-900 dark:text-zinc-100 font-sans selection:bg-emerald-500/30 selection:text-white transition-colors duration-300 pb-28 md:pb-0">
      {/* Spatial Canvas Grid Background */}
      <ZeloThemeBackground />
      <JsonLd data={generateFaqSchema(homeFaqs)} />

      {/* 1. Navbar — Floating Pill Navigation Dock */}
      <Navbar currentLocale={locale} onChangeLocale={setLocale} />

      {/* Main Content Landmark */}
      <main id="main-content" className="flex-1 flex flex-col">
        {/* 2. Hero — Outcome-driven headline, CTA, product visual */}
        <HomeHero locale={locale} />

        {/* 3. Problema — Agitate the pain (PAS Framework) */}
        <ProblemAgitationSection locale={locale} />

        {/* 4. Solução — Bento Grid: Como o Zelo resolve */}
        <BentoGridFeatures locale={locale} />

        {/* 5. Como Funciona — 3 passos simples (reduz medo de complexidade) */}
        <section id="como-funciona" className="relative z-10 py-24 bg-transparent border-t border-zinc-200/80 dark:border-zinc-800/80 transition-colors">
          <div className="container max-w-7xl px-4 sm:px-6 mx-auto space-y-16">
            <RevealOnScroll direction="up">
              <div className="text-center max-w-3xl mx-auto space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
                  <Zap className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{dict.howItWorks.badge}</span>
                </div>

                <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black font-display text-zinc-900 dark:text-zinc-50 tracking-[-0.035em]">
                  {dict.howItWorks.title}
                </h2>
                <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
                  {dict.howItWorks.subtitle}
                </p>
              </div>
            </RevealOnScroll>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
              {/* Step 1 */}
              <div className="bento-card relative space-y-4 hover:border-emerald-500 transition-colors shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 font-mono font-bold text-xl flex items-center justify-center border border-emerald-500/20">
                  01
                </div>
                <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                  {dict.howItWorks.step1Title}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  {dict.howItWorks.step1Desc}
                </p>
              </div>

              {/* Step 2 */}
              <div className="bento-card relative space-y-4 hover:border-emerald-500 transition-colors shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 font-mono font-bold text-xl flex items-center justify-center border border-emerald-500/20">
                  02
                </div>
                <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                  {dict.howItWorks.step2Title}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  {dict.howItWorks.step2Desc}
                </p>
              </div>

              {/* Step 3 */}
              <div className="bento-card relative space-y-4 hover:border-emerald-500 transition-colors shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 font-mono font-bold text-xl flex items-center justify-center border border-emerald-500/20">
                  03
                </div>
                <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                  {dict.howItWorks.step3Title}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  {dict.howItWorks.step3Desc}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Comparativa — Atendimento manual vs. com Zelo */}
        <RevealOnScroll direction="up">
          <ComparativeSection locale={locale} />
        </RevealOnScroll>

        {/* 7. Calculadora de ROI — Prova interativa de valor */}
        <RevealOnScroll direction="up">
          <RoiCalculatorSection locale={locale} />
        </RevealOnScroll>

        {/* 8. Depoimentos — Social proof real */}
        <TestimonialsSection locale={locale} />

        {/* 9. Preços — Com LGPD badge integrado */}
        <section id="precos" className="relative z-10 py-24 border-t border-zinc-200/80 dark:border-zinc-800/80 bg-transparent transition-colors">
          <div className="container max-w-7xl px-4 sm:px-6 mx-auto space-y-16">
            <RevealOnScroll direction="up">
              <div className="text-center max-w-3xl mx-auto space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
                  <Zap className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{dict.plans.badge}</span>
                </div>

                <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black font-display text-zinc-900 dark:text-zinc-50 tracking-[-0.035em]">
                  {dict.plans.title}
                </h2>
                <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  {dict.plans.subtitle}
                </p>
              </div>
            </RevealOnScroll>

            {/* Grid de 4 Planos */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              {/* Plan Essencial */}
              <div className="bento-card flex flex-col justify-between hover:border-emerald-500 transition-colors shadow-sm">
                <div className="space-y-4 flex flex-col flex-1">
                  <div className="space-y-2 flex flex-col justify-start">
                    <div className="h-[32px] flex items-start">
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-wider leading-tight">
                        {dict.planFeatures?.basic?.audienceBadge || 'Negócios Locais & Autônomos'}
                      </span>
                    </div>
                    <div className="h-[32px] flex items-center">
                      <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight leading-tight">
                        {dict.plans.basicTitle}
                      </h3>
                    </div>
                    <div className="h-[36px] flex items-start">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                        {dict.plans.basicDesc}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 pb-3 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-baseline gap-1.5 min-h-[48px]">
                    <span className="text-4xl font-black font-mono tracking-tight text-zinc-900 dark:text-zinc-100">{dict.plans.basicPrice}</span>
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 font-sans">{dict.plans.perMonth}</span>
                  </div>

                  <ul className="space-y-3 pt-3 text-xs text-zinc-700 dark:text-zinc-300 font-sans flex-1">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.basic?.f1}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.basic?.f2}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.basic?.f3}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.basic?.f4}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.basic?.f5}</span>
                    </li>
                  </ul>
                </div>

                <Link
                  href="/login?signup=true&plan=basic"
                  className="btn btn-primary w-full py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider text-center flex items-center justify-center cursor-pointer rounded-xl transition-all shadow-md hover:shadow-lg mt-6 whitespace-nowrap"
                >
                  {dict.plans.selectBasic}
                </Link>
              </div>

              {/* Plan Pro (Recomendado) */}
              <div className="bento-card border-2 border-emerald-600 dark:border-emerald-500 !overflow-visible flex flex-col justify-between relative shadow-xl hover:border-emerald-500 transition-colors">
                <div className="absolute -top-3.5 right-6 px-3.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-600 dark:bg-emerald-500 text-white uppercase tracking-widest shadow-md pointer-events-none z-10">
                  {dict.plans.recommended}
                </div>

                <div className="space-y-4 flex flex-col flex-1">
                  <div className="space-y-2 flex flex-col justify-start">
                    <div className="h-[32px] flex items-start">
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-wider leading-tight">
                        {dict.planFeatures?.intermediate?.audienceBadge || 'Empresas em Expansão & Vendas'}
                      </span>
                    </div>
                    <div className="h-[32px] flex items-center">
                      <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight leading-tight">
                        {dict.plans.intermediateTitle}
                      </h3>
                    </div>
                    <div className="h-[36px] flex items-start">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                        {dict.plans.intermediateDesc}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 pb-3 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-baseline gap-1.5 min-h-[48px]">
                    <span className="text-4xl font-black font-mono tracking-tight text-emerald-600 dark:text-emerald-400">{dict.plans.intermediatePrice}</span>
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 font-sans">{dict.plans.perMonth}</span>
                  </div>

                  <ul className="space-y-3 pt-3 text-xs text-zinc-700 dark:text-zinc-300 font-sans flex-1">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span><strong>{dict.planFeatures?.intermediate?.f1}</strong></span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.intermediate?.f2}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.intermediate?.f3}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.intermediate?.f4}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.intermediate?.f5}</span>
                    </li>
                    {dict.planFeatures?.intermediate?.f6 && (
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{dict.planFeatures?.intermediate?.f6}</span>
                      </li>
                    )}
                  </ul>
                </div>

                <Link
                  href="/login?signup=true&plan=intermediate"
                  className="btn btn-primary w-full py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider text-center flex items-center justify-center cursor-pointer rounded-xl transition-all shadow-md hover:shadow-lg mt-6 whitespace-nowrap"
                >
                  {dict.plans.selectIntermediate}
                </Link>
              </div>

              {/* Plan Premium */}
              <div className="bento-card flex flex-col justify-between hover:border-emerald-500 transition-colors shadow-sm">
                <div className="space-y-4 flex flex-col flex-1">
                  <div className="space-y-2 flex flex-col justify-start">
                    <div className="h-[32px] flex items-start">
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-wider leading-tight">
                        {dict.planFeatures?.premium?.audienceBadge || 'Empresas Alto Ticket & Clínicas'}
                      </span>
                    </div>
                    <div className="h-[32px] flex items-center">
                      <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight leading-tight">
                        {dict.plans.premiumTitle}
                      </h3>
                    </div>
                    <div className="h-[36px] flex items-start">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                        {dict.plans.premiumDesc}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 pb-3 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-baseline gap-1.5 min-h-[48px]">
                    <span className="text-4xl font-black font-mono tracking-tight text-zinc-900 dark:text-zinc-100">{dict.plans.premiumPrice}</span>
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 font-sans">{dict.plans.perMonth}</span>
                  </div>

                  <ul className="space-y-3 pt-3 text-xs text-zinc-700 dark:text-zinc-300 font-sans flex-1">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span><strong>{dict.planFeatures?.premium?.f1}</strong></span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.premium?.f2}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.premium?.f3}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.premium?.f4}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.premium?.f5}</span>
                    </li>
                  </ul>
                </div>

                <Link
                  href="/login?signup=true&plan=premium"
                  className="btn btn-primary w-full py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider text-center flex items-center justify-center cursor-pointer rounded-xl transition-all shadow-md hover:shadow-lg mt-6 whitespace-nowrap"
                >
                  {dict.plans.selectPremium}
                </Link>
              </div>

              {/* Plan Growth Ads */}
              <div className="bento-card flex flex-col justify-between hover:border-emerald-500 transition-colors shadow-sm">
                <div className="space-y-4 flex flex-col flex-1">
                  <div className="space-y-2 flex flex-col justify-start">
                    <div className="h-[32px] flex items-start">
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-wider leading-tight">
                        {dict.planFeatures?.growth?.audienceBadge || 'Agências & Gestores de Tráfego'}
                      </span>
                    </div>
                    <div className="h-[32px] flex items-center">
                      <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight leading-tight">
                        {dict.plans.growthTitle}
                      </h3>
                    </div>
                    <div className="h-[36px] flex items-start">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                        {dict.plans.growthDesc}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 pb-3 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-baseline gap-1.5 min-h-[48px]">
                    <span className="text-4xl font-black font-mono tracking-tight text-zinc-900 dark:text-zinc-100">{dict.plans.growthPrice}</span>
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 font-sans">{dict.plans.perMonth}</span>
                  </div>

                  <ul className="space-y-3 pt-3 text-xs text-zinc-700 dark:text-zinc-300 font-sans flex-1">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.growth?.f1}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.growth?.f2}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.growth?.f3}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.growth?.f4}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{dict.planFeatures?.growth?.f5}</span>
                    </li>
                  </ul>
                </div>

                <Link
                  href="/login?signup=true&plan=growth_media_ads"
                  className="btn btn-primary w-full py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider text-center flex items-center justify-center cursor-pointer rounded-xl transition-all shadow-md hover:shadow-lg mt-6 whitespace-nowrap"
                >
                  {dict.plans.selectGrowth}
                </Link>
              </div>
            </div>

            {/* Add-ons & Módulos Extras */}
            {dict.addons && (
              <RevealOnScroll direction="up">
                <div className="space-y-8 pt-6 border-t border-zinc-200 dark:border-zinc-800">
                  <div className="text-center max-w-2xl mx-auto space-y-2">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-mono font-bold tracking-tight">
                      <Plus className="w-3 h-3 text-emerald-500" />
                      <span>{dict.addons.badge}</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                      {dict.addons.title}
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 font-sans">
                      {dict.addons.subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Addon 1: Extra User */}
                    <div className="bento-card bg-zinc-50/70 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl flex flex-col justify-between hover:border-emerald-500/50 hover:shadow-md transition-all group">
                      <div className="space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                          <Users className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold font-display text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-500 transition-colors">
                            {dict.addons.extraUserTitle}
                          </h4>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed font-sans">
                            {dict.addons.extraUserDesc}
                          </p>
                        </div>
                      </div>
                      <div className="pt-4 mt-3 border-t border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-black text-emerald-600 dark:text-emerald-400">
                          {dict.addons.extraUserPrice}
                        </span>
                        <Link
                          href="/login?signup=true&addon=extra_user"
                          className="inline-flex items-center justify-center text-center gap-1.5 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors py-1.5 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-emerald-500/10 border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500/30"
                        >
                          <span className="text-center leading-tight">{dict.addons.addCta}</span>
                          <ArrowRight className="w-3 h-3 shrink-0" />
                        </Link>
                      </div>
                    </div>

                    {/* Addon 2: Extra WhatsApp */}
                    <div className="bento-card bg-zinc-50/70 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl flex flex-col justify-between hover:border-emerald-500/50 hover:shadow-md transition-all group">
                      <div className="space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                          <Smartphone className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold font-display text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-500 transition-colors">
                            {dict.addons.extraWhatsappTitle}
                          </h4>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed font-sans">
                            {dict.addons.extraWhatsappDesc}
                          </p>
                        </div>
                      </div>
                      <div className="pt-4 mt-3 border-t border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-black text-emerald-600 dark:text-emerald-400">
                          {dict.addons.extraWhatsappPrice}
                        </span>
                        <Link
                          href="/login?signup=true&addon=extra_whatsapp"
                          className="inline-flex items-center justify-center text-center gap-1.5 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors py-1.5 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-emerald-500/10 border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500/30"
                        >
                          <span className="text-center leading-tight">{dict.addons.addCta}</span>
                          <ArrowRight className="w-3 h-3 shrink-0" />
                        </Link>
                      </div>
                    </div>

                    {/* Addon 3: Landing Page */}
                    <div className="bento-card bg-zinc-50/70 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl flex flex-col justify-between hover:border-emerald-500/50 hover:shadow-md transition-all group">
                      <div className="space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                          <Globe className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold font-display text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-500 transition-colors">
                            {dict.addons.lpAddonTitle}
                          </h4>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed font-sans">
                            {dict.addons.lpAddonDesc}
                          </p>
                        </div>
                      </div>
                      <div className="pt-4 mt-3 border-t border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-black text-emerald-600 dark:text-emerald-400">
                          {dict.addons.lpAddonPrice}
                        </span>
                        <Link
                          href="/login?signup=true&addon=lp_addon"
                          className="inline-flex items-center justify-center text-center gap-1.5 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors py-1.5 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-emerald-500/10 border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500/30"
                        >
                          <span className="text-center leading-tight">{dict.addons.addCta}</span>
                          <ArrowRight className="w-3 h-3 shrink-0" />
                        </Link>
                      </div>
                    </div>

                    {/* Addon 4: Traffic & Attribution */}
                    <div className="bento-card bg-zinc-50/70 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl flex flex-col justify-between hover:border-emerald-500/50 hover:shadow-md transition-all group">
                      <div className="space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                          <BarChart3 className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold font-display text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-500 transition-colors">
                            {dict.addons.trafficAddonTitle}
                          </h4>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed font-sans">
                            {dict.addons.trafficAddonDesc}
                          </p>
                        </div>
                      </div>
                      <div className="pt-4 mt-3 border-t border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-black text-emerald-600 dark:text-emerald-400">
                          {dict.addons.trafficAddonPrice}
                        </span>
                        <Link
                          href="/login?signup=true&addon=traffic_addon"
                          className="inline-flex items-center justify-center text-center gap-1.5 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors py-1.5 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-emerald-500/10 border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500/30"
                        >
                          <span className="text-center leading-tight">{dict.addons.addCta}</span>
                          <ArrowRight className="w-3 h-3 shrink-0" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </RevealOnScroll>
            )}

            {/* LGPD Trust Badge — integrado na seção de preços */}
            <RevealOnScroll direction="up">
              <div className="bento-card flex flex-col md:flex-row items-center justify-between gap-6 hover:border-emerald-500 transition-colors shadow-lg">
                <div className="flex items-start gap-5">
                  <div className="p-4 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 shrink-0">
                    <ShieldCheck className="w-8 h-8 text-emerald-500" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                      {dict.plans.lgpdTitle}
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans max-w-2xl">
                      {dict.plans.lgpdDesc}
                    </p>
                  </div>
                </div>
                <span className="px-5 py-2.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/20 text-xs font-mono text-emerald-600 dark:text-emerald-400 font-extrabold shrink-0">
                  {dict.plans.lgpdBadge}
                </span>
              </div>
            </RevealOnScroll>
          </div>
        </section>

        {/* 10. FAQ — Handling de objeções */}
        <FaqSection locale={locale} />

        {/* 11. CTA Final — Última oportunidade de conversão */}
        <FinalCtaSection locale={locale} />
      </main>

      {/* Barra Flutuante Mobile (Sticky Mobile CTA Bar) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 p-3.5 px-4 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800 shadow-2xl flex items-center justify-between gap-3">
        <div className="flex flex-col pl-1 min-w-0">
          <span className="text-[10px] font-mono font-semibold text-zinc-400 uppercase tracking-wider truncate">
            {locale === 'pt-BR' ? 'SEM FIDELIDADE' : locale === 'en-US' ? 'NO CONTRACT' : 'SIN PERMANENCIA'}
          </span>
          <span className="text-xs sm:text-sm font-bold font-mono text-emerald-400">
            {dict.plans.basicPrice}{dict.plans.perMonth}
          </span>
        </div>
        <Link
          href="/login?signup=true"
          className="py-2.5 px-5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-display text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm shrink-0 whitespace-nowrap transition-all active:scale-[0.98]"
        >
          <span>{dict.nav.signup}</span>
          <ArrowRight className="w-3.5 h-3.5 text-white" />
        </Link>
      </div>

      {/* Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 py-12 bg-transparent text-zinc-600 dark:text-zinc-400 transition-colors">
        <div className="container max-w-7xl px-4 mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500 font-sans">
          <p>© {new Date().getFullYear()} Zelo.AI. {dict.footer.rights}</p>
          <div className="flex items-center gap-4">
            <Link href="/privacidade" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              {dict.footer.privacy}
            </Link>
            <Link href="/termos" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              {dict.footer.terms}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
