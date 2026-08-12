'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import RevealOnScroll from '@/components/RevealOnScroll';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

interface FinalCtaSectionProps {
  locale: SupportedLocale;
}

export default function FinalCtaSection({ locale }: FinalCtaSectionProps) {
  const dict = getDictionary(locale);

  return (
    <section id="comecar" className="relative z-10 py-24 bg-gradient-to-br from-emerald-600 to-emerald-700 dark:from-emerald-700 dark:to-emerald-900 overflow-hidden">
      
      {/* Subtle background pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent opacity-50"></div>
      
      <div className="container max-w-2xl px-4 sm:px-6 mx-auto relative z-10">
        <RevealOnScroll direction="up">
          <div className="text-center space-y-8">
            <h2 className="text-3xl sm:text-5xl font-black font-display text-white tracking-[-0.035em]">
              {dict.finalCta?.title || 'Seu próximo cliente está mandando mensagem agora. Quem vai responder?'}
            </h2>
            
            <p className="text-base sm:text-lg text-emerald-100 font-sans leading-relaxed">
              {dict.finalCta?.subtitle || 'Configure em 5 minutos e nunca mais perca uma venda por demora no WhatsApp.'}
            </p>
            
            <div className="pt-4 space-y-4">
              <Link 
                href="/login?signup=true"
                className="inline-flex items-center justify-center gap-2 py-4 px-8 bg-white hover:bg-zinc-50 text-emerald-700 text-sm font-bold font-sans rounded-full transition-transform hover:scale-105 shadow-xl"
              >
                {dict.finalCta?.cta || 'Começar Agora — Sem Fidelidade'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              
              <p className="text-xs text-emerald-200 opacity-80 font-sans mt-4">
                {dict.finalCta?.trust || 'Sem fidelidade · Configuração em 5 min · Suporte humano em português'}
              </p>
            </div>
          </div>
        </RevealOnScroll>
      </div>
    </section>
  );
}
