'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle2, LockKeyhole, Route, ShieldCheck } from 'lucide-react';
import { SupportedLocale } from '@/lib/i18n';

interface HomeHeroProps {
  locale?: SupportedLocale;
}

const copy = {
  pt: {
    title: 'Atendimento comercial com contexto, controle e estados verificáveis.',
    subtitle: 'Organize conversas, qualificação e solicitações de agenda sem transformar uma sugestão da IA em ação automática. Cada efeito depende de política, tenant e confirmação do provedor.',
    primary: 'Acessar ambiente',
    secondary: 'Ver capacidades',
    items: ['Dados tratados como entrada não confiável', 'Ações limitadas por política determinística', 'Simulação separada de entrega real'],
    panelTitle: 'Fronteira de ação',
    panelDescription: 'O modelo propõe. O sistema valida. O provedor confirma.',
    steps: ['Entrada recebida e isolada por tenant', 'Proposta validada por schema e limites', 'Efeito registrado com idempotência', 'Estado avança somente com confirmação'],
    evidence: 'Resultados comerciais, SLA e disponibilidade de integrações não são alegados por esta evidência local.',
  },
  en: {
    title: 'Commercial conversations with context, control, and verifiable states.',
    subtitle: 'Organize conversations, qualification, and booking requests without turning an AI suggestion into an automatic action. Every effect depends on policy, tenant, and provider confirmation.',
    primary: 'Access workspace',
    secondary: 'View capabilities',
    items: ['Data is treated as untrusted input', 'Actions are bounded by deterministic policy', 'Simulation is distinct from real delivery'],
    panelTitle: 'Action boundary',
    panelDescription: 'The model proposes. The system validates. The provider confirms.',
    steps: ['Input received and isolated by tenant', 'Proposal checked against schema and limits', 'Effect recorded with idempotency', 'State advances only after confirmation'],
    evidence: 'Commercial outcomes, SLA, and integration availability are not claimed by this local evidence.',
  },
  es: {
    title: 'Atención comercial con contexto, control y estados verificables.',
    subtitle: 'Organiza conversaciones, calificación y solicitudes de agenda sin convertir una sugerencia de IA en una acción automática. Cada efecto depende de políticas, tenant y confirmación del proveedor.',
    primary: 'Acceder al entorno',
    secondary: 'Ver capacidades',
    items: ['Los datos se tratan como entrada no confiable', 'Las acciones están limitadas por políticas deterministas', 'La simulación se separa de la entrega real'],
    panelTitle: 'Límite de acción',
    panelDescription: 'El modelo propone. El sistema valida. El proveedor confirma.',
    steps: ['Entrada recibida y aislada por tenant', 'Propuesta validada por esquema y límites', 'Efecto registrado con idempotencia', 'El estado avanza solo con confirmación'],
    evidence: 'Esta evidencia local no afirma resultados comerciales, SLA ni disponibilidad de integraciones.',
  },
} as const;

export default function HomeHero({ locale = 'pt-BR' }: HomeHeroProps) {
  const language = locale.startsWith('en') ? copy.en : locale.startsWith('es') ? copy.es : copy.pt;

  return (
    <section className="relative min-h-[100dvh] flex items-center pt-28 pb-16 bg-transparent">
      <div className="container max-w-7xl px-4 sm:px-6 lg:px-8 mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-7 min-w-0 space-y-7">
            <h1 className="max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-black font-display tracking-[-0.035em] leading-[1.04] text-zinc-900 dark:text-zinc-50 text-balance">
              {language.title}
            </h1>
            <p className="max-w-2xl text-base sm:text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {language.subtitle}
            </p>

            <ul className="max-w-2xl grid gap-3" aria-label="Limites do produto">
              {language.items.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-zinc-700 dark:text-zinc-300">
                  <CheckCircle2 className="w-5 h-5 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/login" className="btn btn-primary px-7 py-3.5 text-sm">
                {language.primary}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link href="#capacidades" className="btn btn-secondary px-7 py-3.5 text-sm">
                {language.secondary}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 min-w-0 rounded-3xl bg-white dark:bg-[#1C1C20] border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 shadow-[0_18px_50px_-24px_rgba(24,24,27,0.35)]">
            <div className="flex items-start gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">{language.panelTitle}</h2>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{language.panelDescription}</p>
              </div>
            </div>

            <ol className="mt-6 space-y-5">
              {language.steps.map((step, index) => (
                <li key={step} className="flex items-start gap-4 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center justify-center text-xs font-bold shrink-0">
                    {index + 1}
                  </span>
                  <span className="pt-1 text-sm text-zinc-700 dark:text-zinc-300 break-words">{step}</span>
                </li>
              ))}
            </ol>

            <div className="mt-7 pt-6 border-t border-zinc-200 dark:border-zinc-800 flex items-start gap-3">
              <LockKeyhole className="w-4 h-4 mt-0.5 text-zinc-500 shrink-0" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{language.evidence}</p>
            </div>
          </div>
        </div>
      </div>
      <Route className="absolute right-[8%] bottom-8 w-16 h-16 text-emerald-500/10 pointer-events-none" aria-hidden="true" />
    </section>
  );
}
