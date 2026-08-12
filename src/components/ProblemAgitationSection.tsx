'use client';

import React from 'react';
import { AlertTriangle, MessageSquareOff, Moon, Clock } from 'lucide-react';
import RevealOnScroll from '@/components/RevealOnScroll';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

interface ProblemAgitationSectionProps {
  locale: SupportedLocale;
}

export default function ProblemAgitationSection({ locale }: ProblemAgitationSectionProps) {
  const dict = getDictionary(locale);

  return (
    <section id="problema" className="relative z-10 py-24 bg-zinc-950 text-white transition-colors">
      <div className="container max-w-7xl px-4 sm:px-6 mx-auto space-y-16">
        
        <RevealOnScroll direction="up">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-mono font-bold tracking-tight">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{dict.problem?.badge || 'VOCÊ SE IDENTIFICA?'}</span>
            </div>
            
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black font-display text-white tracking-[-0.035em]">
              {dict.problem?.title || 'Toda empresa que anuncia online enfrenta isso'}
            </h2>
            <p className="text-base sm:text-lg text-zinc-300 font-sans leading-relaxed">
              {dict.problem?.subtitle || 'O problema não é o anúncio. É o que acontece depois que o cliente manda mensagem.'}
            </p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <RevealOnScroll direction="up" className="md:col-span-1">
            <div className="h-full flex flex-col group bg-zinc-900 border border-zinc-800 rounded-2xl p-8 hover:border-amber-500/40 transition-colors">
              <div className="mb-6 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 w-fit">
                <MessageSquareOff className="w-6 h-6 text-amber-400" />
              </div>
              <h3 className="text-xl font-bold font-display text-white tracking-tight mb-3">
                {dict.problem?.pain1Title || 'Cliente mandou mensagem e ninguém respondeu'}
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed font-sans">
                {dict.problem?.pain1Desc || 'Enquanto você está atendendo, operando ou dormindo, dezenas de pessoas mandam mensagem e não recebem resposta. Quando você vê, já foram para o concorrente.'}
              </p>
            </div>
          </RevealOnScroll>

          <RevealOnScroll direction="up" className="md:col-span-1">
            <div className="h-full flex flex-col group bg-zinc-900 border border-zinc-800 rounded-2xl p-8 hover:border-amber-500/40 transition-colors">
              <div className="mb-6 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 w-fit">
                <Moon className="w-6 h-6 text-amber-400" />
              </div>
              <h3 className="text-xl font-bold font-display text-white tracking-tight mb-3">
                {dict.problem?.pain2Title || 'Final de semana = dinheiro jogado fora'}
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed font-sans">
                {dict.problem?.pain2Desc || 'Seus anúncios rodam sábado e domingo, mas não tem ninguém para responder. Mais de 70% das mensagens ficam sem retorno.'}
              </p>
            </div>
          </RevealOnScroll>

          <RevealOnScroll direction="up" className="md:col-span-1">
            <div className="h-full flex flex-col group bg-zinc-900 border border-zinc-800 rounded-2xl p-8 hover:border-amber-500/40 transition-colors">
              <div className="mb-6 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 w-fit">
                <Clock className="w-6 h-6 text-amber-400" />
              </div>
              <h3 className="text-xl font-bold font-display text-white tracking-tight mb-3">
                {dict.problem?.pain3Title || 'Horas perdidas negociando horário'}
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed font-sans">
                {dict.problem?.pain3Desc || 'Vai e volta infinito para combinar dia e hora de uma consulta. Quando finalmente marca, 40% não aparecem.'}
              </p>
            </div>
          </RevealOnScroll>

        </div>
      </div>
    </section>
  );
}
