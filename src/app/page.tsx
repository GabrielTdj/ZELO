'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { CalendarClock, DatabaseZap, MessageSquareText, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/navbar';
import HomeHero from '@/components/HomeHero';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import { SupportedLocale } from '@/lib/i18n';

const copy = {
  pt: {
    capabilityTitle: 'Capacidades com fronteiras explícitas',
    capabilityIntro: 'A interface descreve o que o software organiza. Entrega, pagamento e reserva só podem ser promovidos após validação do runtime e confirmação do provedor.',
    capabilities: [
      ['Conversas e propostas', 'Estrutura mensagens e propostas de resposta sem tratar conteúdo do modelo como autorização.'],
      ['Agenda sob confirmação', 'Valida tenant, data, duração e conflito antes de solicitar um evento ao provedor configurado.'],
      ['Dados governados', 'Mantém memória derivada em quarentena, com revisão, proveniência e rollback.'],
    ],
    limitsTitle: 'O que permanece condicionado',
    limits: ['Canais e provedores precisam de configuração válida.', 'Cadências dependem de um scheduler compatível ainda não aprovado.', 'Resultados comerciais, disponibilidade e conformidade jurídica exigem evidência externa própria.', 'Planos e preços públicos aguardam uma fonte comercial aprovada.'],
    evidenceTitle: 'Nível de evidência desta versão',
    evidenceBody: 'Implementação e testes locais podem provar comportamento do código e fixtures. Eles não provam entrega em produção, aderência contratual de provedores, receita, PMF ou conformidade legal.',
    access: 'Acessar ambiente', privacy: 'Privacidade', terms: 'Termos', rights: 'Capacidades apresentadas com limites de evidência.',
  },
  en: {
    capabilityTitle: 'Capabilities with explicit boundaries',
    capabilityIntro: 'The interface describes what the software organizes. Delivery, payment, and booking can advance only after runtime validation and provider confirmation.',
    capabilities: [
      ['Conversations and proposals', 'Structures messages and response proposals without treating model content as authorization.'],
      ['Booking under confirmation', 'Checks tenant, date, duration, and conflicts before requesting an event from the configured provider.'],
      ['Governed data', 'Keeps derived memory quarantined with review, provenance, and rollback.'],
    ],
    limitsTitle: 'What remains conditional',
    limits: ['Channels and providers require valid configuration.', 'Cadences depend on a compatible scheduler that has not been approved.', 'Commercial outcomes, availability, and legal compliance require their own external evidence.', 'Public plans and pricing await an approved commercial source.'],
    evidenceTitle: 'Evidence level for this version',
    evidenceBody: 'Local implementation and tests can prove code and fixture behavior. They do not prove production delivery, provider contract compliance, revenue, PMF, or legal compliance.',
    access: 'Access workspace', privacy: 'Privacy', terms: 'Terms', rights: 'Capabilities shown with explicit evidence limits.',
  },
  es: {
    capabilityTitle: 'Capacidades con límites explícitos',
    capabilityIntro: 'La interfaz describe lo que organiza el software. Entrega, pago y reserva solo avanzan después de validar el runtime y recibir confirmación del proveedor.',
    capabilities: [
      ['Conversaciones y propuestas', 'Estructura mensajes y propuestas de respuesta sin tratar el contenido del modelo como autorización.'],
      ['Agenda bajo confirmación', 'Valida tenant, fecha, duración y conflictos antes de solicitar un evento al proveedor configurado.'],
      ['Datos gobernados', 'Mantiene la memoria derivada en cuarentena con revisión, procedencia y rollback.'],
    ],
    limitsTitle: 'Lo que sigue condicionado',
    limits: ['Los canales y proveedores requieren configuración válida.', 'Las cadencias dependen de un scheduler compatible aún no aprobado.', 'Los resultados comerciales, la disponibilidad y el cumplimiento legal requieren evidencia externa propia.', 'Los planes y precios públicos esperan una fuente comercial aprobada.'],
    evidenceTitle: 'Nivel de evidencia de esta versión',
    evidenceBody: 'La implementación y las pruebas locales pueden demostrar el comportamiento del código y de fixtures. No prueban entrega en producción, contratos de proveedores, ingresos, PMF ni cumplimiento legal.',
    access: 'Acceder al entorno', privacy: 'Privacidad', terms: 'Términos', rights: 'Capacidades presentadas con límites de evidencia.',
  },
} as const;

const icons = [MessageSquareText, CalendarClock, DatabaseZap];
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

  const setLocale = (nextLocale: SupportedLocale) => {
    window.localStorage.setItem('zelo_locale', nextLocale);
    window.dispatchEvent(new Event('zelo-locale-change'));
  };

  const language = locale.startsWith('en') ? copy.en : locale.startsWith('es') ? copy.es : copy.pt;

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col bg-[var(--bg-primary)] text-zinc-900 dark:text-zinc-100 pb-24 md:pb-0">
      <ZeloThemeBackground />
      <Navbar currentLocale={locale} onChangeLocale={setLocale} />
      <main id="main-content" className="relative z-10 flex-1">
        <HomeHero locale={locale} />

        <section id="capacidades" className="py-24 border-t border-zinc-200/80 dark:border-zinc-800/80">
          <div className="container max-w-7xl px-4 sm:px-6 mx-auto grid lg:grid-cols-12 gap-12 lg:gap-16">
            <div className="lg:col-span-5 min-w-0">
              <h2 className="text-3xl sm:text-5xl font-black tracking-[-0.035em] text-balance">{language.capabilityTitle}</h2>
              <p className="mt-5 text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">{language.capabilityIntro}</p>
            </div>
            <div className="lg:col-span-7 divide-y divide-zinc-200 dark:divide-zinc-800 border-y border-zinc-200 dark:border-zinc-800">
              {language.capabilities.map(([title, description], index) => {
                const Icon = icons[index];
                return (
                  <article key={title} className="py-7 flex gap-5 min-w-0">
                    <Icon className="w-6 h-6 mt-1 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold">{title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 break-words">{description}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="limites" className="py-24 bg-white/70 dark:bg-zinc-950/40 border-y border-zinc-200/80 dark:border-zinc-800/80">
          <div className="container max-w-7xl px-4 sm:px-6 mx-auto grid lg:grid-cols-2 gap-12 lg:gap-20 items-start">
            <h2 className="text-3xl sm:text-5xl font-black tracking-[-0.035em] text-balance">{language.limitsTitle}</h2>
            <ul className="space-y-5">
              {language.limits.map((limit) => (
                <li key={limit} className="flex items-start gap-3 text-sm sm:text-base leading-relaxed text-zinc-700 dark:text-zinc-300">
                  <ShieldCheck className="w-5 h-5 mt-0.5 text-zinc-500 shrink-0" aria-hidden="true" />
                  <span>{limit}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="evidencia" className="py-24">
          <div className="container max-w-4xl px-4 sm:px-6 mx-auto text-center">
            <h2 className="text-3xl sm:text-5xl font-black tracking-[-0.035em] text-balance">{language.evidenceTitle}</h2>
            <p className="mt-6 text-base sm:text-lg leading-relaxed text-zinc-600 dark:text-zinc-300">{language.evidenceBody}</p>
            <Link href="/login" className="btn btn-primary mt-8 px-7 py-3.5 text-sm">{language.access}</Link>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-zinc-200 dark:border-zinc-800 py-8">
        <div className="container max-w-7xl px-4 sm:px-6 mx-auto flex flex-col sm:flex-row gap-4 justify-between text-sm text-zinc-500 dark:text-zinc-400">
          <p>© {new Date().getFullYear()} Zelo.AI. {language.rights}</p>
          <nav className="flex gap-5" aria-label="Links legais">
            <Link href="/privacidade" className="hover:text-emerald-600">{language.privacy}</Link>
            <Link href="/termos" className="hover:text-emerald-600">{language.terms}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
