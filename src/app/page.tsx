'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  CheckCircle2, ShieldCheck, Zap, 
  ArrowRight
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

export default function ExecutiveHomePage() {
  const [locale, setLocale] = useState<SupportedLocale>('pt-BR');

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? (localStorage.getItem('zelo_locale') as SupportedLocale) : null;
    if (stored) {
      Promise.resolve().then(() => {
        setLocale(stored);
      });
    }
  }, []);

  const dict = getDictionary(locale);

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col bg-[var(--bg-primary)] text-zinc-900 dark:text-zinc-100 font-sans selection:bg-emerald-500/30 selection:text-white transition-colors duration-300 pb-16 md:pb-0">
      {/* Spatial Canvas Grid Background */}
      <ZeloThemeBackground />

      {/* 1. Navbar — Floating Pill Navigation Dock */}
      <Navbar currentLocale={locale} onChangeLocale={setLocale} />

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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Plan Essencial */}
            <div className="bento-card space-y-6 flex flex-col justify-between hover:border-emerald-500 transition-colors shadow-sm">
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 font-bold uppercase">Negócios Locais &amp; Autônomos</span>
                  <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">{dict.plans.basicTitle}</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{dict.plans.basicDesc}</p>
                </div>

                <div className="pt-2">
                  <span className="text-4xl font-black font-mono text-zinc-900 dark:text-zinc-100">{dict.plans.basicPrice}</span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">{dict.plans.perMonth}</span>
                </div>

                <ul className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 font-sans">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Atendente no WhatsApp + Instagram</strong> (resposta em &lt;10s)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Responde dúvidas sobre serviços e preços 24/7</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Agendamento automático</strong> no Google Calendar</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Filtra compradores reais de curiosos</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>300 atendimentos</strong>/mês</span>
                  </li>
                </ul>
              </div>

              <Link
                href="/checkout?plan=basic"
                className="btn btn-primary w-full py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider text-center block cursor-pointer whitespace-nowrap"
              >
                {dict.plans.selectBasic}
              </Link>
            </div>

            {/* Plan Crescimento (Recomendado) */}
            <div className="bento-card border-2 border-emerald-500 bg-zinc-900 text-white space-y-6 flex flex-col justify-between relative shadow-xl hover:border-emerald-400 transition-colors">
              <div className="absolute -top-3.5 right-6 px-3.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500 text-zinc-950 uppercase tracking-widest shadow-md">
                {dict.plans.recommended}
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-xs font-mono text-emerald-400 font-bold uppercase">Empresas em Expansão</span>
                  <h3 className="text-2xl font-bold font-display text-white tracking-tight">{dict.plans.intermediateTitle}</h3>
                  <p className="text-xs text-zinc-400">{dict.plans.intermediateDesc}</p>
                </div>

                <div className="pt-2">
                  <span className="text-4xl font-black font-mono text-emerald-400">{dict.plans.intermediatePrice}</span>
                  <span className="text-xs text-zinc-400">{dict.plans.perMonth}</span>
                </div>

                <ul className="space-y-3 pt-4 border-t border-zinc-800 text-xs text-zinc-300 font-sans">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Tudo do Plano Essencial</strong></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Captura instantânea de leads Meta Ads em &lt;5s</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Criador de Posts &amp; Carrosséis</strong> em 1 clique</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Gerador de textos para anúncios com IA</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Painel de ROI real</strong> por anúncio</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>1.500 atendimentos</strong>/mês</span>
                  </li>
                </ul>
              </div>

              <Link
                href="/checkout?plan=intermediate"
                className="btn btn-primary w-full py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider text-center block cursor-pointer whitespace-nowrap"
              >
                {dict.plans.selectIntermediate}
              </Link>
            </div>

            {/* Plan Profissional */}
            <div className="bento-card space-y-6 flex flex-col justify-between hover:border-emerald-500 transition-colors shadow-sm">
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 font-bold uppercase">Empresas Alto Ticket &amp; Clínicas</span>
                  <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">{dict.plans.premiumTitle}</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{dict.plans.premiumDesc}</p>
                </div>

                <div className="pt-2">
                  <span className="text-4xl font-black font-mono text-zinc-900 dark:text-zinc-100">{dict.plans.premiumPrice}</span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">{dict.plans.perMonth}</span>
                </div>

                <ul className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 font-sans">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Tudo do Plano Crescimento</strong></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Página de Vendas Exclusiva</strong> (/lp/sua-empresa)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>IA treinada com o <strong>tom de voz exato</strong> da empresa</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Gerente dedicado + Suporte prioritário SLA 1h</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span><strong>Atendimentos ilimitados</strong> (até 10.000 msgs/mês)</span>
                  </li>
                </ul>
              </div>

              <Link
                href="/checkout?plan=premium"
                className="btn btn-primary w-full py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider text-center block cursor-pointer whitespace-nowrap"
              >
                {dict.plans.selectPremium}
              </Link>
            </div>

            {/* Plan Tráfego */}
            <div className="bento-card space-y-6 flex flex-col justify-between hover:border-emerald-500 transition-colors shadow-sm">
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 font-bold uppercase">Agências &amp; Gestores de Tráfego</span>
                  <h3 className="text-2xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">{dict.plans.growthTitle}</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{dict.plans.growthDesc}</p>
                </div>

                <div className="pt-2">
                  <span className="text-4xl font-black font-mono text-zinc-900 dark:text-zinc-100">{dict.plans.growthPrice}</span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">{dict.plans.perMonth}</span>
                </div>

                <ul className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 font-sans">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Gerador de anúncios e textos persuasivos (Meta/Google)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Relatório de vendas e ROI por anúncio</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Estúdio de carrosséis para redes sociais</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Conecta com seu site ou landing page</span>
                  </li>
                </ul>
              </div>

              <Link
                href="/checkout?plan=growth_media_ads"
                className="btn btn-primary w-full py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider text-center block cursor-pointer whitespace-nowrap"
              >
                {dict.plans.selectGrowth}
              </Link>
            </div>
          </div>

          {/* LGPD Trust Badge — integrado na seção de preços */}
          <RevealOnScroll direction="up">
            <div className="bento-card bg-zinc-900 text-white border-zinc-800 flex flex-col md:flex-row items-center justify-between gap-6 hover:border-emerald-500 transition-colors shadow-lg">
              <div className="flex items-start gap-5">
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shrink-0">
                  <ShieldCheck className="w-8 h-8 text-emerald-500" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold font-display text-white tracking-tight">
                    {dict.plans.lgpdTitle}
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed font-sans max-w-2xl">
                    {dict.plans.lgpdDesc}
                  </p>
                </div>
              </div>
              <span className="px-5 py-2.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono text-emerald-400 font-extrabold shrink-0">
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

      {/* Barra Flutuante Mobile (Sticky Mobile CTA Bar) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 p-3 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800 shadow-2xl flex items-center justify-between gap-3">
        <div className="flex flex-col pl-2">
          <span className="text-[10px] font-mono text-zinc-400 uppercase">{dict.plans.badge}</span>
          <span className="text-xs font-bold font-mono text-emerald-400">{dict.plans.basicTitle} {dict.plans.basicPrice}{dict.plans.perMonth}</span>
        </div>
        <Link
          href="/login?signup=true"
          className="py-2.5 px-5 rounded-full bg-emerald-500 text-zinc-950 hover:bg-emerald-600 font-display text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm shrink-0 whitespace-nowrap"
        >
          <span>{dict.nav.signup}</span>
          <ArrowRight className="w-3.5 h-3.5 text-zinc-950" />
        </Link>
      </div>

      {/* Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 py-12 bg-transparent text-zinc-600 dark:text-zinc-400 transition-colors">
        <div className="container max-w-7xl px-4 mx-auto text-center text-xs text-zinc-500 space-y-2 font-sans">
          <p>© {new Date().getFullYear()} Zelo.AI. {dict.footer.rights}</p>
        </div>
      </footer>
    </div>
  );
}
