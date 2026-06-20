'use client';

import React, { useState, useEffect } from 'react';
import { Calendar, Phone, CheckCircle, MessageSquare, ArrowRight, Star, HelpCircle, ChevronRight } from 'lucide-react';

interface Client {
  name: string;
  slug: string;
  logo_url?: string;
  brand_identity?: {
    colors?: {
      primary?: string;
      text?: string;
      background?: string;
    };
  };
}

interface SectionItem {
  title: string;
  description: string;
}

interface LandingPage {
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

export default function LandingPageTemplate({ client, landingPage }: LandingPageTemplateProps) {
  const brandColors = client.brand_identity?.colors || {};
  const primaryColor = brandColors.primary || '#6366f1';
  
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [availableSlots, setAvailableSlots] = useState<{ id: string; description: string; start: string; end: string }[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [formData, setFormData] = useState({ name: '', phone: '', email: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  // Fetch mock or real slots for selected date
  useEffect(() => {
    if (selectedDate && landingPage.cta_destination === 'calendar') {
      // Fetch available slots from calendar freebusy
      // For presentation/demo, we generate 3 slots for the selected day
      const date = new Date(selectedDate);
      const slotsList = [
        { id: 's1', description: '10:00 - 11:00', start: new Date(date.setHours(10, 0)).toISOString(), end: new Date(date.setHours(11, 0)).toISOString() },
        { id: 's2', description: '14:00 - 15:00', start: new Date(date.setHours(14, 0)).toISOString(), end: new Date(date.setHours(15, 0)).toISOString() },
        { id: 's3', description: '16:00 - 17:00', start: new Date(date.setHours(16, 0)).toISOString(), end: new Date(date.setHours(17, 0)).toISOString() },
      ];
      setAvailableSlots(slotsList);
    }
  }, [selectedDate, landingPage.cta_destination]);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !selectedSlot) {
      alert('Por favor preencha todos os campos e selecione um horário.');
      return;
    }

    setIsSubmitting(true);
    // Simulate booking API call
    setTimeout(() => {
      setIsSubmitting(false);
      setBookingSuccess(true);
    }, 1500);
  };

  const benefits = landingPage.sections?.benefits || [
    { title: 'Atendimento Personalizado', description: 'Soluções sob medida para o seu bem-estar e objetivos.' },
    { title: 'Profissionais Qualificados', description: 'Equipe altamente treinada e especializada para te acompanhar.' },
    { title: 'Resultados Comprovados', description: 'Metodologias modernas focadas em performance e qualidade de vida.' }
  ];

  const testimonials = landingPage.sections?.testimonials || [
    { author: 'Ana Silva', role: 'Cliente', text: 'Melhor decisão que tomei. O atendimento é fantástico e os resultados superaram as expectativas!' },
    { author: 'Lucas Martins', role: 'Membro Premium', text: 'Equipe super atenciosa, espaço excelente e acompanhamento de altíssimo nível.' }
  ];

  const faqs = landingPage.sections?.faqs || [
    { question: 'Como funciona a primeira consulta?', answer: 'Realizamos uma avaliação completa do seu perfil, histórico e definimos as metas personalizadas para o seu plano.' },
    { question: 'Quais são as formas de pagamento?', answer: 'Aceitamos cartões de crédito, PIX e oferecemos planos de assinatura mensais ou trimestrais.' }
  ];

  return (
    <div className="min-h-screen text-slate-100 flex flex-col font-sans" style={{ backgroundColor: '#090d16' }}>
      
      {/* Dynamic Ambient Blur */}
      <div 
        className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full filter blur-[150px] opacity-10 pointer-events-none"
        style={{ backgroundColor: primaryColor }}
      />
      
      {/* Header */}
      <header className="relative border-b border-white/5 py-5 z-10 bg-slate-950/40 backdrop-blur-md">
        <div className="container flex justify-between items-center">
          <div className="flex items-center gap-3">
            {client.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={client.logo_url} alt={client.name} className="h-10 w-auto" />
            ) : (
              <span className="text-xl font-bold tracking-tight uppercase" style={{ color: primaryColor }}>
                {client.name}
              </span>
            )}
          </div>
          <div>
            <a 
              href="#agendar" 
              className="btn btn-primary px-5 py-2.5 text-sm rounded-full"
              style={{ backgroundColor: primaryColor, boxShadow: `0 4px 14px 0 ${primaryColor}40` }}
            >
              Agendar Agora
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 z-10">
        <div className="container text-center max-w-3xl">
          <span className="badge badge-info mb-4" style={{ color: primaryColor, borderColor: `${primaryColor}30`, background: `${primaryColor}10` }}>
            Bem-vindo à {client.name}
          </span>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-tight mb-6">
            {landingPage.headline}
          </h1>
          <p className="text-lg md:text-xl text-slate-400 mb-8 max-w-2xl mx-auto leading-relaxed">
            {landingPage.subheadline}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a 
              href="#agendar" 
              className="btn btn-primary px-8 py-4 text-base rounded-full flex items-center justify-center gap-2"
              style={{ backgroundColor: primaryColor, boxShadow: `0 6px 20px 0 ${primaryColor}50` }}
            >
              Iniciar Agendamento <ArrowRight size={18} />
            </a>
            <a href="#beneficios" className="btn btn-secondary px-8 py-4 text-base rounded-full">
              Saber Mais
            </a>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="beneficios" className="relative py-20 z-10 border-t border-white/5 bg-slate-950/20">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold mb-4">Por que nos escolher?</h2>
            <p className="text-slate-400">Oferecemos uma experiência completa com foco total na sua saúde e bem-estar.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {benefits.map((benefit, idx) => (
              <div key={idx} className="glass-card flex flex-col gap-4 p-8">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-white"
                  style={{ backgroundColor: `${primaryColor}20`, border: `1px solid ${primaryColor}40` }}
                >
                  <CheckCircle size={24} style={{ color: primaryColor }} />
                </div>
                <h3 className="text-xl font-bold">{benefit.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="relative py-20 z-10 border-t border-white/5">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold mb-4">O que dizem nossos clientes</h2>
            <p className="text-slate-400">Depoimentos reais de quem já transformou sua rotina conosco.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {testimonials.map((t, idx) => (
              <div key={idx} className="glass-panel p-8 flex flex-col justify-between">
                <div className="flex gap-1 mb-4 text-amber-400">
                  {[...Array(5)].map((_, i) => <Star key={i} size={16} fill="currentColor" />)}
                </div>
                <p className="text-slate-300 italic mb-6 leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                <div>
                  <h4 className="font-bold">{t.author}</h4>
                  <span className="text-xs text-slate-500">{t.role}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Booking Form or WhatsApp Action */}
      <section id="agendar" className="relative py-20 z-10 border-t border-white/5 bg-slate-950/40">
        <div className="container max-w-2xl">
          <div className="glass-card p-8 md:p-10">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold mb-3">Agende sua Sessão</h2>
              <p className="text-slate-400 text-sm">Preencha seus dados para reservar um horário na nossa agenda.</p>
            </div>

            {bookingSuccess ? (
              <div className="text-center py-8 flex flex-col items-center gap-4 animate-fade-in">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mb-2">
                  <CheckCircle size={36} />
                </div>
                <h3 className="text-2xl font-bold text-emerald-400">Solicitação Enviada!</h3>
                <p className="text-slate-400 max-w-md">
                  Seu agendamento foi pré-confirmado no nosso calendário. Um atendente entrará em contato via WhatsApp para confirmar os detalhes.
                </p>
              </div>
            ) : landingPage.cta_destination === 'calendar' ? (
              <form onSubmit={handleBooking} className="flex flex-col gap-5">
                <div className="form-group">
                  <label className="form-label">Nome Completo</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Seu nome"
                    value={formData.name} 
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    className="form-input" 
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label">WhatsApp</label>
                    <input 
                      type="tel" 
                      required 
                      placeholder="(11) 99999-9999"
                      value={formData.phone} 
                      onChange={e => setFormData({...formData, phone: e.target.value})}
                      className="form-input" 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">E-mail</label>
                    <input 
                      type="email" 
                      required 
                      placeholder="seu@email.com"
                      value={formData.email} 
                      onChange={e => setFormData({...formData, email: e.target.value})}
                      className="form-input" 
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label">Escolher Data</label>
                    <input 
                      type="date" 
                      required 
                      value={selectedDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={e => setSelectedDate(e.target.value)}
                      className="form-input" 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Horários Disponíveis</label>
                    <select 
                      required
                      value={selectedSlot}
                      onChange={e => setSelectedSlot(e.target.value)}
                      disabled={!selectedDate}
                      className="form-select"
                    >
                      <option value="">{selectedDate ? '-- Selecione o horário --' : '-- Escolha uma data primeiro --'}</option>
                      {availableSlots.map(slot => (
                        <option key={slot.id} value={slot.id}>{slot.description}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="btn btn-primary w-full py-4 text-base rounded-xl mt-4 flex items-center justify-center gap-2"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Calendar size={18} /> {isSubmitting ? 'Agendando...' : 'Confirmar Agendamento'}
                </button>
              </form>
            ) : (
              // WhatsApp Direct Link CTA
              <div className="text-center flex flex-col gap-6 items-center">
                <p className="text-slate-300">
                  Agende sua sessão diretamente pelo WhatsApp falando com um de nossos especialistas em tempo real.
                </p>
                <a 
                  href={`https://wa.me/5511999999999?text=Ol%C3%A1%21+Gostaria+de+agendar+uma+consulta+pela+landing+page+da+${encodeURIComponent(client.name)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary px-8 py-4 rounded-xl flex items-center gap-2 text-base"
                  style={{ backgroundColor: '#25D366', boxShadow: '0 4px 14px 0 rgba(37, 211, 102, 0.4)' }}
                >
                  <MessageSquare size={20} /> Conversar no WhatsApp
                </a>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="relative py-20 z-10 border-t border-white/5 bg-slate-950/20">
        <div className="container max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4 flex items-center justify-center gap-2">
              <HelpCircle size={28} style={{ color: primaryColor }} /> Dúvidas Frequentes
            </h2>
          </div>
          <div className="flex flex-col gap-4">
            {faqs.map((faq, idx) => (
              <details key={idx} className="glass-card group p-5 cursor-pointer">
                <summary className="font-bold flex justify-between items-center list-none select-none">
                  <span>{faq.question}</span>
                  <span className="transition-transform group-open:rotate-180">
                    <ChevronRight size={18} />
                  </span>
                </summary>
                <p className="text-slate-400 text-sm mt-3 pt-3 border-t border-white/5 leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 mt-auto bg-slate-950">
        <div className="container text-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {client.name}. Todos os direitos reservados.</p>
          <p className="mt-2 opacity-50">Desenvolvido com Automação de IA.</p>
        </div>
      </footer>

    </div>
  );
}
