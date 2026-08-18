'use client';

import React, { useState } from 'react';
import { HelpCircle, ChevronDown } from 'lucide-react';
import RevealOnScroll from '@/components/RevealOnScroll';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

interface FaqSectionProps {
  locale: SupportedLocale;
}

export default function FaqSection({ locale }: FaqSectionProps) {
  const dict = getDictionary(locale);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const faqs = [
    { q: dict.faq?.q1 || 'É difícil de configurar?', a: dict.faq?.a1 || 'Não. Você escaneia o QR Code do WhatsApp, cadastra seus serviços e preços, e em menos de 5 minutos já está funcionando. Não precisa de conhecimento técnico.' },
    { q: dict.faq?.q2 || 'Meus clientes vão perceber que é um robô?', a: dict.faq?.a2 || 'A IA do Zelo conversa de forma natural, no tom de voz da sua marca. Ela entende contexto, responde perguntas específicas sobre seus serviços e agenda consultas como uma recepcionista treinada.' },
    { q: dict.faq?.q3 || 'Funciona para o meu tipo de negócio?', a: dict.faq?.a3 || 'Sim. O Zelo funciona para qualquer negócio de serviço que receba clientes pelo WhatsApp: clínicas, consultórios, salões, imobiliárias, escritórios, academias, pet shops e muito mais.' },
    { q: dict.faq?.q4 || 'Posso continuar atendendo manualmente quando quiser?', a: dict.faq?.a4 || 'Sim. O Zelo opera em modo híbrido. Você pode assumir qualquer conversa a qualquer momento, e a IA pausa automaticamente naquela conversa. Quando você terminar, ela retoma.' },
    { q: dict.faq?.q5 || 'E se eu quiser cancelar?', a: dict.faq?.a5 || 'Sem fidelidade e sem multa. Você cancela quando quiser direto no painel, sem burocracia. Seus dados ficam disponíveis por 30 dias após o cancelamento.' },
    { q: dict.faq?.q6 || 'A IA vai substituir minha equipe?', a: dict.faq?.a6 || 'Não. O Zelo cuida do trabalho repetitivo — responder perguntas frequentes, confirmar horários, filtrar curiosos. Isso libera sua equipe para focar no atendimento presencial de alto valor que realmente fecha vendas.' }
  ];

  return (
    <section id="duvidas" className="relative z-10 py-24 bg-transparent border-t border-zinc-200/80 dark:border-zinc-800/80 transition-colors">
      <div className="container max-w-7xl px-4 sm:px-6 mx-auto space-y-16">
        
        <RevealOnScroll direction="up">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
              <HelpCircle className="w-3.5 h-3.5 text-emerald-500" />
              <span>{dict.faq?.badge || 'PERGUNTAS FREQUENTES'}</span>
            </div>
            
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black font-display text-zinc-900 dark:text-zinc-50 tracking-[-0.035em]">
              {dict.faq?.title || 'Tire suas dúvidas antes de começar'}
            </h2>
            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
              {dict.faq?.subtitle || 'Respostas diretas para as perguntas mais comuns sobre o Zelo.AI.'}
            </p>
          </div>
        </RevealOnScroll>

        <RevealOnScroll direction="up">
          <div className="max-w-3xl mx-auto" role="region" aria-label="Lista de Perguntas Frequentes">
            {faqs.map((faq, index) => (
              <div key={index} className="border-b border-zinc-200 dark:border-zinc-800 py-5">
                <button
                  type="button"
                  id={`faq-btn-${index}`}
                  aria-controls={`faq-panel-${index}`}
                  aria-expanded={openIndex === index}
                  className="w-full flex items-center justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg py-1 cursor-pointer"
                  onClick={() => toggleFaq(index)}
                >
                  <span className="font-semibold text-base text-zinc-900 dark:text-zinc-100 pr-4">
                    {faq.q}
                  </span>
                  <ChevronDown 
                    className={`w-5 h-5 text-zinc-500 shrink-0 transition-transform duration-300 ${openIndex === index ? 'rotate-180' : ''}`} 
                  />
                </button>
                <div 
                  id={`faq-panel-${index}`}
                  role="region"
                  aria-labelledby={`faq-btn-${index}`}
                  hidden={openIndex !== index}
                  className={`overflow-hidden transition-all duration-300 ${openIndex === index ? 'max-h-96 opacity-100 pt-3' : 'max-h-0 opacity-0'}`}
                >
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </RevealOnScroll>

      </div>
    </section>
  );
}
