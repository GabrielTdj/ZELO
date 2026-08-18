'use client';

import { 
  Sparkles, TrendingUp, Zap, Calendar, Brain
} from 'lucide-react';
import RevealOnScroll from '@/components/RevealOnScroll';
import { getDictionary } from '@/lib/i18n';

interface BentoGridFeaturesProps {
  locale?: string;
}

export default function BentoGridFeatures({ locale = 'pt-BR' }: BentoGridFeaturesProps) {
  const dict = getDictionary(locale);
  const b = dict.bento;

  return (
    <section id="como-resolve" className="relative z-10 py-24 bg-transparent border-t border-zinc-200/80 dark:border-zinc-800/80 transition-colors">
      <div className="container max-w-7xl px-4 sm:px-6 mx-auto space-y-16">
        
        {/* Section Header */}
        <RevealOnScroll direction="up">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              <span>{b.badge}</span>
            </div>
            
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black font-display text-zinc-900 dark:text-zinc-50 tracking-[-0.035em]">
              {b.title}
            </h2>
            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
              {b.subtitle}
            </p>
          </div>
        </RevealOnScroll>

        {/* Bento Grid Assimétrico de 4 Cards Variados */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Card 1: Large Asymmetric Span 8 (CRM Memory) */}
          <RevealOnScroll direction="up" className="md:col-span-8">
            <div className="bento-card h-full flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 w-fit">
                    <Brain className="w-6 h-6 text-emerald-500" />
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    {b.card1Badge}
                  </span>
                </div>
                
                <h3 className="text-2xl sm:text-3xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                  {b.card1Title}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  {b.card1Desc}
                </p>
              </div>

              {/* Feed Simulado de Histórico CRM Memory */}
              <div className="mt-6 p-4 rounded-2xl bg-zinc-100/80 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2.5 font-mono text-xs">
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400 text-[11px]">
                  <span>{b.card1SampleLead || 'Lead: Dra. Camila S.'}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">{b.card1SampleBadge || 'Perfil Alto Ticket'}</span>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-zinc-800 dark:text-zinc-300 text-[11px] leading-relaxed">
                  &quot;{b.card1SampleText || 'Cliente prefere consultas presenciais às quintas após 18h.'}&quot;
                </div>
              </div>
            </div>
          </RevealOnScroll>

          {/* Card 2: Span 4 (Meta Lead Ads + Google Calendar Sync) */}
          <RevealOnScroll direction="up" className="md:col-span-4">
            <div className="bento-card h-full flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 w-fit">
                    <Calendar className="w-6 h-6 text-emerald-500" />
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500 text-zinc-950">
                    {b.card2Badge}
                  </span>
                </div>

                <h3 className="text-xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                  {b.card2Title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  {b.card2Desc}
                </p>
              </div>

              {/* Flowchart Visual */}
              <div className="mt-6 p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2 font-mono text-[11px]">
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                  <span>{b.card2FlowAd || 'Anúncio Meta'}</span>
                  <span className="text-emerald-500">➜</span>
                  <span>{b.card2FlowBot || 'WhatsApp Bot'}</span>
                  <span className="text-emerald-500">➜</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">{b.card2FlowCal || 'Google Calendar'}</span>
                </div>
              </div>
            </div>
          </RevealOnScroll>

          {/* Card 3: Span 4 (Winback Autônomo 7 Dias) */}
          <RevealOnScroll direction="up" className="md:col-span-4">
            <div className="bento-card h-full flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 w-fit">
                    <TrendingUp className="w-6 h-6 text-emerald-500" />
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800">
                    {b.card3Badge}
                  </span>
                </div>

                <h3 className="text-xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                  {b.card3Title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  {b.card3Desc}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-500">{b.card3MetricLabel || 'Recuperação Média:'}</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">{b.card3Metric}</span>
              </div>
            </div>
          </RevealOnScroll>

          {/* Card 4: Large Asymmetric Span 8 (Relatório Semanal no WhatsApp) */}
          <RevealOnScroll direction="up" className="md:col-span-8">
            <div className="bento-card h-full flex flex-col justify-between group">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 w-fit">
                    <Zap className="w-6 h-6 text-emerald-500" />
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    {b.card4Badge}
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                  {b.card4Title}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  {b.card4Desc}
                </p>
              </div>

              {/* Mock WhatsApp Executive Report Message Card */}
              <div className="mt-6 p-4 rounded-2xl bg-zinc-100/80 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2 font-mono text-xs shadow-sm">
                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
                  <span>{b.card4ReportTitle || '📊 Relatório Zelo.AI • Segunda 08:00'}</span>
                  <span className="text-emerald-600 dark:text-emerald-400">{b.card4ReportStatus || 'STATUS: EXCELENTE'}</span>
                </div>
                <p className="text-zinc-800 dark:text-zinc-300 text-[11px] leading-relaxed">
                  &quot;{b.card4ReportText || 'Bom dia! Na semana passada foram atendidos 142 leads. Foram agendadas 34 reuniões presenciais e a receita estimada foi de +R$ 38.400,00.'}&quot;
                </p>
              </div>
            </div>
          </RevealOnScroll>

        </div>

      </div>
    </section>
  );
}
