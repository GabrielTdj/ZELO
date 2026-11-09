'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  LockKeyhole,
  Megaphone,
  MessageCircle,
  PenLine,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Navbar from '@/components/navbar';
import HomeHero from '@/components/HomeHero';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import type { SupportedLocale } from '@/lib/i18n';

const copy = {
  pt: {
    flow: {
      title: 'O anúncio é só o começo.',
      intro: 'A Zelo organiza o caminho inteiro: da intenção que nasce no Ads à próxima ação do time comercial.',
      action: 'Explorar recursos',
      boardTitle: 'Uma visão para o ciclo inteiro',
      boardNote: 'Demonstração local · estados ilustrativos',
      nextLabel: 'Próximo passo',
      nextValue: 'aguardando decisão do operador',
      stages: [
        { title: 'Atrair', label: 'Ads + briefing', body: 'Defina objetivo, canal e ângulo antes de transformar intenção em campanha.' },
        { title: 'Criar', label: 'Copy + carrossel', body: 'Gere variações alinhadas ao contexto, à marca e à próxima conversa.' },
        { title: 'Conversar', label: 'Contexto + proposta', body: 'Reúna histórico, intenção e próxima resposta sem perder a mão humana.' },
        { title: 'Agendar', label: 'Disponibilidade + confirmação', body: 'Valide data, duração e conflito antes de solicitar um compromisso.' },
      ],
    },
    resources: {
      title: 'Uma operação comercial, não um amontoado de ferramentas.',
      intro: 'Marketing e atendimento compartilham o mesmo contexto para que cada peça, conversa e próxima ação tenha um lugar claro.',
      cards: [
        { title: 'Ads com próximo passo', label: 'Atração', body: 'Organize campanha, público e destino da conversa em uma mesma visão.', visualTitle: 'Briefing da campanha', visualItems: ['Objetivo', 'Canal', 'Destino'] },
        { title: 'Copy e carrossel no mesmo contexto', label: 'Conteúdo', body: 'Transforme uma ideia em variações de texto e peças que preservam a intenção original.', visualTitle: 'Sequência de conteúdo', visualItems: ['Gancho', 'Prova', 'Convite'] },
        { title: 'A conversa não perde o fio', label: 'Atendimento', body: 'Histórico, dúvidas e proposta de resposta ficam visíveis para a IA e para quem assume.', visualTitle: 'Contexto do contato', visualItems: ['Intenção', 'Histórico', 'Próxima resposta'] },
        { title: 'Agenda antes do compromisso', label: 'Agenda', body: 'O pedido passa por política e validação antes de se tornar um efeito no calendário.', visualTitle: 'Pedido de horário', visualItems: ['Data', 'Conflito', 'Confirmação'] },
      ],
    },
    experience: {
      title: 'A mesma linguagem do briefing à agenda.',
      intro: 'Quando criação, conversa e agenda compartilham contexto, o time enxerga o que precisa acontecer em seguida — e por quê.',
      bullets: ['Cada etapa tem uma entrada reconhecível.', 'A proposta da IA não substitui uma decisão.', 'O estado mostra o que aconteceu e o que falta.'],
      action: 'Começar pelo ambiente',
      panelTitle: 'Quadro de decisão',
      panelRows: [
        { label: 'Entrada', value: 'Pedido de orçamento', state: 'recebido' },
        { label: 'Contexto', value: 'Serviço + preferência', state: 'organizado' },
        { label: 'Próximo passo', value: 'Resposta ou agenda', state: 'em revisão' },
      ],
      panelFooter: 'Efeito externo: aguardando confirmação',
    },
    boundaries: {
      title: 'Clareza também é uma vantagem comercial.',
      intro: 'Você sabe o que a Zelo propõe, o que o sistema validou e o que ainda depende de confirmação.',
      items: [
        { title: 'Dados com contexto', body: 'Entradas de lead, operador e modelo permanecem tratadas como dados não confiáveis até serem validadas.' },
        { title: 'Política antes do efeito', body: 'Mensagem, reserva e pagamento exigem autorização, limites e uma integração configurada.' },
        { title: 'Estado sem maquiagem', body: 'Rascunho, revisão, simulação e confirmação são estados diferentes — e continuam diferentes na interface.' },
        { title: 'Prova no lugar certo', body: 'Exemplos desta página ilustram a operação; resultado comercial e disponibilidade exigem validação própria.' },
      ],
      note: 'Exemplos de tela e texto nesta página são ilustrativos. Nenhuma integração externa é ativada aqui.',
    },
    faq: {
      title: 'Perguntas que aparecem antes da primeira ativação.',
      items: [
        { question: 'A Zelo é só um CRM?', answer: 'Não. O CRM guarda contexto, mas a Zelo foi pensada para organizar o ciclo completo: Ads, conteúdo, conversa, agenda e leitura do próximo passo.' },
        { question: 'Ela também participa da criação?', answer: 'Sim. O fluxo inclui briefing, geração de copy e carrossel, além da continuidade entre a peça publicada e a conversa que ela inicia.' },
        { question: 'A IA pode enviar ou agendar sozinha?', answer: 'Não por padrão. A proposta precisa passar por política, tenant, idempotência e confirmação do provedor antes de qualquer efeito externo.' },
        { question: 'Como começo?', answer: 'Entre no ambiente, conheça o fluxo e configure apenas os canais e provedores que fizerem sentido para a sua operação.' },
      ],
    },
    cta: {
      title: 'Traga seu ciclo comercial para a mesa.',
      subtitle: 'Veja como Ads, conteúdo, conversa e agenda podem trabalhar com o mesmo contexto antes de ativar qualquer provedor.',
      primary: 'Começar pelo ambiente',
      secondary: 'Voltar ao fluxo',
      note: 'Nenhum pagamento, publicação ou mensagem é acionado nesta página.',
    },
    footer: 'Plataforma comercial com contexto, controle e estados claros.',
  },
  en: {
    flow: {
      title: 'The ad is only the beginning.',
      intro: 'Zelo organizes the entire path: from intent born in Ads to the next action for the commercial team.',
      action: 'Explore resources',
      boardTitle: 'One view for the whole cycle',
      boardNote: 'Local demonstration · illustrative states',
      nextLabel: 'Next step',
      nextValue: 'awaiting operator decision',
      stages: [
        { title: 'Attract', label: 'Ads + briefing', body: 'Define objective, channel, and angle before turning intent into a campaign.' },
        { title: 'Create', label: 'Copy + carousel', body: 'Generate variations aligned with context, brand, and the next conversation.' },
        { title: 'Engage', label: 'Context + proposal', body: 'Keep history, intent, and the next response visible without losing human control.' },
        { title: 'Book', label: 'Availability + confirmation', body: 'Validate date, duration, and conflict before requesting a commitment.' },
      ],
    },
    resources: {
      title: 'A commercial operation, not a pile of tools.',
      intro: 'Marketing and sales share the same context so every asset, conversation, and next action has a clear place.',
      cards: [
        { title: 'Ads with a next step', label: 'Attraction', body: 'Keep campaign, audience, and conversation destination in one view.', visualTitle: 'Campaign briefing', visualItems: ['Objective', 'Channel', 'Destination'] },
        { title: 'Copy and carousel, in context', label: 'Content', body: 'Turn an idea into text variations and assets that preserve the original intent.', visualTitle: 'Content sequence', visualItems: ['Hook', 'Proof', 'Invitation'] },
        { title: 'The conversation keeps its thread', label: 'Engagement', body: 'History, questions, and the proposed reply stay visible to the AI and the person taking over.', visualTitle: 'Contact context', visualItems: ['Intent', 'History', 'Next reply'] },
        { title: 'Calendar before commitment', label: 'Booking', body: 'The request passes policy and validation before becoming a calendar effect.', visualTitle: 'Time request', visualItems: ['Date', 'Conflict', 'Confirmation'] },
      ],
    },
    experience: {
      title: 'The same language from briefing to calendar.',
      intro: 'When creation, conversation, and booking share context, the team sees what needs to happen next — and why.',
      bullets: ['Every stage has a recognizable input.', 'An AI proposal does not replace a decision.', 'The state shows what happened and what is missing.'],
      action: 'Start in the workspace',
      panelTitle: 'Decision board',
      panelRows: [
        { label: 'Input', value: 'Quote request', state: 'received' },
        { label: 'Context', value: 'Service + preference', state: 'organized' },
        { label: 'Next step', value: 'Reply or booking', state: 'in review' },
      ],
      panelFooter: 'External effect: awaiting confirmation',
    },
    boundaries: {
      title: 'Clarity is a commercial advantage too.',
      intro: 'You know what Zelo proposed, what the system validated, and what still needs confirmation.',
      items: [
        { title: 'Contextual data', body: 'Lead, operator, and model inputs remain untrusted data until they are validated.' },
        { title: 'Policy before effect', body: 'Messages, bookings, and payments require authorization, limits, and a configured integration.' },
        { title: 'State without makeup', body: 'Draft, review, simulation, and confirmation are different states — and stay different in the interface.' },
        { title: 'Proof in the right place', body: 'Examples on this page illustrate the operation; outcomes and availability need their own validation.' },
      ],
      note: 'Screen and copy examples on this page are illustrative. No external integration is activated here.',
    },
    faq: {
      title: 'Questions that come before the first activation.',
      items: [
        { question: 'Is Zelo just a CRM?', answer: 'No. A CRM stores context, but Zelo is designed to organize the full cycle: Ads, content, conversation, booking, and the next step.' },
        { question: 'Does it participate in creation too?', answer: 'Yes. The flow includes briefing, copy and carousel generation, and continuity between the asset and the conversation it starts.' },
        { question: 'Can the AI send or book on its own?', answer: 'Not by default. The proposal must pass policy, tenant, idempotency, and provider confirmation before any external effect.' },
        { question: 'How do I start?', answer: 'Enter the workspace, explore the flow, and configure only the channels and providers that fit your operation.' },
      ],
    },
    cta: {
      title: 'Bring your commercial cycle to the table.',
      subtitle: 'See how Ads, content, conversation, and booking can work from the same context before activating any provider.',
      primary: 'Start in the workspace',
      secondary: 'Back to the cycle',
      note: 'No payment, publishing, or message is triggered from this page.',
    },
    footer: 'A commercial platform with context, control, and clear states.',
  },
  es: {
    flow: {
      title: 'El anuncio es solo el comienzo.',
      intro: 'Zelo organiza todo el camino: desde la intención que nace en Ads hasta el próximo paso del equipo comercial.',
      action: 'Explorar recursos',
      boardTitle: 'Una visión para todo el ciclo',
      boardNote: 'Demostración local · estados ilustrativos',
      nextLabel: 'Próximo paso',
      nextValue: 'esperando decisión del operador',
      stages: [
        { title: 'Atraer', label: 'Ads + briefing', body: 'Define objetivo, canal y enfoque antes de convertir la intención en campaña.' },
        { title: 'Crear', label: 'Copy + carrusel', body: 'Genera variaciones alineadas al contexto, la marca y la próxima conversación.' },
        { title: 'Conversar', label: 'Contexto + propuesta', body: 'Mantén visibles el historial, la intención y la próxima respuesta sin perder control humano.' },
        { title: 'Agendar', label: 'Disponibilidad + confirmación', body: 'Valida fecha, duración y conflicto antes de solicitar un compromiso.' },
      ],
    },
    resources: {
      title: 'Una operación comercial, no un montón de herramientas.',
      intro: 'Marketing y ventas comparten el mismo contexto para que cada pieza, conversación y próximo paso tenga un lugar claro.',
      cards: [
        { title: 'Ads con próximo paso', label: 'Atracción', body: 'Organiza campaña, público y destino de la conversación en una misma vista.', visualTitle: 'Briefing de campaña', visualItems: ['Objetivo', 'Canal', 'Destino'] },
        { title: 'Copy y carrusel con contexto', label: 'Contenido', body: 'Convierte una idea en variaciones de texto y piezas que conservan la intención original.', visualTitle: 'Secuencia de contenido', visualItems: ['Gancho', 'Prueba', 'Invitación'] },
        { title: 'La conversación no pierde el hilo', label: 'Atención', body: 'Historial, dudas y próxima respuesta quedan visibles para la IA y para quien toma el relevo.', visualTitle: 'Contexto del contacto', visualItems: ['Intención', 'Historial', 'Próxima respuesta'] },
        { title: 'Agenda antes del compromiso', label: 'Agenda', body: 'La solicitud pasa por política y validación antes de convertirse en un efecto en el calendario.', visualTitle: 'Solicitud de horario', visualItems: ['Fecha', 'Conflicto', 'Confirmación'] },
      ],
    },
    experience: {
      title: 'El mismo lenguaje del briefing a la agenda.',
      intro: 'Cuando creación, conversación y agenda comparten contexto, el equipo ve qué debe suceder después — y por qué.',
      bullets: ['Cada etapa tiene una entrada reconocible.', 'Una propuesta de IA no sustituye una decisión.', 'El estado muestra qué pasó y qué falta.'],
      action: 'Comenzar por el entorno',
      panelTitle: 'Panel de decisión',
      panelRows: [
        { label: 'Entrada', value: 'Solicitud de presupuesto', state: 'recibida' },
        { label: 'Contexto', value: 'Servicio + preferencia', state: 'organizado' },
        { label: 'Próximo paso', value: 'Respuesta o agenda', state: 'en revisión' },
      ],
      panelFooter: 'Efecto externo: esperando confirmación',
    },
    boundaries: {
      title: 'La claridad también es una ventaja comercial.',
      intro: 'Sabes qué propuso Zelo, qué validó el sistema y qué todavía depende de confirmación.',
      items: [
        { title: 'Datos con contexto', body: 'Las entradas de lead, operador y modelo siguen siendo datos no confiables hasta validarse.' },
        { title: 'Política antes del efecto', body: 'Mensajes, reservas y pagos requieren autorización, límites y una integración configurada.' },
        { title: 'Estado sin maquillaje', body: 'Borrador, revisión, simulación y confirmación son estados distintos y siguen distintos en la interfaz.' },
        { title: 'Prueba en el lugar correcto', body: 'Los ejemplos de esta página ilustran la operación; resultados y disponibilidad requieren validación propia.' },
      ],
      note: 'Los ejemplos de pantalla y texto son ilustrativos. Ninguna integración externa se activa aquí.',
    },
    faq: {
      title: 'Preguntas que aparecen antes de la primera activación.',
      items: [
        { question: '¿Zelo es solo un CRM?', answer: 'No. El CRM guarda contexto, pero Zelo está pensado para organizar el ciclo completo: Ads, contenido, conversación, agenda y próximo paso.' },
        { question: '¿También participa en la creación?', answer: 'Sí. El flujo incluye briefing, generación de copy y carrusel, y continuidad entre la pieza y la conversación que inicia.' },
        { question: '¿La IA puede enviar o agendar por sí sola?', answer: 'No por defecto. La propuesta debe pasar por política, tenant, idempotencia y confirmación del proveedor antes de cualquier efecto externo.' },
        { question: '¿Cómo empiezo?', answer: 'Entra al entorno, conoce el flujo y configura solo los canales y proveedores que tengan sentido para tu operación.' },
      ],
    },
    cta: {
      title: 'Trae tu ciclo comercial a la mesa.',
      subtitle: 'Mira cómo Ads, contenido, conversación y agenda pueden trabajar con el mismo contexto antes de activar cualquier proveedor.',
      primary: 'Comenzar por el entorno',
      secondary: 'Volver al ciclo',
      note: 'Ningún pago, publicación o mensaje se activa desde esta página.',
    },
    footer: 'Plataforma comercial con contexto, control y estados claros.',
  },
} as const;

const stageIcons: LucideIcon[] = [Megaphone, PenLine, MessageCircle, CalendarDays];
const resourceIcons: LucideIcon[] = [Megaphone, PenLine, MessageCircle, CalendarCheck];
const boundaryIcons: LucideIcon[] = [ShieldCheck, LockKeyhole, CheckCircle2, BarChart3];
const supportedLocales = new Set<SupportedLocale>(['pt-BR', 'es-MX', 'es-CO', 'es-AR', 'es-ES', 'en-US']);

function subscribeToLocale(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener('zelo-locale-change', onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener('zelo-locale-change', onStoreChange);
  };
}

function getLocaleSnapshot(): SupportedLocale {
  const stored = window.localStorage.getItem('zelo_locale') as SupportedLocale | null;
  return stored && supportedLocales.has(stored) ? stored : 'pt-BR';
}

function getServerLocaleSnapshot(): SupportedLocale {
  return 'pt-BR';
}

export default function ExecutiveHomePage() {
  const locale = useSyncExternalStore(subscribeToLocale, getLocaleSnapshot, getServerLocaleSnapshot);
  const language = locale.startsWith('en') ? copy.en : locale.startsWith('es') ? copy.es : copy.pt;

  const setLocale = (nextLocale: SupportedLocale) => {
    window.localStorage.setItem('zelo_locale', nextLocale);
    window.dispatchEvent(new Event('zelo-locale-change'));
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--bg-primary)] pb-24 text-[#101914] selection:bg-emerald-500/20 selection:text-emerald-900 dark:text-zinc-100 md:pb-0">
      <ZeloThemeBackground />
      <Navbar currentLocale={locale} onChangeLocale={setLocale} />

      <main id="main-content" className="relative z-10">
        <HomeHero locale={locale} />

        <section id="fluxo" className="relative overflow-hidden bg-zinc-950 py-28 text-white sm:py-32">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-start gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-20">
              <div className="max-w-xl">
                <h2 className="text-balance font-display text-4xl font-black leading-[1.02] tracking-[-0.04em] text-white sm:text-6xl">{language.flow.title}</h2>
                <p className="mt-6 max-w-lg text-base leading-relaxed text-zinc-300 sm:text-lg">{language.flow.intro}</p>
                <Link href="#recursos" className="mt-8 inline-flex min-h-[46px] items-center gap-2 rounded-full border border-emerald-300/30 px-5 py-3 text-sm font-bold text-emerald-200 transition-colors hover:border-emerald-200 hover:bg-emerald-300/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
                  {language.flow.action}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="rounded-[30px] border border-white/10 bg-[#17251e] p-4 shadow-[0_24px_80px_-36px_rgba(52,211,153,0.65)] sm:p-6">
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-300 text-sm font-black text-[#102018]">Z</div>
                    <div>
                      <p className="text-sm font-bold text-white">{language.flow.boardTitle}</p>
                      <p className="mt-1 text-xs text-emerald-100/60">{language.flow.boardNote}</p>
                    </div>
                  </div>
                  <Sparkles className="mt-1 h-5 w-5 text-emerald-300" aria-hidden="true" />
                </div>

                <div className="relative mt-7 space-y-5 pl-8">
                  <div className="absolute bottom-5 left-[11px] top-3 w-px bg-emerald-300/30" aria-hidden="true" />
                  {language.flow.stages.map((stage, index) => {
                    const Icon = stageIcons[index];
                    return (
                      <div key={stage.title} className="relative grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-5">
                        <div className="absolute -left-[29px] top-0 flex h-6 w-6 items-center justify-center rounded-full border border-emerald-300/40 bg-[#17251e] text-emerald-200">
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                        <p className="text-sm font-bold text-emerald-200">{stage.title}</p>
                        <div>
                          <p className="text-sm font-semibold text-white">{stage.label}</p>
                          <p className="mt-1 text-xs leading-relaxed text-zinc-400">{stage.body}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-7 flex flex-col gap-2 rounded-2xl border border-emerald-300/20 bg-emerald-300/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-xs uppercase tracking-[0.14em] text-emerald-100/60">{language.flow.nextLabel}</span>
                  <span className="text-sm font-bold text-emerald-100">{language.flow.nextValue}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="recursos" className="border-t border-zinc-200/80 py-28 dark:border-zinc-800/80 sm:py-32">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-end gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
              <h2 className="max-w-2xl text-balance font-display text-4xl font-black leading-[1.03] tracking-[-0.04em] text-zinc-950 dark:text-zinc-50 sm:text-6xl">{language.resources.title}</h2>
              <p className="max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-lg">{language.resources.intro}</p>
            </div>

            <div className="mt-14 grid gap-5 md:grid-cols-12">
              {language.resources.cards.map((card, index) => {
                const Icon = resourceIcons[index];
                const span = index === 0 || index === 3 ? 'md:col-span-7' : 'md:col-span-5';
                return (
                  <article key={card.title} className={`bento-card group min-h-[330px] ${span}`}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.13em] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">{card.label}</span>
                    </div>
                    <h3 className="mt-7 max-w-lg font-display text-2xl font-black leading-tight tracking-[-0.03em] text-zinc-950 dark:text-zinc-50 sm:text-3xl">{card.title}</h3>
                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">{card.body}</p>

                    <div className="mt-8 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/70">
                      <div className="flex items-center justify-between gap-3 border-b border-zinc-200/80 pb-3 dark:border-zinc-800">
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">{card.visualTitle}</span>
                        <ArrowUpRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      </div>
                      <div className="mt-4 grid gap-2 sm:grid-cols-3">
                        {card.visualItems.map((item, itemIndex) => (
                          <div key={item} className={`rounded-xl border px-3 py-3 text-xs font-semibold ${itemIndex === 1 ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200' : 'border-zinc-200 bg-white text-[#56635d] dark:border-zinc-800 dark:bg-zinc-900 dark:text-[#d8e5de]'}`}>
                            <span className="block h-1 w-8 rounded-full bg-emerald-500/50" aria-hidden="true" />
                            <span className="mt-3 block">{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="estudio" className="px-4 pb-28 sm:px-6 sm:pb-32 lg:px-8">
          <div className="container mx-auto max-w-7xl overflow-hidden rounded-[34px] bg-[#102018] text-white">
            <div className="grid items-center gap-10 p-6 sm:p-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:p-16">
              <div className="max-w-xl">
                <h2 className="text-balance font-display text-4xl font-black leading-[1.03] tracking-[-0.04em] text-white sm:text-6xl">{language.experience.title}</h2>
                <p className="mt-6 text-base leading-relaxed text-emerald-50/70 sm:text-lg">{language.experience.intro}</p>
                <ul className="mt-8 space-y-4">
                  {language.experience.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-3 text-sm text-emerald-50/90">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/login" className="mt-9 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-emerald-300 px-5 py-3 text-sm font-bold text-[#102018] transition-transform hover:-translate-y-0.5 hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#102018]">
                  {language.experience.action}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="rounded-[26px] border border-white/10 bg-[#f6f3ea] p-4 text-zinc-950 shadow-[0_24px_70px_-34px_rgba(52,211,153,0.7)] sm:p-6">
                <div className="flex items-center justify-between gap-4 border-b border-zinc-200 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-sm font-black text-emerald-800">Z</div>
                    <div>
                      <p className="text-sm font-black">{language.experience.panelTitle}</p>
                      <p className="mt-1 text-xs text-zinc-500">Zelo workspace · local preview</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-emerald-600/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">review</span>
                </div>

                <div className="mt-4 divide-y divide-zinc-200/80">
                  {language.experience.panelRows.map((row) => (
                    <div key={row.label} className="grid gap-2 py-4 sm:grid-cols-[7rem_1fr_auto] sm:items-center sm:gap-4">
                      <span className="text-xs font-semibold uppercase tracking-[0.1em] text-zinc-500">{row.label}</span>
                      <span className="text-sm font-bold text-zinc-900">{row.value}</span>
                      <span className="w-fit rounded-full bg-zinc-200/70 px-2.5 py-1 text-[10px] font-bold text-zinc-600">{row.state}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-3 text-xs font-semibold text-amber-900">
                  <LockKeyhole className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{language.experience.panelFooter}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="limites" className="border-t border-zinc-200/80 py-28 dark:border-zinc-800/80 sm:py-32">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20">
              <div>
                <h2 className="max-w-xl text-balance font-display text-4xl font-black leading-[1.03] tracking-[-0.04em] text-zinc-950 dark:text-zinc-50 sm:text-6xl">{language.boundaries.title}</h2>
                <p className="mt-6 max-w-lg text-base leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-lg">{language.boundaries.intro}</p>
              </div>

              <div className="divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                {language.boundaries.items.map((item, index) => {
                  const Icon = boundaryIcons[index];
                  return (
                    <article key={item.title} className="grid gap-4 py-6 sm:grid-cols-[2.5rem_0.65fr_1fr] sm:items-start sm:gap-5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h3 className="text-lg font-black tracking-[-0.02em] text-zinc-900 dark:text-zinc-100">{item.title}</h3>
                      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{item.body}</p>
                    </article>
                  );
                })}
              </div>
            </div>
            <p className="mt-8 flex items-start gap-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{language.boundaries.note}</span>
            </p>
          </div>
        </section>

        <section id="duvidas" className="border-t border-zinc-200/80 py-28 dark:border-zinc-800/80 sm:py-32">
          <div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className="max-w-3xl text-balance font-display text-4xl font-black leading-[1.03] tracking-[-0.04em] text-zinc-950 dark:text-zinc-50 sm:text-6xl">{language.faq.title}</h2>
            <div className="mt-12 divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {language.faq.items.map((item) => (
                <details key={item.question} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-left text-base font-bold text-zinc-900 outline-none marker:hidden focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-100">
                    <span>{item.question}</span>
                    <Plus className="h-5 w-5 shrink-0 text-emerald-600 transition-transform group-open:rotate-45 dark:text-emerald-400" aria-hidden="true" />
                  </summary>
                  <p className="hidden max-w-3xl pr-10 pt-3 text-sm leading-relaxed text-zinc-600 group-open:block dark:text-zinc-400">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="comecar" className="bg-emerald-700 py-24 text-white sm:py-28">
          <div className="container mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-balance font-display text-4xl font-black leading-[1.03] tracking-[-0.04em] text-white sm:text-6xl">{language.cta.title}</h2>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-emerald-50/80 sm:text-lg">{language.cta.subtitle}</p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/login?signup=true" className="btn min-h-[48px] bg-white px-7 py-3.5 text-sm font-extrabold text-emerald-800 shadow-[0_12px_30px_-16px_rgba(0,0,0,0.7)] transition-transform hover:-translate-y-0.5 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-700">
                {language.cta.primary}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="#fluxo" className="btn min-h-[48px] border border-white/30 px-7 py-3.5 text-sm font-bold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-700">
                {language.cta.secondary}
              </Link>
            </div>
            <p className="mt-6 text-xs text-emerald-100/70">{language.cta.note}</p>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-zinc-200/80 bg-[var(--bg-primary)] py-8 dark:border-zinc-800/80">
        <div className="container mx-auto flex max-w-7xl flex-col gap-5 px-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>{language.footer}</p>
          <div className="flex items-center gap-4">
            <Link href="/privacidade" className="transition-colors hover:text-emerald-700 dark:hover:text-emerald-300">{locale.startsWith('en') ? 'Privacy' : locale.startsWith('es') ? 'Privacidad' : 'Privacidade'}</Link>
            <Link href="/termos" className="transition-colors hover:text-emerald-700 dark:hover:text-emerald-300">{locale.startsWith('en') ? 'Terms' : locale.startsWith('es') ? 'Términos' : 'Termos'}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
