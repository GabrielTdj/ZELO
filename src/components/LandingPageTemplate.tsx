'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle, MessageSquare, ArrowRight, HelpCircle, ChevronDown, Calendar, Sparkles } from 'lucide-react';
import RevealOnScroll from '@/components/RevealOnScroll';

function localToUtc(year: number, monthZeroIndexed: number, day: number, hour: number, timezone: string): Date {
  const guessUtc = new Date(Date.UTC(year, monthZeroIndexed, day, hour, 0, 0));
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false
    });
    
    const parts = formatter.formatToParts(guessUtc);
    const partMap = Object.fromEntries(parts.map(p => [p.type, p.value]));
    
    const tzYear = Number(partMap.year);
    const tzMonth = Number(partMap.month) - 1;
    const tzDay = Number(partMap.day);
    const tzHour = Number(partMap.hour === '24' ? '00' : partMap.hour);
    const tzMin = Number(partMap.minute);
    
    const tzLocalTime = Date.UTC(tzYear, tzMonth, tzDay, tzHour, tzMin, 0);
    const targetLocalTime = Date.UTC(year, monthZeroIndexed, day, hour, 0, 0);
    
    const diff = targetLocalTime - tzLocalTime;
    return new Date(guessUtc.getTime() + diff);
  } catch {
    throw new Error(`Timezone inválido: ${timezone}`);
  }
}

export interface Client {
  name: string;
  slug: string;
  logo_url?: string;
  brand_identity?: {
    colors?: {
      primary?: string;
      text?: string;
      background?: string;
    };
    font?: string;
    toneOfVoice?: string;
  };
  locale?: string;
  currency_symbol?: string;
  timezone?: string;
}

interface SectionItem {
  title: string;
  description: string;
}

export interface LandingPage {
  headline: string;
  subheadline: string;
  sections: {
    benefits?: SectionItem[];
    faqs?: { question: string; answer: string }[];
  };
  cta_destination: string; // 'whatsapp' | 'calendar'
}

interface LandingPageTemplateProps {
  client: Client;
  landingPage: LandingPage;
}


export default function LandingPageTemplate({ client, landingPage }: LandingPageTemplateProps) {
  const isSpanish = client.locale?.startsWith('es');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [availableSlots, setAvailableSlots] = useState<{ id: string; description: string; start: string; end: string }[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [formData, setFormData] = useState({ name: '', phone: '', email: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);
  const whatsappDestination = (() => {
    try {
      const parsed = new URL(landingPage.cta_destination);
      return parsed.protocol === 'https:' && parsed.hostname === 'wa.me' && !parsed.search && /^\/\d{10,15}$/.test(parsed.pathname)
        ? parsed.toString()
        : null;
    } catch {
      return null;
    }
  })();
  const [utmParams, setUtmParams] = useState({
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    fbclid: '',
    gclid: ''
  });

  useEffect(() => {
    const parseParams = async () => {
      await Promise.resolve();
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        setUtmParams({
          utm_source: params.get('utm_source') || '',
          utm_medium: params.get('utm_medium') || '',
          utm_campaign: params.get('utm_campaign') || '',
          fbclid: params.get('fbclid') || '',
          gclid: params.get('gclid') || ''
        });
      }
    };
    parseParams();
  }, []);

  // Fetch real available slots for selected date
  useEffect(() => {
    const fetchSlots = async () => {
      if (!selectedDate || landingPage.cta_destination !== 'calendar' || !client.timezone) {
        setAvailableSlots([]);
        return;
      }

      try {
        const response = await fetch(`/api/calendar/freebusy?slug=${client.slug}&date=${selectedDate}`);
        const data = await response.json();
        if (!response.ok || !data.success || data.status !== 'delivered') {
          setAvailableSlots([]);
          return;
        }
        const busySlots = data.busy || [];

        const [year, month, day] = selectedDate.split('-').map(Number);
        const generated: typeof availableSlots = [];
        const clientTz = client.timezone;

        for (let hour = 9; hour < 18; hour++) {
          const slotStart = localToUtc(year, month - 1, day, hour, clientTz);
          const slotEnd = localToUtc(year, month - 1, day, hour + 1, clientTz);

          const startISO = slotStart.toISOString();
          const endISO = slotEnd.toISOString();

          const isBusy = busySlots.some((bs: { start: string; end: string }) => {
            const bsStart = new Date(bs.start).getTime();
            const bsEnd = new Date(bs.end).getTime();
            return slotStart.getTime() < bsEnd && slotEnd.getTime() > bsStart;
          });

          if (!isBusy) {
            const padHour = (h: number) => String(h).padStart(2, '0');
            generated.push({
              id: `slot_${hour}`,
              description: `${padHour(hour)}:00 - ${padHour(hour + 1)}:00`,
              start: startISO,
              end: endISO,
            });
          }
        }

        setAvailableSlots(generated);
      } catch (err) {
        console.error('Error fetching available slots:', err);
        setAvailableSlots([]);
      }
    };

    fetchSlots();
  }, [selectedDate, landingPage.cta_destination, client.slug, client.timezone]);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.email || !selectedSlot) {
      alert(isSpanish ? 'Por favor complete todos los campos y seleccione un horario.' : 'Por favor preencha todos os campos e selecione um horário.');
      return;
    }

    const slot = availableSlots.find(s => s.id === selectedSlot);
    if (!slot) {
      alert(isSpanish ? 'Horario seleccionado inválido.' : 'Horário selecionado inválido.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/calendar/book', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          slug: client.slug,
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          slotStart: slot.start,
          slotEnd: slot.end,
          ...utmParams
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || (isSpanish ? 'Error al realizar el agendamiento.' : 'Erro ao realizar agendamento.'));
      }

      if (result.status !== 'scheduled') {
        alert(isSpanish
          ? 'La solicitud fue registrada, pero el proveedor todavía no confirmó la cita.'
          : 'A solicitação foi registrada, mas o provedor ainda não confirmou o agendamento.');
        return;
      }
      setBookingSuccess(true);
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : (isSpanish ? 'Hubo un error técnico al intentar agendar.' : 'Houve um erro técnico ao tentar agendar.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const benefits = landingPage.sections?.benefits || [];

  const faqs = landingPage.sections?.faqs || [];

  return (
    <div className="min-h-screen text-white flex flex-col font-sans bg-zinc-950">
      {/* Background glow accent */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-emerald-500/10 blur-[140px] rounded-full" />
      </div>

      {/* Header */}
      <header className="relative border-b border-white/10 py-5 z-10 bg-zinc-950/80 backdrop-blur-xl">
        <div className="container flex justify-between items-center px-4">
          <div className="flex items-center gap-3">
            {client.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={client.logo_url} alt={client.name} className="h-9 w-auto" />
            ) : (
              <span className="text-xl font-extrabold font-syne text-white tracking-tight uppercase">
                {client.name}
              </span>
            )}
          </div>
          <div>
            <a 
              href="#agendar" 
              className="btn-primary px-6 py-2.5 text-xs font-bold font-syne uppercase tracking-wider rounded-xl shadow-lg flex items-center gap-2"
            >
              <Calendar className="w-3.5 h-3.5" />
              Agendar Agora
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 z-10">
        <div className="container text-center max-w-3xl px-4">
          <RevealOnScroll direction="scale">
            <span className="badge mb-6 inline-flex text-xs font-mono font-semibold px-4 py-1.5 rounded-full uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Página de agendamento — {client.name}
            </span>
          </RevealOnScroll>
          <RevealOnScroll direction="up" delay={100}>
            <h1 className="text-4xl md:text-6xl font-extrabold font-syne tracking-tight leading-[1.08] mb-6 text-white">
              {landingPage.headline}
            </h1>
          </RevealOnScroll>
          <RevealOnScroll direction="up" delay={200}>
            <p className="text-base sm:text-lg text-zinc-300 mb-10 max-w-2xl mx-auto leading-relaxed">
              {landingPage.subheadline}
            </p>
          </RevealOnScroll>
          <RevealOnScroll direction="up" delay={300}>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <a 
                href="#agendar" 
                className="btn-primary px-8 py-4 text-xs font-extrabold font-syne uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 shadow-2xl"
              >
                Solicitar horário <ArrowRight className="w-4 h-4" />
              </a>
              <a href="#beneficios" className="px-8 py-4 text-xs font-bold font-syne uppercase tracking-wider rounded-xl border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10">
                Saber Mais
              </a>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="beneficios" className="relative py-24 z-10 border-t border-white/10 bg-zinc-900/40">
        <div className="container px-4">
          <RevealOnScroll direction="up">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest font-bold mb-2 block">Diferenciais</span>
              <h2 className="text-3xl md:text-4xl font-extrabold font-syne text-white mb-4">Por que nos escolher?</h2>
              <p className="text-zinc-400 text-sm">Informações publicadas pela empresa para este fluxo de atendimento.</p>
            </div>
          </RevealOnScroll>
          
          <div className={`grid gap-6 ${benefits.length <= 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
            {benefits.map((benefit, idx) => (
              <RevealOnScroll key={idx} direction="up" delay={idx * 100}>
                <div className="p-8 h-full flex flex-col justify-between rounded-2xl border border-white/10 bg-zinc-950/80 backdrop-blur-xl shadow-lg">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-6 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold font-syne text-white mb-3">{benefit.title}</h3>
                    <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">{benefit.description}</p>
                  </div>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* Booking Form or WhatsApp Action */}
      <section id="agendar" className="relative py-24 z-10 border-t border-white/10 bg-zinc-900/40">
        <div className="container max-w-2xl px-4">
          <RevealOnScroll direction="up">
            <div className="p-8 md:p-12 rounded-3xl border border-white/10 bg-zinc-950/90 backdrop-blur-2xl shadow-2xl">
              <div className="text-center mb-10">
                <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest font-bold mb-2 block">{isSpanish ? 'Citas' : 'Agendamentos'}</span>
                <h2 className="text-3xl font-extrabold font-syne text-white mb-3">{isSpanish ? 'Solicita un horario' : 'Solicite um horário'}</h2>
                <p className="text-zinc-400 text-xs">{isSpanish ? 'La disponibilidad y la confirmación dependen del proveedor configurado.' : 'A disponibilidade e a confirmação dependem do provedor configurado.'}</p>
              </div>

              {bookingSuccess ? (
                <div className="text-center py-10 flex flex-col items-center gap-5">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center text-emerald-400 bg-emerald-500/10 border border-emerald-500/30">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-extrabold font-syne text-emerald-400 uppercase tracking-wider">{isSpanish ? '¡Cita Confirmada!' : 'Agendamento Confirmado!'}</h3>
                  <p className="text-xs text-zinc-400 max-w-sm leading-relaxed">
                    {isSpanish ? 'El proveedor confirmó este horario.' : 'O provedor confirmou este horário.'}
                  </p>
                </div>
              ) : landingPage.cta_destination === 'calendar' ? (
                <form onSubmit={handleBooking} className="flex flex-col gap-5">
                  <div>
                    <label className="text-[11px] uppercase font-mono text-zinc-400 mb-2 block">{isSpanish ? 'Nombre Completo' : 'Nome Completo'}</label>
                    <input 
                      type="text" 
                      required 
                      placeholder={isSpanish ? 'Ej: Juan Pérez' : 'Ex: Clara Silva'}
                      value={formData.name} 
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500" 
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] uppercase font-mono text-zinc-400 mb-2 block">WhatsApp</label>
                      <input 
                        type="tel" 
                        required 
                        placeholder={isSpanish ? '+52 55 1234 5678' : '(11) 99999-9999'}
                        value={formData.phone} 
                        onChange={e => setFormData({...formData, phone: e.target.value})}
                        className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] uppercase font-mono text-zinc-400 mb-2 block">{isSpanish ? 'Correo Electrónico' : 'E-mail'}</label>
                      <input 
                        type="email" 
                        required 
                        placeholder={isSpanish ? 'ejemplo@correo.com' : 'exemplo@email.com'}
                        value={formData.email} 
                        onChange={e => setFormData({...formData, email: e.target.value})}
                        className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500" 
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] uppercase font-mono text-zinc-400 mb-2 block">{isSpanish ? 'Elegir Fecha' : 'Escolher Data'}</label>
                      <input 
                        type="date" 
                        required 
                        value={selectedDate}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={e => setSelectedDate(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] uppercase font-mono text-zinc-400 mb-2 block">{isSpanish ? 'Horarios Disponibles' : 'Horários Disponíveis'}</label>
                      <select 
                        required
                        value={selectedSlot}
                        onChange={e => setSelectedSlot(e.target.value)}
                        disabled={!selectedDate}
                        className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
                      >
                        <option value="">{selectedDate ? (isSpanish ? '-- Seleccione el horario --' : '-- Selecione o horário --') : (isSpanish ? '-- Elija la fecha primero --' : '-- Escolha a data primeiro --')}</option>
                        {availableSlots.map(slot => (
                          <option key={slot.id} value={slot.id}>{slot.description}</option>
                        ))}
                      </select>
                    </div>
                  </div>
 
                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="btn-primary w-full py-4 text-xs font-bold font-syne uppercase tracking-wider rounded-xl mt-3 shadow-xl"
                  >
                    {isSubmitting ? 'Confirmando...' : (isSpanish ? 'Realizar Reserva' : 'Realizar Agendamento')}
                  </button>
                </form>
              ) : (
                <div className="text-center flex flex-col gap-6 items-center py-4">
                  <p className="text-zinc-300 text-xs sm:text-sm max-w-sm leading-relaxed">
                    {whatsappDestination
                      ? (isSpanish ? 'Abre WhatsApp para consultar servicios y disponibilidad con el equipo.' : 'Abra o WhatsApp para consultar serviços e disponibilidade com a equipe.')
                      : (isSpanish ? 'El canal de WhatsApp todavía no fue configurado para esta página.' : 'O canal de WhatsApp ainda não foi configurado para esta página.')}
                  </p>
                  {whatsappDestination && (
                    <a
                      href={`${whatsappDestination}?text=${encodeURIComponent(isSpanish ? `Hola, encontré la página de ${client.name}.` : `Olá, encontrei a página da ${client.name}.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary px-8 py-4 rounded-xl flex items-center gap-2 text-xs font-bold font-syne uppercase tracking-wider text-white shadow-xl"
                    >
                      <MessageSquare className="w-4 h-4" /> {isSpanish ? 'Conversar por WhatsApp' : 'Conversar no WhatsApp'}
                    </a>
                  )}
                </div>
              )}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="relative py-24 z-10 border-t border-white/10 bg-zinc-950">
        <div className="container max-w-3xl px-4">
          <RevealOnScroll direction="up">
            <div className="text-center mb-16">
              <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest font-bold mb-2 block">Dúvidas Frequentes</span>
              <h2 className="text-3xl md:text-4xl font-extrabold font-syne text-white flex items-center justify-center gap-2.5">
                <HelpCircle className="w-6 h-6 text-emerald-400" /> Perguntas e Respostas
              </h2>
            </div>
          </RevealOnScroll>

          <div className="flex flex-col gap-4">
            {faqs.map((faq, idx) => {
              const isExpanded = openFaqIdx === idx;
              return (
                <RevealOnScroll key={idx} direction="up" delay={idx * 80}>
                  <div className="rounded-2xl border border-white/10 bg-zinc-900/50 overflow-hidden transition-all duration-300">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isExpanded ? null : idx)}
                      className="w-full text-left p-5 flex justify-between items-center gap-4 cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-bold font-syne text-white leading-relaxed">{faq.question}</span>
                      <ChevronDown 
                        className={`w-4 h-4 text-zinc-400 transition-transform duration-300 ${isExpanded ? 'rotate-180 text-emerald-400' : ''}`}
                      />
                    </button>
                    {isExpanded && (
                      <div className="px-5 pb-5 pt-1 border-t border-white/5 bg-zinc-950/60">
                        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed pt-3 font-sans">
                          {faq.answer}
                        </p>
                      </div>
                    )}
                  </div>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-12 mt-auto bg-zinc-950 text-white">
        <div className="container text-center text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} {client.name}. Todos os direitos reservados.</p>
          <p className="mt-2 text-emerald-400 uppercase tracking-widest text-[10px] font-mono font-bold">Plataforma Zelo.AI Spatial Architecture</p>
        </div>
      </footer>
    </div>
  );
}
