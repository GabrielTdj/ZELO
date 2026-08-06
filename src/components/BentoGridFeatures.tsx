'use client';

import React from 'react';
import { 
  Sparkles, TrendingUp, Zap, MessageSquare, ShieldCheck, 
  Calendar, CheckCircle2, Bot, ArrowRight, Brain, Clock, Users 
} from 'lucide-react';
import RevealOnScroll from '@/components/RevealOnScroll';
import Link from 'next/link';

import { getDictionary } from '@/lib/i18n';

interface BentoGridFeaturesProps {
  locale?: string;
}

export default function BentoGridFeatures({ locale = 'pt-BR' }: BentoGridFeaturesProps) {
  const dict = getDictionary(locale);

  return (
    <section id="recursos" className="relative z-10 py-24 bg-transparent border-t border-zinc-200/80 dark:border-zinc-800/80 transition-colors">
      <div className="container max-w-7xl px-4 sm:px-6 mx-auto space-y-16">
        
        {/* Section Header (Epic.new Inspired) */}
        <RevealOnScroll direction="up">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              <span>{dict.bento.badge}</span>
            </div>
            
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black font-display text-zinc-900 dark:text-zinc-50 tracking-[-0.035em]">
              {dict.bento.title}
            </h2>
            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
              {dict.bento.subtitle}
            </p>
          </div>
        </RevealOnScroll>

        {/* Bento Grid Assimétrico de 4 Cards Variados */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Card 1: Large Asymmetric Span 8 (CRM Memory) */}
          <RevealOnScroll direction="up" className="md:col-span-8">
            <div className="bento-card h-full flex flex-col justify-between group bg-zinc-900/90 text-white border-zinc-800 hover:border-emerald-500">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 w-fit">
                    <Brain className="w-6 h-6 text-emerald-500" />
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    MEMÓRIA CONTEXTUAL
                  </span>
                </div>
                
                <h3 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-white">
                  CRM Memory: Memória Contínua do Cliente
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed font-sans">
                  O atendente inteligente guarda preferências passadas, orçamento consultado e objeções de cada lead para interações hyper-personalizadas — sem pedir as mesmas informações duas vezes.
                </p>
              </div>

              {/* Feed Simulado de Histórico CRM Memory */}
              <div className="mt-6 p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2.5 font-mono text-xs">
                <div className="flex items-center justify-between text-zinc-400 text-[11px]">
                  <span>Lead: Dra. Camila S. (Harmonização)</span>
                  <span className="text-emerald-400 font-bold">Perfil Alto Ticket</span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 text-[11px] leading-relaxed">
                  &quot;Cliente prefere consultas presenciais às quintas após 18h. Já consultou harmonização facial em março.&quot;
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
                    INTEGRAÇÃO NATIVA
                  </span>
                </div>

                <h3 className="text-xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                  Meta Lead Ads + Google Calendar
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  Assim que o comprador preenche o formulário no Instagram, a IA inicia a conversa em &lt;5s no WhatsApp e insere a reunião no seu calendário.
                </p>
              </div>

              {/* Flowchart Visual */}
              <div className="mt-6 p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2 font-mono text-[11px]">
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Anúncio Meta</span>
                  <span className="text-emerald-500">➜</span>
                  <span>WhatsApp Bot</span>
                  <span className="text-emerald-500">➜</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">Google Calendar</span>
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
                    RESGATE AUTOMÁTICO
                  </span>
                </div>

                <h3 className="text-xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                  Winback Autônomo 7 Dias
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  Identifica contatos que deixaram de responder há 7 dias e envia mensagens contextuais no WhatsApp para retomar a negociação.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-500">Recuperação Média:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">+28.5% Vendas</span>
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
                    SEGUNDA 08:00 AM
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
                  Relatório Semanal de Lucro no WhatsApp do Dono
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
                  Toda segunda-feira de manhã o fundador recebe no seu WhatsApp o resumo de leads atendidos, reuniões confirmadas na semana e projeção de receita gerada.
                </p>
              </div>

              {/* Mock WhatsApp Executive Report Message Card */}
              <div className="mt-6 p-4 rounded-2xl bg-zinc-900 text-white border border-zinc-800 space-y-2 font-mono text-xs shadow-md">
                <div className="flex items-center justify-between text-emerald-400 text-[11px] font-bold">
                  <span>📊 Relatório Zelo.AI • Segunda 08:00</span>
                  <span>STATUS: EXCELENTE</span>
                </div>
                <p className="text-zinc-300 text-[11px] leading-relaxed">
                  &quot;Bom dia! Na semana passada foram atendidos 142 leads. Foram agendadas 34 reuniões presenciais e a receita estimada foi de +R$ 38.400,00.&quot;
                </p>
              </div>
            </div>
          </RevealOnScroll>

        </div>

      </div>
    </section>
  );
}
