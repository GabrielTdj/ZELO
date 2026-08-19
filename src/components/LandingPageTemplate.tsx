'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle, MessageSquare, ArrowRight, Star, HelpCircle, ChevronDown, Calendar, Sparkles } from 'lucide-react';
import RevealOnScroll from '@/components/RevealOnScroll';
import RoiComparisonBlock from '@/components/RoiComparisonBlock';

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
  } catch (e) {
    // Fallback to America/Sao_Paulo (UTC-3)
    return new Date(Date.UTC(year, monthZeroIndexed, day, hour + 3, 0, 0));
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
    testimonials?: { author: string; role: string; text: string }[];
    faqs?: { question: string; answer: string }[];
  };
  cta_destination: string; // 'whatsapp' | 'calendar'
}

interface LandingPageTemplateProps {
  client: Client;
  landingPage: LandingPage;
}

import ZeloThemeBackground from '@/components/ZeloThemeBackground';

export default function LandingPageTemplate({ client, landingPage }: LandingPageTemplateProps) {
  const isSpanish = client.locale?.startsWith('es');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [availableSlots, setAvailableSlots] = useState<{ id: string; description: string; start: string; end: string }[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [formData, setFormData] = useState({ name: '', phone: '', email: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);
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
      if (!selectedDate || landingPage.cta_destination !== 'calendar') {
        setAvailableSlots([]);
        return;
      }

      try {
        const response = await fetch(`/api/calendar/freebusy?slug=${client.slug}&date=${selectedDate}`);
        const data = await response.json();
        const busySlots = data.success ? data.busy || [] : [];

        const [year, month, day] = selectedDate.split('-').map(Number);
        const generated: typeof availableSlots = [];
        const clientTz = client.timezone || 'America/Sao_Paulo';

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
        const [year, month, day] = selectedDate.split('-').map(Number);
        const fallbackSlots = [];
        const clientTz = client.timezone || 'America/Sao_Paulo';
        for (let hour = 9; hour < 18; hour++) {
          const slotStart = localToUtc(year, month - 1, day, hour, clientTz);
          const slotEnd = localToUtc(year, month - 1, day, hour + 1, clientTz);
          const padHour = (h: number) => String(h).padStart(2, '0');
          fallbackSlots.push({
            id: `slot_${hour}`,
            description: `${padHour(hour)}:00 - ${padHour(hour + 1)}:00`,
            start: slotStart.toISOString(),
            end: slotEnd.toISOString(),
          });
        }
        setAvailableSlots(fallbackSlots);
      }
    };

    fetchSlots();
  }, [selectedDate, landingPage.cta_destination, client.slug]);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !selectedSlot) {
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

      setBookingSuccess(true);
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : (isSpanish ? 'Hubo un error técnico al intentar agendar.' : 'Houve um erro técnico ao tentar agendar.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const benefits = landingPage.sections?.benefits || [
    { title: 'Atendimento Personalizado 24/7', description: 'Soluções sob medida com qualificação por Inteligência Artificial.' },
    { title: 'Agendamento Executivo', description: 'Integração direta com o Google Calendar sem atrito ou filas de espera.' },
    { title: 'Resultados Comprovados', description: 'Metodologias focadas em retenção, alta conversão e inteligência de marca.' }
  ];

  const testimonials = landingPage.sections?.testimonials || [
    { author: 'Dra. Juliana Brandão', role: 'Paciente VIP • Dermatologia & Estética', text: 'Excelente experiência. O agendamento no WhatsApp foi instantâneo, escolhi meu horário e a confirmação com lembrete no Google Calendar foi impecável.' },
    { author: 'Eduardo Guimarães', role: 'Cliente Exclusivo • Consultoria Executiva', text: 'Atendimento de altíssimo padrão. Resposta imediata em menos de 10 segundos e acompanhamento técnico que transmite total segurança e credibilidade.' }
  ];

  const faqs = landingPage.sections?.faqs || [
    { question: 'Como funciona o primeiro agendamento?', answer: 'Selecione uma data e horário no calendário oficial acima. Nossa IA enviará a confirmação imediata pelo WhatsApp.' },
    { question: 'Quais os horários de atendimento disponíveis?', answer: 'Nosso sistema de atendimento IA opera 24 horas por dia, 7 dias por semana.' }
  ];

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
              <Sparkles className="w-3.5 h-3.5 mr-1.5 animate-pulse" /> {client.name} Experiência Oficial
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
                Iniciar Agendamento <ArrowRight className="w-4 h-4" />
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
              <p className="text-zinc-400 text-sm">Oferecemos atendimento executivo com padrão e precisão total.</p>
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

      {/* ROI Comparison Section */}
      <section className="relative py-20 z-10 border-t border-white/10 bg-zinc-950">
        <div className="container max-w-6xl px-4">
          <RevealOnScroll direction="up">
            <RoiComparisonBlock ctaHref="#agendar" ctaText={isSpanish ? 'Reservar con Zelo Autopilot' : 'Agendar com Zelo Autopilot'} />
          </RevealOnScroll>
        </div>
      </section>

      {/* Testimonials */}
      <section className="relative py-24 z-10 border-t border-white/10 bg-zinc-950">
        <div className="container px-4">
          <RevealOnScroll direction="up">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-xs font-mono text-violet-400 uppercase tracking-widest font-bold mb-2 block">Depoimentos</span>
              <h2 className="text-3xl md:text-4xl font-extrabold font-syne text-white mb-4">O que dizem nossos clientes</h2>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {testimonials.map((t, idx) => (
              <RevealOnScroll key={idx} direction={idx % 2 === 0 ? 'left' : 'right'} delay={idx * 100}>
                <div className="p-8 flex flex-col justify-between h-full rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-xl">
                  <div>
                    <div className="flex gap-1 mb-5 text-amber-400">
                      {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-amber-400" />)}
                    </div>
                    <p className="text-zinc-300 italic text-xs sm:text-sm leading-relaxed mb-6">&ldquo;{t.text}&rdquo;</p>
                  </div>
                  <div className="flex items-center gap-3 pt-4 border-t border-white/10 mt-auto">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-extrabold text-xs bg-emerald-500/20 border border-emerald-500/30">
                      {t.author.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-extrabold font-syne text-xs sm:text-sm text-white">{t.author}</h4>
                      <span className="text-[11px] text-zinc-400">{t.role}</span>
                    </div>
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
                <h2 className="text-3xl font-extrabold font-syne text-white mb-3">{isSpanish ? 'Reserva tu Cita' : 'Agende sua Consulta'}</h2>
                <p className="text-zinc-400 text-xs">{isSpanish ? 'Elige la fecha ideal y confirma tu horario en el sistema sincronizado.' : 'Escolha a data ideal e confirme seu horário no sistema sincronizado.'}</p>
              </div>

              {bookingSuccess ? (
                <div className="text-center py-10 flex flex-col items-center gap-5">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center text-emerald-400 bg-emerald-500/10 border border-emerald-500/30">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-extrabold font-syne text-emerald-400 uppercase tracking-wider">{isSpanish ? '¡Cita Confirmada!' : 'Agendamento Confirmado!'}</h3>
                  <p className="text-xs text-zinc-400 max-w-sm leading-relaxed">
                    {isSpanish ? 'Tu horario fue confirmado con éxito. Enviaremos el recordatorio oficial a tu WhatsApp.' : 'Seu horário foi confirmado com sucesso. Enviaremos o lembrete oficial no seu WhatsApp.'}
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
                    {isSpanish ? 'Serás redirigido para conversar con nuestro asistente virtual en WhatsApp en tiempo real.' : 'Você será redirecionado para conversar com nosso assistente virtual no WhatsApp em tempo real.'}
                  </p>
                  <a 
                    href={`https://wa.me/5511999999999?text=${encodeURIComponent(
                      isSpanish 
                        ? `¡Hola! Me gustaría agendar una cita a través de la landing page de ${client.name}.`
                        : `Olá! Gostaria de agendar uma consulta pela landing page da ${client.name}.` +
                        (utmParams.utm_source ? ` [utm_source:${utmParams.utm_source}|utm_campaign:${utmParams.utm_campaign || 'general'}]` : '')
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary px-8 py-4 rounded-xl flex items-center gap-2 text-xs font-bold font-syne uppercase tracking-wider text-white shadow-xl"
                  >
                    <MessageSquare className="w-4 h-4" /> {isSpanish ? 'Conversar por WhatsApp' : 'Conversar no WhatsApp'}
                  </a>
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
