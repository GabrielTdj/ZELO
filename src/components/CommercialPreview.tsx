'use client';

import { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  MessageCircle,
  Megaphone,
  PenLine,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { SupportedLocale } from '@/lib/i18n';

type PreviewId = 'attract' | 'create' | 'conversation' | 'schedule';

type PreviewPanel = {
  id: PreviewId;
  stage: string;
  label: string;
  Icon: LucideIcon;
  title: string;
  description: string;
  status: string;
  rows: Array<{ label: string; value: string }>;
};

const copy = {
  pt: {
    title: 'Prévia do ciclo',
    status: 'demonstração local',
    helper: 'Escolha uma etapa para ver o tipo de trabalho que entra na mesa.',
    tabs: {
      attract: 'Atrair',
      create: 'Criar',
      conversation: 'Conversar',
      schedule: 'Agendar',
    },
    panels: {
      attract: {
        stage: 'Entrada',
        title: 'Briefing que vira próxima peça',
        description: 'Organize objetivo, canal e ângulo antes de transformar intenção em copy ou carrossel.',
        status: 'briefing em revisão',
        rows: [
          { label: 'Canal', value: 'Meta / Google' },
          { label: 'Saída', value: 'Copy + carrossel' },
          { label: 'Próximo passo', value: 'Revisar e publicar' },
        ],
      },
      create: {
        stage: 'Produção',
        title: 'Conteúdo com contexto de campanha',
        description: 'Gere variações que carregam a mesma promessa, tom e chamada para a próxima conversa.',
        status: 'rascunho pronto',
        rows: [
          { label: 'Formato', value: 'Carrossel 4:5' },
          { label: 'Tom', value: 'Claro e consultivo' },
          { label: 'Saída', value: '4 variações' },
        ],
      },
      conversation: {
        stage: 'Contexto',
        title: 'A conversa não perde o fio',
        description: 'Histórico, intenção e próxima resposta ficam visíveis para a IA e para quem assume o atendimento.',
        status: 'proposta em revisão',
        rows: [
          { label: 'Entrada', value: 'Pedido de orçamento' },
          { label: 'Contexto', value: 'Serviço + preferência' },
          { label: 'Próximo passo', value: 'Responder ou assumir' },
        ],
      },
      schedule: {
        stage: 'Confirmação',
        title: 'Agenda antes do compromisso',
        description: 'Data, duração e conflito são verificados antes que qualquer solicitação chegue ao provedor.',
        status: 'aguardando confirmação',
        rows: [
          { label: 'Pedido', value: 'Quinta, fim da tarde' },
          { label: 'Validação', value: 'Conflito verificado' },
          { label: 'Efeito externo', value: 'Ainda não solicitado' },
        ],
      },
    },
    pipeline: ['Entrada', 'Contexto', 'Proposta', 'Confirmação'],
    note: 'Nada é publicado, enviado ou agendado nesta prévia.',
  },
  en: {
    title: 'Cycle preview',
    status: 'local demonstration',
    helper: 'Choose a stage to see the kind of work that enters the room.',
    tabs: {
      attract: 'Attract',
      create: 'Create',
      conversation: 'Engage',
      schedule: 'Book',
    },
    panels: {
      attract: {
        stage: 'Input',
        title: 'Briefing becomes the next asset',
        description: 'Organize objective, channel, and angle before turning intent into copy or a carousel.',
        status: 'briefing in review',
        rows: [
          { label: 'Channel', value: 'Meta / Google' },
          { label: 'Output', value: 'Copy + carousel' },
          { label: 'Next step', value: 'Review and publish' },
        ],
      },
      create: {
        stage: 'Production',
        title: 'Content carries campaign context',
        description: 'Generate variations with the same promise, tone, and call to the next conversation.',
        status: 'draft ready',
        rows: [
          { label: 'Format', value: '4:5 carousel' },
          { label: 'Tone', value: 'Clear and consultative' },
          { label: 'Output', value: '4 variations' },
        ],
      },
      conversation: {
        stage: 'Context',
        title: 'The conversation keeps its thread',
        description: 'History, intent, and the next response stay visible to the AI and the person taking over.',
        status: 'proposal in review',
        rows: [
          { label: 'Input', value: 'Quote request' },
          { label: 'Context', value: 'Service + preference' },
          { label: 'Next step', value: 'Reply or take over' },
        ],
      },
      schedule: {
        stage: 'Confirmation',
        title: 'The calendar comes before the commitment',
        description: 'Date, duration, and conflict are checked before any request reaches the provider.',
        status: 'awaiting confirmation',
        rows: [
          { label: 'Request', value: 'Thursday, late afternoon' },
          { label: 'Validation', value: 'Conflict checked' },
          { label: 'External effect', value: 'Not requested yet' },
        ],
      },
    },
    pipeline: ['Input', 'Context', 'Proposal', 'Confirmation'],
    note: 'Nothing is published, sent, or booked in this preview.',
  },
  es: {
    title: 'Vista previa del ciclo',
    status: 'demostración local',
    helper: 'Elige una etapa para ver el tipo de trabajo que entra en la operación.',
    tabs: {
      attract: 'Atraer',
      create: 'Crear',
      conversation: 'Conversar',
      schedule: 'Agendar',
    },
    panels: {
      attract: {
        stage: 'Entrada',
        title: 'El briefing se convierte en la próxima pieza',
        description: 'Organiza objetivo, canal y enfoque antes de convertir la intención en copy o carrusel.',
        status: 'briefing en revisión',
        rows: [
          { label: 'Canal', value: 'Meta / Google' },
          { label: 'Salida', value: 'Copy + carrusel' },
          { label: 'Próximo paso', value: 'Revisar y publicar' },
        ],
      },
      create: {
        stage: 'Producción',
        title: 'Contenido con contexto de campaña',
        description: 'Genera variaciones con la misma promesa, tono y llamada a la próxima conversación.',
        status: 'borrador listo',
        rows: [
          { label: 'Formato', value: 'Carrusel 4:5' },
          { label: 'Tono', value: 'Claro y consultivo' },
          { label: 'Salida', value: '4 variaciones' },
        ],
      },
      conversation: {
        stage: 'Contexto',
        title: 'La conversación no pierde el hilo',
        description: 'Historial, intención y próxima respuesta quedan visibles para la IA y para quien toma el relevo.',
        status: 'propuesta en revisión',
        rows: [
          { label: 'Entrada', value: 'Solicitud de presupuesto' },
          { label: 'Contexto', value: 'Servicio + preferencia' },
          { label: 'Próximo paso', value: 'Responder o asumir' },
        ],
      },
      schedule: {
        stage: 'Confirmación',
        title: 'La agenda antes del compromiso',
        description: 'Fecha, duración y conflicto se verifican antes de que una solicitud llegue al proveedor.',
        status: 'esperando confirmación',
        rows: [
          { label: 'Solicitud', value: 'Jueves, última hora' },
          { label: 'Validación', value: 'Conflicto verificado' },
          { label: 'Efecto externo', value: 'Aún no solicitado' },
        ],
      },
    },
    pipeline: ['Entrada', 'Contexto', 'Propuesta', 'Confirmación'],
    note: 'Nada se publica, envía o agenda en esta vista previa.',
  },
} as const;

const panelIcons: Record<PreviewId, LucideIcon> = {
  attract: Megaphone,
  create: PenLine,
  conversation: MessageCircle,
  schedule: CalendarDays,
};

export default function CommercialPreview({ locale = 'pt-BR' }: { locale?: SupportedLocale }) {
  const language = locale.startsWith('en') ? copy.en : locale.startsWith('es') ? copy.es : copy.pt;
  const [activeId, setActiveId] = useState<PreviewId>('attract');

  const panels: PreviewPanel[] = (Object.keys(language.panels) as PreviewId[]).map((id) => {
    const panel = language.panels[id];
    return {
      id,
      stage: panel.stage,
      label: language.tabs[id],
      Icon: panelIcons[id],
      title: panel.title,
      description: panel.description,
      status: panel.status,
      rows: [...panel.rows],
    };
  });

  const activePanel = panels.find((panel) => panel.id === activeId) || panels[0];
  const ActiveIcon = activePanel.Icon;

  return (
    <div className="relative overflow-hidden rounded-[30px] border border-zinc-800 bg-[#101914] p-3 shadow-[0_24px_80px_-30px_rgba(35,122,87,0.7)] sm:p-4">
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden="true" />
      <div className="relative rounded-[23px] border border-white/10 bg-[#17251e] p-4 text-white sm:p-5">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-400 text-sm font-black text-[#102018] shadow-[0_8px_22px_-10px_rgba(52,211,153,0.8)]">
              Z
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-[-0.01em]">{language.title}</p>
              <p className="mt-1 text-xs text-emerald-200/70">{language.helper}</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.13em] text-emerald-200">
            {language.status}
          </span>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={language.title}>
          {panels.map((panel) => {
            const Icon = panel.Icon;
            const isActive = panel.id === activeId;
            return (
              <button
                key={panel.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`commercial-preview-${panel.id}`}
                onClick={() => setActiveId(panel.id)}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                  isActive
                    ? 'border-emerald-300/40 bg-emerald-300 text-[#102018] shadow-[0_8px_24px_-14px_rgba(52,211,153,0.9)]'
                    : 'border-white/10 bg-white/5 text-emerald-50/70 hover:border-emerald-200/30 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {panel.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-[0.72fr_1.28fr]">
          <div className="rounded-2xl border border-white/10 bg-[#101914]/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-200/60">{activePanel.stage}</p>
              <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(52,211,153,0.12)]" aria-hidden="true" />
            </div>
            <div className="relative mt-5 space-y-3 pl-5">
              <div className="absolute bottom-3 left-[6px] top-2 w-px bg-emerald-300/30" aria-hidden="true" />
              {language.pipeline.map((item, index) => (
                <div key={item} className="relative flex items-center gap-3 text-xs">
                  <span
                    className={`absolute -left-[23px] flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                      index < 2 ? 'border-emerald-300/40 bg-emerald-300/20' : 'border-white/15 bg-[#17251e]'
                    }`}
                    aria-hidden="true"
                  >
                    {index < 2 && <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />}
                  </span>
                  <span className={index === language.pipeline.length - 1 ? 'font-bold text-white' : 'text-emerald-50/55'}>{item}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 border-t border-white/10 pt-4">
              <p className="text-[10px] uppercase tracking-[0.15em] text-emerald-200/60">{activePanel.stage}</p>
              <p className="mt-1 text-sm font-semibold text-emerald-50">{activePanel.status}</p>
            </div>
          </div>

          <div
            id={`commercial-preview-${activePanel.id}`}
            role="tabpanel"
            aria-live="polite"
            className="rounded-2xl border border-white/10 bg-[#f6f3ea] p-4 text-zinc-950 sm:p-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <ActiveIcon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-700">{activePanel.stage}</p>
                  <h3 className="mt-1 text-base font-black leading-tight tracking-[-0.02em] sm:text-lg">{activePanel.title}</h3>
                </div>
              </div>
              <Sparkles className="mt-1 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            </div>
            <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-zinc-600">{activePanel.description}</p>

            <div className="mt-5 divide-y divide-zinc-200/80 border-y border-zinc-200/80">
              {activePanel.rows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-3 text-xs">
                  <span className="text-zinc-500">{row.label}</span>
                  <span className="text-right font-bold text-zinc-900">{row.value}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {language.status}
              </span>
              <ArrowRight className="h-4 w-4 text-zinc-400" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 border-t border-white/10 pt-4 text-[11px] leading-relaxed text-emerald-50/60">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
          <span>{language.note}</span>
        </div>
      </div>
    </div>
  );
}
