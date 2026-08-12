'use client';

import React from 'react';
import { 
  XCircle, CheckCircle2, Clock, Zap, DollarSign, Calendar, 
  TrendingUp, Sparkles, ArrowRight, ShieldAlert, BarChart3
} from 'lucide-react';
import { SupportedLocale, formatCurrency } from '@/lib/i18n';

interface RoiComparisonBlockProps {
  className?: string;
  showCta?: boolean;
  ctaText?: string;
  ctaHref?: string;
  title?: string;
  subtitle?: string;
  locale?: SupportedLocale;
}

export default function RoiComparisonBlock({
  className = '',
  showCta = true,
  ctaText = 'Economizar 88% com Zelo Autopilot',
  ctaHref = '/checkout?plan=intermediate',
  title = 'Análise de Investimento: Services as Software',
  subtitle = 'PMEs gastam R$ 2.500 a R$ 5.000/mês com serviços terceirizados lentos. Veja a comparação direta:',
  locale = 'pt-BR'
}: RoiComparisonBlockProps) {
  const traditionalCost = 3500;
  const zeloCost = 399;
  const savingsPercent = Math.round(((traditionalCost - zeloCost) / traditionalCost) * 100);
  const annualSavings = (traditionalCost - zeloCost) * 12;

  const traditionalSpecs = [
    {
      label: 'Custo Mensal Estimado',
      value: 'R$ 3.500+/mês',
      detail: 'Mensalidade da agência + salário SDR + comissões',
      icon: DollarSign,
      negative: true
    },
    {
      label: 'Tempo Médio de Resposta',
      value: '2h a 6h',
      detail: 'Leads qualificados esfriam enquanto aguardam retorno',
      icon: Clock,
      negative: true
    },
    {
      label: 'Garantia de Preenchimento',
      value: '0% de Garantia',
      detail: 'Faltas e no-shows sem acompanhamento automático',
      icon: ShieldAlert,
      negative: true
    },
    {
      label: 'Inteligência de Dados & ROI',
      value: 'Relatórios Manuais Fim de Mês',
      detail: 'Planilhas estáticas sem atribuição em tempo real',
      icon: XCircle,
      negative: true
    }
  ];

  const zeloSpecs = [
    {
      label: 'Custo Zelo Autopilot',
      value: formatCurrency(399, locale) + '/mês',
      detail: `Economia de ~${savingsPercent}% (${formatCurrency(annualSavings, locale)}/ano economizados)`,
      icon: Zap,
      badge: `~${savingsPercent}% Economia`
    },
    {
      label: 'Tempo de Resposta Instantâneo',
      value: '< 10 segundos (24/7)',
      detail: 'Atendimento imediato no pico de interesse do lead',
      icon: Clock,
      badge: '720x Mais Rápido'
    },
    {
      label: 'Agendamento Executivo Direct-to-Calendar',
      value: 'Google Calendar 100% Sync',
      detail: 'Convites .ics automáticos e confirmação no WhatsApp',
      icon: Calendar,
      badge: 'Zero No-Show'
    },
    {
      label: 'Atribuição de Lucro & Métricas',
      value: 'Atribuição de ROI 1:1 Ao Vivo',
      detail: 'Painel em tempo real conectando anúncios a vendas reais',
      icon: BarChart3,
      badge: 'Transparência Total'
    }
  ];

  return (
    <div className={`w-full ${className}`}>
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
          Análise de Retorno sobre Investimento (ROI)
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold font-syne text-white tracking-tight">
          {title}
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed font-sans max-w-2xl mx-auto">
          {subtitle}
        </p>
      </div>

      {/* Grid Comparativo Lado a Lado */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Card 1: Modo Tradicional (Agência + SDR) */}
        <div className="p-6 md:p-8 rounded-3xl border border-zinc-800 bg-zinc-950/70 backdrop-blur-xl flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-5 border-b border-zinc-800/80">
              <div>
                <span className="text-[11px] font-mono uppercase text-zinc-500 font-bold tracking-wider block">
                  Serviços Terceirizados Tradicionais
                </span>
                <h3 className="text-xl font-bold font-syne text-zinc-200 mt-1">
                  Agência de Marketing + SDR Humano
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-mono font-bold shrink-0">
                Alto Custo & Lentidão
              </span>
            </div>

            <div className="space-y-4">
              {traditionalSpecs.map((spec, idx) => {
                const Icon = spec.icon;
                return (
                  <div 
                    key={idx} 
                    className="p-4 rounded-2xl bg-zinc-900/40 border border-zinc-800/60 flex items-start gap-3.5 transition-all"
                  >
                    <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">{spec.label}</span>
                      </div>
                      <h4 className="text-sm font-bold font-syne text-rose-300">{spec.value}</h4>
                      <p className="text-xs text-zinc-400 font-sans leading-relaxed">{spec.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-800/80 text-xs font-mono text-zinc-500 text-center">
            Custo Anual Estimado: <span className="text-rose-400 font-bold font-mono">R$ 42.000+/ano</span> em mão de obra e taxas
          </div>
        </div>

        {/* Card 2: Zelo Autopilot (High Performance) */}
        <div className="p-6 md:p-8 rounded-3xl border-2 border-emerald-500/30 bg-emerald-500/10 backdrop-blur-xl shadow-xl shadow-emerald-950/20 flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
          
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-5 border-b border-emerald-500/20">
              <div>
                <span className="text-[11px] font-mono uppercase text-emerald-400 font-bold tracking-wider block flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" /> Software As A Service
                </span>
                <h3 className="text-xl font-bold font-syne text-white mt-1">
                  Zelo Autopilot Commercial Agent
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold tracking-wider uppercase shrink-0 shadow-sm animate-pulse">
                ★ 88% Economia
              </span>
            </div>

            <div className="space-y-4">
              {zeloSpecs.map((spec, idx) => {
                const Icon = spec.icon;
                return (
                  <div 
                    key={idx} 
                    className="p-4 rounded-2xl bg-zinc-950/80 border border-emerald-500/30 flex items-start gap-3.5 transition-all shadow-md"
                  >
                    <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="space-y-1 w-full">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">{spec.label}</span>
                        {spec.badge && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold">
                            {spec.badge}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold font-syne text-emerald-400">{spec.value}</h4>
                      <p className="text-xs text-zinc-300 font-sans leading-relaxed">{spec.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-emerald-500/20">
            <div className="flex items-center justify-between text-xs font-mono text-emerald-300 px-1">
              <span>Custo Anual Zelo: <strong className="text-white font-mono">{formatCurrency(4788, locale)}/ano</strong></span>
              <span className="text-emerald-400 font-bold bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30">
                Economia Líquida: {formatCurrency(annualSavings, locale)}/ano
              </span>
            </div>

            {showCta && (
              <a
                href={ctaHref}
                className="w-full py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-bold font-syne text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer"
              >
                <span>{ctaText}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
