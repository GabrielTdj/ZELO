'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle2, ChevronDown } from 'lucide-react';
import CommercialPreview from '@/components/CommercialPreview';
import type { SupportedLocale } from '@/lib/i18n';

const copy = {
  pt: {
    title: 'Da demanda à agenda. Com contexto.',
    subtitle: 'Uma camada comercial para organizar Ads, copy, carrosséis, conversas e agenda — com contexto e controle humano em cada etapa.',
    primary: 'Ver o ciclo comercial',
    secondary: 'Entrar no ambiente',
    items: ['Criação e distribuição de demanda', 'Contexto compartilhado entre marketing e atendimento', 'Próxima ação visível antes de qualquer efeito externo'],
    note: 'Demonstração local · dados ilustrativos · nenhum provedor é ativado nesta página.',
    capabilities: ['Ads', 'Copy', 'Carrosséis', 'Conversas', 'Agenda'],
    scroll: 'Explorar o ciclo comercial',
  },
  en: {
    title: 'From demand to booking. With context.',
    subtitle: 'A commercial layer to organize ads, copy, carousels, conversations, and booking — with shared context and human control at every stage.',
    primary: 'See the commercial cycle',
    secondary: 'Access workspace',
    items: ['Demand creation and distribution', 'Shared context between marketing and sales', 'The next action is visible before any external effect'],
    note: 'Local demonstration · illustrative data · no provider is activated on this page.',
    capabilities: ['Ads', 'Copy', 'Carousels', 'Conversations', 'Booking'],
    scroll: 'Explore the commercial cycle',
  },
  es: {
    title: 'De la demanda a la agenda. Con contexto.',
    subtitle: 'Una capa comercial para organizar Ads, copy, carruseles, conversaciones y agenda — con contexto y control humano en cada etapa.',
    primary: 'Ver el ciclo comercial',
    secondary: 'Acceder al entorno',
    items: ['Creación y distribución de demanda', 'Contexto compartido entre marketing y ventas', 'Próxima acción visible antes de cualquier efecto externo'],
    note: 'Demostración local · datos ilustrativos · ningún proveedor se activa en esta página.',
    capabilities: ['Ads', 'Copy', 'Carruseles', 'Conversaciones', 'Agenda'],
    scroll: 'Explorar el ciclo comercial',
  },
} as const;

export default function HomeHero({ locale = 'pt-BR' }: { locale?: SupportedLocale }) {
  const language = locale.startsWith('en') ? copy.en : locale.startsWith('es') ? copy.es : copy.pt;

  return (
    <section className="relative flex min-h-[100dvh] items-center overflow-hidden px-0 pb-10 pt-32 sm:pb-16 sm:pt-36">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-14">
          <div className="min-w-0 space-y-8">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-600/20 bg-emerald-500/10 px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Zelo.AI
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">{language.note.split('·')[0].trim()}</span>
            </div>

            <h1 className="max-w-3xl text-balance font-display text-5xl font-black leading-[0.98] tracking-[-0.045em] text-zinc-950 dark:text-zinc-50 sm:text-6xl lg:text-[4.35rem]">
              {language.title}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-lg">
              {language.subtitle}
            </p>

            <ul className="grid max-w-2xl gap-3" aria-label="O que a Zelo organiza">
              {language.items.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm font-medium text-zinc-700 dark:text-zinc-200">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="#fluxo" className="btn btn-primary min-h-[48px] px-7 py-3.5 text-sm">
                {language.primary}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/login" className="btn btn-secondary min-h-[48px] px-7 py-3.5 text-sm">
                {language.secondary}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-zinc-200/80 pt-5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
              <span>{language.note}</span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1" aria-label="Áreas da operação comercial">
              {language.capabilities.map((capability) => (
                <span key={capability} className="rounded-full border border-zinc-200 bg-white/70 px-3 py-1.5 text-xs font-semibold text-zinc-600 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300">
                  {capability}
                </span>
              ))}
            </div>
          </div>

          <div className="min-w-0 lg:translate-y-4">
            <CommercialPreview locale={locale} />
          </div>
        </div>

        <Link href="#fluxo" className="group mx-auto mt-14 flex w-fit flex-col items-center gap-2 text-xs font-semibold text-zinc-500 transition-colors hover:text-emerald-700 dark:text-zinc-400 dark:hover:text-emerald-300">
          <span>{language.scroll}</span>
          <ChevronDown className="h-4 w-4 text-emerald-600 transition-transform group-hover:translate-y-1 dark:text-emerald-400" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
