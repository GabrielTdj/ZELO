'use client';

import React from 'react';
import { Quote, Star } from 'lucide-react';
import RevealOnScroll from '@/components/RevealOnScroll';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

interface TestimonialsSectionProps {
  locale: SupportedLocale;
}

export default function TestimonialsSection({ locale }: TestimonialsSectionProps) {
  const dict = getDictionary(locale);

  return (
    <section id="depoimentos" className="relative z-10 py-24 bg-transparent border-t border-zinc-200/80 dark:border-zinc-800/80 transition-colors">
      <div className="container max-w-7xl px-4 sm:px-6 mx-auto space-y-16">
        
        <RevealOnScroll direction="up">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
              <Quote className="w-3.5 h-3.5 text-emerald-500" />
              <span>{dict.testimonials?.badge || 'O QUE DIZEM NOSSOS CLIENTES'}</span>
            </div>
            
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black font-display text-zinc-900 dark:text-zinc-50 tracking-[-0.035em]">
              {dict.testimonials?.title || 'Resultados reais de empresas como a sua'}
            </h2>
            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
              {dict.testimonials?.subtitle || 'Veja como empresas de serviço estão economizando tempo e fechando mais clientes com o Zelo.'}
            </p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <RevealOnScroll direction="up" className="md:col-span-1">
            <div className="bento-card h-full flex flex-col justify-between group">
              <div className="space-y-6">
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-amber-400" fill="currentColor" />
                  ))}
                </div>
                <p className="text-base italic text-zinc-700 dark:text-zinc-300 leading-relaxed font-sans">
                  &quot;{dict.testimonials?.t1Quote || 'Antes eu perdia pelo menos 3 clientes por semana porque não conseguia responder rápido. Com o Zelo, minha agenda está sempre cheia e eu nem preciso ficar no celular.'}&quot;
                </p>
                <div className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
                  {dict.testimonials?.t1Metric || '+34 agendamentos/mês'}
                </div>
              </div>
              
              <div className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/testimonials/dra_beatriz.jpg"
                  alt={dict.testimonials?.t1Name || 'Dra. Beatriz Fontana'}
                  className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500/30 shadow-md shrink-0"
                />
                <div>
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{dict.testimonials?.t1Name || 'Dra. Beatriz Fontana'}</h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{dict.testimonials?.t1Role || 'Instituto Fontana de Dermatologia • São Paulo (Jardins)'}</p>
                </div>
              </div>
            </div>
          </RevealOnScroll>

          <RevealOnScroll direction="up" className="md:col-span-1">
            <div className="bento-card h-full flex flex-col justify-between group">
              <div className="space-y-6">
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-amber-400" fill="currentColor" />
                  ))}
                </div>
                <p className="text-base italic text-zinc-700 dark:text-zinc-300 leading-relaxed font-sans">
                  &quot;{dict.testimonials?.t2Quote || 'No mercado de alto padrão, demorar 2 horas para responder significa perder o cliente para outra imobiliária. O Zelo qualifica o perfil financeiro no WhatsApp antes de passar para meus corretores.'}&quot;
                </p>
                <div className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
                  {dict.testimonials?.t2Metric || '+R$ 1.8M em VGV'}
                </div>
              </div>
              
              <div className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/testimonials/rafael_castilho.jpg"
                  alt={dict.testimonials?.t2Name || 'Rafael Castilho'}
                  className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500/30 shadow-md shrink-0"
                />
                <div>
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{dict.testimonials?.t2Name || 'Rafael Castilho'}</h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{dict.testimonials?.t2Role || 'Castilho & Associados Consultoria Imobiliária • Belo Horizonte'}</p>
                </div>
              </div>
            </div>
          </RevealOnScroll>

          <RevealOnScroll direction="up" className="md:col-span-1">
            <div className="bento-card h-full flex flex-col justify-between group">
              <div className="space-y-6">
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-amber-400" fill="currentColor" />
                  ))}
                </div>
                <p className="text-base italic text-zinc-700 dark:text-zinc-300 leading-relaxed font-sans">
                  &quot;{dict.testimonials?.t3Quote || 'A confirmação inteligente via WhatsApp e os lembretes com convite do Google Calendar reduziram drasticamente nossas faltas em cirurgias e implantes. Os pacientes elogiam o atendimento até de madrugada.'}&quot;
                </p>
                <div className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold tracking-tight">
                  {dict.testimonials?.t3Metric || '-65% faltas (no-show)'}
                </div>
              </div>
              
              <div className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/testimonials/dra_mariana.jpg"
                  alt={dict.testimonials?.t3Name || 'Dra. Mariana Siqueira'}
                  className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500/30 shadow-md shrink-0"
                />
                <div>
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{dict.testimonials?.t3Name || 'Dra. Mariana Siqueira'}</h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{dict.testimonials?.t3Role || 'Siqueira Prime Odontologia & Implantes • Curitiba (Batel)'}</p>
                </div>
              </div>
            </div>
          </RevealOnScroll>

        </div>
      </div>
    </section>
  );
}
