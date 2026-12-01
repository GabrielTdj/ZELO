'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabaseBrowser as supabase } from '@/lib/supabase-browser';
import { authenticatedFetch, checkAuthSession } from '@/lib/auth';
import { 
  Sparkles, Globe, ArrowRight, ArrowLeft, Bot, RotateCw, Edit, Trash2, Plus, CheckCircle2,
  Building2, QrCode, Calendar, MessageSquare, ShieldCheck, Target, HeartHandshake, Zap, Copy
} from 'lucide-react';

interface Client {
  id: string;
  name: string;
  slug: string;
  brand_description?: string;
  google_calendar_id?: string;
  brand_identity?: Record<string, unknown>;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

function OnboardingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Etapa 1: Campos 1, 2, 3 + Extração em Segundo Plano (Gemini 1.5 Flash)
  const [companyName, setCompanyName] = useState('');
  const [nicho, setNicho] = useState('estetica');
  const [ofertaCarroChefe, setOfertaCarroChefe] = useState('');
  const [dorCliente, setDorCliente] = useState('');
  const [url, setUrl] = useState('');
  const [tone, setTone] = useState('Profissional');
  const [brandDesc, setBrandDesc] = useState('');
  
  // IA Scrape Background state
  const [loadingScrape, setLoadingScrape] = useState(false);
  const [scrapeMsg, setScrapeMsg] = useState('');
  const [scrapeSuccess, setScrapeSuccess] = useState(false);

  // Etapa 2: Campos 4 e 5 (Top 3 FAQs + Objetivo de Conversão)
  const [objetivoConversao, setObjetivoConversao] = useState('Agendamento de Consulta de Avaliação');
  const [faqs, setFaqs] = useState<FaqItem[]>([
    { id: '1', question: '', answer: '' },
    { id: '2', question: '', answer: '' },
    { id: '3', question: '', answer: '' }
  ]);

  // Etapa 3: WhatsApp QR Code (Evolution API)
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const [qrStatus, setQrStatus] = useState<string>('disconnected');
  const [qrError, setQrError] = useState<string | null>(null);
  const [loadingQr, setLoadingQr] = useState(false);

  // Etapa 4: Google Calendar
  const [googleCalendarId, setGoogleCalendarId] = useState('');

  // Etapa 5 & Conclusão
  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [readinessAudit, setReadinessAudit] = useState<{ isColdStart: boolean; recommendation: string } | null>(null);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const auth = await checkAuthSession(router);
      if (!auth) return;

      if (!clientId) {
        router.replace('/dashboard');
        return;
      }
      if (!auth.profile.client_id || clientId !== auth.profile.client_id) {
        setClient(null);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('clients')
        .select('id, name, slug, brand_description, google_calendar_id, brand_identity')
        .eq('id', auth.profile.client_id)
        .single();

      if (error || !data) {
        setClient(null);
        setLoading(false);
        return;
      }

      const clientData = data;
      setClient(clientData);
      setCompanyName(clientData.name || '');
      setBrandDesc(clientData.brand_description || '');
      if (clientData.google_calendar_id) {
        setGoogleCalendarId(clientData.google_calendar_id);
      }

      const identity = (clientData.brand_identity as Record<string, unknown>) || {};
      if (identity.nicho && typeof identity.nicho === 'string') setNicho(identity.nicho);
      if (identity.oferta_carro_chefe && typeof identity.oferta_carro_chefe === 'string') setOfertaCarroChefe(identity.oferta_carro_chefe);
      if (identity.dor_cliente && typeof identity.dor_cliente === 'string') setDorCliente(identity.dor_cliente);
      if (identity.tone && typeof identity.tone === 'string') setTone(identity.tone);
      if (identity.objetivo_conversao && typeof identity.objetivo_conversao === 'string') setObjetivoConversao(identity.objetivo_conversao);

      setLoading(false);

      void (async () => {
        try {
          const checkRes = await authenticatedFetch('/api/onboarding/check');
          if (checkRes.ok) {
            const checkJson = await checkRes.json();
            const firstAudit = Array.isArray(checkJson.audit) ? checkJson.audit[0] : null;
            if (firstAudit && typeof firstAudit.isColdStart === 'boolean') {
              setReadinessAudit({
                isColdStart: firstAudit.isColdStart,
                recommendation: String(firstAudit.recommendation || ''),
              });
            }
          }
        } catch {
          // Non-blocking audit status
        }
      })();
    };

    init();
  }, [clientId, router]);

  // Handler para chamar extração via Gemini 1.5 Flash em background
  const handleExtractToneAndBrand = async () => {
    setLoadingScrape(true);
    setScrapeMsg('Lendo Instagram/Site e identificando tom de voz via IA...');
    setScrapeSuccess(false);

    try {
      const response = await authenticatedFetch('/api/onboarding/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, nicho, clientId })
      });

      const result = await response.json();
      if (response.ok && result.data) {
        const data = result.data;
        if (data.brand_identity) {
          if (data.brand_identity.tone) setTone(data.brand_identity.tone);
          if (data.brand_identity.oferta_carro_chefe && !ofertaCarroChefe) setOfertaCarroChefe(data.brand_identity.oferta_carro_chefe);
          if (data.brand_identity.dor_cliente && !dorCliente) setDorCliente(data.brand_identity.dor_cliente);
          if (data.brand_identity.objetivo_conversao && !objetivoConversao) setObjetivoConversao(data.brand_identity.objetivo_conversao);
        }
        if (data.brand_description) setBrandDesc(data.brand_description);
        if (data.name && !companyName) setCompanyName(data.name);

        if (Array.isArray(data.faq) && data.faq.length >= 3) {
          setFaqs(data.faq.slice(0, 3).map((f: { question: string; answer: string }, i: number) => ({
            id: String(i + 1),
            question: f.question,
            answer: f.answer
          })));
        }

        setScrapeSuccess(true);
        setScrapeMsg('Tom de voz e dados extraídos com sucesso!');
      } else {
        setScrapeMsg('Não foi possível ler a URL. Preencha manualmente ou ajuste os dados.');
      }
    } catch (err) {
      console.error('Scrape error:', err);
      setScrapeMsg('Erro ao se comunicar com o serviço de IA. Prossiga no modo manual.');
    } finally {
      setLoadingScrape(false);
    }
  };

  // Handler para buscar QR Code da Evolution API
  const handleFetchQrCode = async () => {
    if (!clientId) return;
    setLoadingQr(true);
    setQrError(null);
    try {
      const res = await authenticatedFetch(`/api/whatsapp/qr?clientId=${clientId}`);
      const data = await res.json();
      if (res.ok) {
        if (data.connected) {
          setQrStatus('connected');
        } else if (data.qrcode) {
          setQrCodeData(data.qrcode);
          setQrStatus('qrcode_ready');
        } else {
          setQrStatus('unavailable');
          setQrError('O provedor não confirmou conexão nem disponibilizou um QR Code.');
        }
      } else {
        setQrStatus('unavailable');
        setQrError(data.error || 'Integração WhatsApp indisponível para consulta.');
      }
    } catch (err) {
      console.error('QR fetch error:', err);
      setQrStatus('unavailable');
      setQrError('Não foi possível consultar o provedor WhatsApp.');
    } finally {
      setLoadingQr(false);
    }
  };

  // Edição dos 3 FAQs
  const handleUpdateFaq = (id: string, field: 'question' | 'answer', val: string) => {
    setFaqs(prev => prev.map(item => item.id === id ? { ...item, [field]: val } : item));
  };

  // Salvar Onboarding final
  const handleFinishOnboarding = async () => {
    if (!clientId) return;
    setSaving(true);

    try {
      const response = await authenticatedFetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          name: companyName,
          brandDescription: brandDesc,
          brandIdentity: {
            nicho,
            oferta_carro_chefe: ofertaCarroChefe,
            dor_cliente: dorCliente,
            tone,
            objetivo_conversao: objetivoConversao,
          },
          faqs: faqs.map(f => ({ question: f.question, answer: f.answer })),
          googleCalendarId: googleCalendarId || undefined
        })
      });

      const result = await response.json();
      if (!response.ok || result.status !== 'configuration_saved') {
        throw new Error(result.error || 'Erro ao concluir onboarding.');
      }

      setCompleted(true);
      setStep(5);
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Falha ao concluir configuração.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400 gap-3">
        <RotateCw className="animate-spin text-emerald-400" size={24} />
        <span className="font-mono text-xs uppercase tracking-wider">Carregando Onboarding Guiado...</span>
      </div>
    );
  }

  if (!client) {
    return <div className="p-8 text-center text-zinc-500 font-mono text-xs">Cliente não encontrado.</div>;
  }

  return (
    <div className="w-full min-w-0 overflow-x-hidden p-4 md:p-10 max-w-4xl mx-auto space-y-8 text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Header Wizard Indicator */}
      <div className="p-6 border border-zinc-200 dark:border-white/10 rounded-2xl bg-white dark:bg-zinc-950/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-700 dark:text-emerald-400 font-bold">
              Configuração Inicial do Chatbot
            </span>
            <h1 className="text-xl font-bold font-syne text-zinc-900 dark:text-white">Wizard de Onboarding Guiado</h1>
          </div>
          <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-mono font-bold">
            Etapa {step} de 5
          </div>
        </div>

        {/* Multi-step Navigation Progress */}
        <div className="grid grid-cols-5 gap-2 pt-2">
          {[
            { s: 1, label: 'Identidade' },
            { s: 2, label: 'FAQ & Conversão' },
            { s: 3, label: 'WhatsApp' },
            { s: 4, label: 'Google Calendar' },
            { s: 5, label: 'Conclusão' }
          ].map((item) => (
            <div key={item.s} className="space-y-1.5">
              <div className={`h-1.5 rounded-full transition-all ${
                step === item.s
                  ? 'bg-emerald-500 shadow-sm shadow-emerald-400/50'
                  : step > item.s
                  ? 'bg-emerald-500/50'
                  : 'bg-zinc-200 dark:bg-zinc-800'
              }`} />
              <div className={`text-[10px] font-syne truncate text-center ${
                step === item.s ? 'text-zinc-900 dark:text-white font-bold' : step > item.s ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-zinc-500 dark:text-zinc-400'
              }`}>
                {item.s}. {item.label}
              </div>
            </div>
          ))}
        </div>
        {readinessAudit && (
          <div
            data-testid="onboarding-readiness-banner"
            className={`text-xs font-mono px-3 py-2 rounded-xl border ${
              readinessAudit.isColdStart
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {readinessAudit.recommendation}
          </div>
        )}
      </div>

      {/* STEP 1: Nome da Empresa & Nicho (Campo 1) + Extração de Tom de Voz via IA em Segundo Plano */}
      {step === 1 && (
        <div className="p-6 md:p-8 border border-zinc-200 dark:border-white/10 rounded-2xl bg-white dark:bg-zinc-950/90 shadow-sm space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-white/10">
            <Building2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-lg font-bold font-syne text-zinc-900 dark:text-white">Etapa 1: Identidade da Marca & Tom de Voz</h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Informe os dados básicos da empresa ou extraia tom de voz e marca em segundo plano via IA.</p>
            </div>
          </div>

          {/* Scrape Gemini Box */}
          <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-xs font-bold font-syne">
                <Sparkles className="w-4 h-4" /> Proposta de tom de voz por IA
              </div>
              {scrapeSuccess && (
                <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                  Proposta gerada para revisão
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Cole um link público. A IA pode propor tom de voz, oferta e FAQs; nenhuma proposta entra na base ativa sem revisão.
            </p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Globe className="w-4 h-4 absolute left-3 top-3.5 text-zinc-400" />
                <input
                  type="url"
                  placeholder="https://instagram.com/suaclinica ou https://seu-site.com.br"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                onClick={handleExtractToneAndBrand}
                disabled={loadingScrape}
                className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold font-syne uppercase flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {loadingScrape ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {loadingScrape ? 'Analisando...' : 'Extrair com IA'}
              </button>
            </div>
            {scrapeMsg && (
              <p className={`text-[11px] font-mono font-bold ${scrapeSuccess ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {scrapeMsg}
              </p>
            )}
          </div>

          <div className="space-y-4 pt-2">
            {/* CAMPO 1: Nome da Empresa & Nicho */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300 uppercase block mb-1 font-bold">
                  Campo 1: Nome da Empresa / Marca *
                </label>
                <input
                  data-testid="onboarding-company-name-input"
                  type="text"
                  placeholder="Ex: Clínica Odonto Premium"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300 uppercase block mb-1 font-bold">
                  Nicho de Atuação *
                </label>
                <select
                  data-testid="onboarding-niche-select"
                  value={nicho}
                  onChange={(e) => setNicho(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs focus:border-emerald-500 focus:outline-none"
                >
                  <option value="estetica">Estética e Saúde Beleza</option>
                  <option value="odontologia">Odontologia & Sorriso</option>
                  <option value="direito">Advocacia & Jurídico</option>
                  <option value="imobiliaria">Imobiliário & Corretores</option>
                  <option value="consultoria">Consultoria & Serviços B2B</option>
                  <option value="geral">Outros Serviços Profissionais</option>
                </select>
              </div>
            </div>

            {/* Tom de Voz extraído/selecionado */}
            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300 uppercase block mb-1 font-bold">
                Tom de Voz do Atendimento (Extraído via IA ou Personalizado)
              </label>
              <select
                data-testid="onboarding-tone-select"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-emerald-700 dark:text-emerald-400 text-xs focus:border-emerald-500 focus:outline-none font-bold"
              >
                <option value="Profissional">Profissional & Executivo</option>
                <option value="Acolhedor">Acolhedor & Empático</option>
                <option value="Descontraído">Descontraído & Jovem</option>
                <option value="Sofisticado">Sofisticado & Exclusivo</option>
                <option value="Focado em Vendas">Focado em Vendas & Persuasivo</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-zinc-200 dark:border-white/10">
            <button
              data-testid="onboarding-step1-next-btn"
              disabled={!companyName.trim()}
              onClick={() => {
                if (!companyName.trim()) return;
                setStep(2);
              }}
              className="btn-primary px-6 py-3 rounded-xl text-xs font-bold font-syne uppercase flex items-center gap-2 cursor-pointer"
            >
              Avançar para Etapa 2 <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Oferta Carro-Chefe, Dor do Cliente, Top 3 FAQs e Objetivo de Conversão (Campos 2, 3, 4, 5) */}
      {step === 2 && (
        <div className="p-6 md:p-8 border border-zinc-200 dark:border-white/10 rounded-2xl bg-white dark:bg-zinc-950/90 shadow-sm space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-white/10">
            <Target className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-lg font-bold font-syne text-zinc-900 dark:text-white">Etapa 2: Estratégia de Vendas & Base de Conhecimento</h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Configure a oferta principal, a dor tratada, as dúvidas frequentes e a meta de conversão.</p>
            </div>
          </div>

          {/* CAMPO 2: Oferta Carro-Chefe */}
          <div>
            <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300 uppercase block mb-1 font-bold">
              Campo 2: Oferta Carro-Chefe (Principal Serviço/Produto) *
            </label>
            <input
              data-testid="onboarding-offer-input"
              type="text"
              placeholder="Ex: Tratamento Invisalign, Harmonização Facial, Planejamento Tributário"
              value={ofertaCarroChefe}
              onChange={(e) => setOfertaCarroChefe(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs focus:border-emerald-500 focus:outline-none"
            />
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">Qual serviço/produto gera a maior parte da receita ou atrai mais novos clientes?</span>
          </div>

          {/* CAMPO 3: Dor do Cliente */}
          <div>
            <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300 uppercase block mb-1 font-bold">
              Campo 3: Principal Dor ou Desejo do Cliente Ideal *
            </label>
            <textarea
              data-testid="onboarding-pain-input"
              rows={2}
              placeholder="Ex: Vergonha de sorrir em fotos, medo de sentir dor em procedimentos, insatisfação com rugas de expressão"
              value={dorCliente}
              onChange={(e) => setDorCliente(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* CAMPO 5: Objetivo de Conversão */}
          <div>
            <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300 uppercase block mb-1 font-bold">
              Campo 5: Objetivo Principal de Conversão *
            </label>
            <select
              data-testid="onboarding-goal-select"
              value={objetivoConversao}
              onChange={(e) => setObjetivoConversao(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold focus:border-emerald-500 focus:outline-none"
            >
              <option value="Agendamento de Consulta de Avaliação">Agendamento de Consulta / Avaliação (Google Calendar)</option>
              <option value="Solicitação de Orçamento pelo WhatsApp">Solicitação de Orçamento pelo WhatsApp</option>
              <option value="Venda Direta / Checkout Digital">Venda Direta / Envio de Link de Pagamento</option>
              <option value="Qualificação e Encaminhamento para Atendente Humano">Qualificação e Triagem para Atendente Humano</option>
            </select>
          </div>

          {/* CAMPO 4: Top 3 FAQs */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300 uppercase block font-bold">
                Campo 4: Top 3 Perguntas Frequentes (Base de Conhecimento FAQ) *
              </label>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono font-bold">
                Enviado para revisão antes de uso
              </span>
            </div>

            {faqs.map((faq, idx) => (
              <div key={faq.id} className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-zinc-500 dark:text-zinc-400 uppercase">
                    Pergunta #{idx + 1}
                  </span>
                </div>
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => handleUpdateFaq(faq.id, 'question', e.target.value)}
                  placeholder="Pergunta do cliente..."
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs font-bold"
                />
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) => handleUpdateFaq(faq.id, 'answer', e.target.value)}
                  placeholder="Resposta oficial da marca..."
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 text-zinc-800 dark:text-zinc-300 text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-between pt-4 border-t border-zinc-200 dark:border-white/10">
            <button
              onClick={() => setStep(1)}
              className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white text-xs flex items-center gap-2 cursor-pointer hover:bg-zinc-100 dark:hover:bg-white/5"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <button
              data-testid="onboarding-step2-next-btn"
              onClick={() => setStep(3)}
              className="btn-primary px-6 py-3 rounded-xl text-xs font-bold font-syne uppercase flex items-center gap-2 cursor-pointer"
            >
              Avançar para WhatsApp <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Conexão WhatsApp (Evolution API QR Code) */}
      {step === 3 && (
        <div className="p-6 md:p-8 border border-zinc-200 dark:border-white/10 rounded-2xl bg-white dark:bg-zinc-950/90 shadow-sm space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-white/10">
            <MessageSquare className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-lg font-bold font-syne text-zinc-900 dark:text-white">Etapa 3: Conexão WhatsApp (Evolution API)</h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Vincule o número de WhatsApp da sua empresa para iniciar a automação.</p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 text-center space-y-4 max-w-md mx-auto">
            {qrStatus === 'connected' ? (
              <div className="space-y-3 py-4">
                <CheckCircle2 className="w-16 h-16 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h3 className="text-base font-bold font-syne text-zinc-900 dark:text-white">WhatsApp Conectado!</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">A instância de automação está ativa e pronta para responder novos leads.</p>
              </div>
            ) : qrCodeData ? (
              <div className="space-y-3">
                <img src={qrCodeData} alt="QR Code WhatsApp" className="w-48 h-48 mx-auto bg-white p-2 rounded-xl shadow-sm border border-zinc-200" />
                <p className="text-xs text-zinc-700 dark:text-zinc-300">Abra o WhatsApp no celular &gt; Aparelhos conectados &gt; Conectar aparelho</p>
              </div>
            ) : (
              <div className="space-y-3 py-4">
                <QrCode className="w-16 h-16 text-zinc-400 dark:text-zinc-600 mx-auto" />
                <h3 className="text-sm font-bold font-syne text-zinc-900 dark:text-white">WhatsApp ainda não verificado</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Consulte a integração para verificar conexão ou receber um QR Code do seu WhatsApp.
                </p>
                <button
                  type="button"
                  data-testid="onboarding-qr-btn"
                  onClick={handleFetchQrCode}
                  disabled={loadingQr}
                  className="btn-primary px-6 py-2.5 rounded-xl text-xs font-bold font-syne uppercase flex items-center gap-2 mx-auto cursor-pointer"
                >
                  {loadingQr ? <RotateCw className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
                  {loadingQr ? 'Consultando integração...' : 'Consultar integração WhatsApp'}
                </button>
                {qrError && <p role="alert" className="text-xs text-amber-700 dark:text-amber-300">{qrError}</p>}
              </div>
            )}

            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono pt-2">
              Você pode pular esta etapa. A conexão depende de plano, configuração e confirmação do provedor.
            </p>
          </div>

          <div className="flex justify-between pt-4 border-t border-zinc-200 dark:border-white/10">
            <button
              onClick={() => setStep(2)}
              className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white text-xs flex items-center gap-2 cursor-pointer hover:bg-zinc-100 dark:hover:bg-white/5"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <button
              data-testid="onboarding-step3-next-btn"
              onClick={() => setStep(4)}
              className="btn-primary px-6 py-3 rounded-xl text-xs font-bold font-syne uppercase flex items-center gap-2 cursor-pointer"
            >
              Avançar para Agenda Google <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Conexão Google Calendar */}
      {step === 4 && (
        <div className="p-6 md:p-8 border border-zinc-200 dark:border-white/10 rounded-2xl bg-white dark:bg-zinc-950/90 shadow-sm space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-white/10">
            <Calendar className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-lg font-bold font-syne text-zinc-900 dark:text-white">Etapa 4: Autorização Google Calendar</h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Conecte sua agenda para que o robô consiga verificar horários livres e realizar agendamentos automaticamente.</p>
            </div>
          </div>

          {/* Service Account Email Box with Copy Button */}
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                E-mail Oficial do Bot Agendador Zelo.AI
              </span>
              <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                Gratuito e Seguro
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                readOnly
                value="zelo-calendar-bot@zelo-calendar.iam.gserviceaccount.com"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-mono select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && navigator.clipboard) {
                    navigator.clipboard.writeText('zelo-calendar-bot@zelo-calendar.iam.gserviceaccount.com');
                  }
                }}
                className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold font-syne uppercase flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                Copiar E-mail da IA
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-5 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-white/10 space-y-3">
              <h3 className="text-xs font-bold text-zinc-900 dark:text-white font-syne flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Como autorizar a IA na sua agenda (Passo a Passo em 30s):
              </h3>
              <ol className="text-xs text-zinc-700 dark:text-zinc-300 space-y-2.5 list-decimal pl-4">
                <li>
                  Acesse o seu <a href="https://calendar.google.com" target="_blank" rel="noopener noreferrer" className="text-emerald-600 dark:text-emerald-400 underline font-bold hover:text-emerald-700 dark:hover:text-emerald-300">Google Calendar no computador (calendar.google.com)</a>.
                </li>
                <li>
                  No menu lateral esquerdo, passe o mouse sobre a sua agenda, clique nos <strong>três pontinhos (⋮)</strong> e selecione <strong>Configurações e Compartilhamento</strong>.
                </li>
                <li>
                  Role até a seção <strong>&quot;Compartilhar com pessoas específicas&quot;</strong>, clique em <strong>+ Adicionar pessoas</strong> e cole o e-mail que você copiou acima: <code className="text-emerald-700 dark:text-emerald-400 bg-zinc-100 dark:bg-zinc-950 px-1.5 py-0.5 rounded font-mono text-[11px]">zelo-calendar-bot@zelo-calendar.iam.gserviceaccount.com</code>.
                </li>
                <li>
                  No campo de Permissão, escolha <strong>&quot;Fazer alterações em eventos&quot;</strong> (ou &quot;Fazer alterações e gerenciar compartilhamento&quot;) e clique em <strong>Enviar</strong>.
                </li>
              </ol>
            </div>

            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-300 uppercase block mb-1 font-bold">
                E-mail da sua Conta Google Calendar (ou ID da Agenda)
              </label>
              <input
                data-testid="onboarding-calendar-input"
                type="text"
                placeholder="seuemail@gmail.com ou primary"
                value={googleCalendarId}
                onChange={(e) => setGoogleCalendarId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs focus:border-emerald-500 focus:outline-none font-mono"
              />
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono mt-1">
                Insira o seu e-mail do Gmail ou deixe &quot;primary&quot; para utilizar a agenda principal.
              </p>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-zinc-200 dark:border-white/10">
            <button
              onClick={() => setStep(3)}
              className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white text-xs flex items-center gap-2 cursor-pointer hover:bg-zinc-100 dark:hover:bg-white/5"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <button
              data-testid="onboarding-step4-next-btn"
              onClick={() => setStep(5)}
              className="btn-primary px-6 py-3 rounded-xl text-xs font-bold font-syne uppercase flex items-center gap-2 cursor-pointer"
            >
              Avançar para Resumo <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: Resumo e Conclusão */}
      {step === 5 && (
        <div className="p-6 md:p-8 border border-zinc-200 dark:border-white/10 rounded-2xl bg-white dark:bg-zinc-950/90 shadow-sm space-y-6">
          {!completed ? (
            <>
              <div className="text-center space-y-2 pb-4 border-b border-zinc-200 dark:border-white/10">
                <Zap className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h2 className="text-2xl font-bold font-syne text-zinc-900 dark:text-white">Resumo e Finalização</h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
                  Confira as configurações extraídas antes de ativar o assistente oficial do Zelo.AI.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 space-y-2">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400 block font-bold">Identidade do Negócio</span>
                  <div><strong className="text-zinc-900 dark:text-white">Empresa:</strong> <span className="text-zinc-700 dark:text-zinc-300">{companyName}</span></div>
                  <div><strong className="text-zinc-900 dark:text-white">Nicho:</strong> <span className="text-zinc-700 dark:text-zinc-300 capitalize">{nicho}</span></div>
                  <div><strong className="text-zinc-900 dark:text-white">Tom de Voz:</strong> <span className="text-emerald-700 dark:text-emerald-400 font-bold">{tone}</span></div>
                  <div><strong className="text-zinc-900 dark:text-white">Oferta:</strong> <span className="text-zinc-700 dark:text-zinc-300">{ofertaCarroChefe || 'Não especificado'}</span></div>
                  <div><strong className="text-zinc-900 dark:text-white">Dor do Cliente:</strong> <span className="text-zinc-700 dark:text-zinc-300">{dorCliente || 'Não especificado'}</span></div>
                </div>

                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 space-y-2">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400 block font-bold">Estratégia & Base</span>
                  <div><strong className="text-zinc-900 dark:text-white">Objetivo:</strong> <span className="text-zinc-700 dark:text-zinc-300">{objetivoConversao}</span></div>
                  <div><strong className="text-zinc-900 dark:text-white">Base FAQ:</strong> <span className="text-emerald-700 dark:text-emerald-400 font-bold">{faqs.length} perguntas cadastradas</span></div>
                  <div><strong className="text-zinc-900 dark:text-white">Google Calendar:</strong> <span className="text-zinc-700 dark:text-zinc-300 font-mono">{googleCalendarId || 'Pendente'}</span></div>
                  <div><strong className="text-zinc-900 dark:text-white">WhatsApp Status:</strong> <span className="text-zinc-700 dark:text-zinc-300">{qrStatus === 'connected' ? 'Conectado (verificado)' : qrStatus === 'qrcode_ready' ? 'QR disponível para revisão' : 'Não verificado'}</span></div>
                </div>
              </div>

              <div className="flex justify-between pt-4 border-t border-zinc-200 dark:border-white/10">
                <button
                  onClick={() => setStep(4)}
                  className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white text-xs flex items-center gap-2 cursor-pointer hover:bg-zinc-100 dark:hover:bg-white/5"
                >
                  <ArrowLeft className="w-4 h-4" /> Voltar
                </button>
                <button
                  data-testid="onboarding-finish-btn"
                  onClick={handleFinishOnboarding}
                  disabled={saving}
                  className="btn-primary px-8 py-3 rounded-xl text-xs font-bold font-syne uppercase flex items-center gap-2 cursor-pointer"
                >
                  {saving ? <RotateCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {saving ? 'Salvando configuração...' : 'Salvar configuração'}
                </button>
              </div>
            </>
          ) : (
            <div data-testid="onboarding-success-card" className="text-center py-8 space-y-4">
              <CheckCircle2 className="w-16 h-16 text-emerald-600 dark:text-emerald-400 mx-auto animate-bounce" />
              <h2 className="text-3xl font-extrabold font-syne text-zinc-900 dark:text-white">Configuração salva</h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-sm mx-auto">
                Os dados de <strong>{companyName}</strong> foram salvos. Perguntas enviadas ficam sujeitas à revisão antes de uso pela IA. Nenhum canal, plano ou envio foi ativado por esta etapa.
              </p>
              <button
                data-testid="onboarding-dashboard-btn"
                onClick={() => router.push(`/dashboard?clientId=${clientId}`)}
                className="btn-primary px-8 py-3 rounded-xl text-xs font-bold font-syne uppercase cursor-pointer"
              >
                Ir para o Dashboard Cockpit
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={
      <div className="p-10 text-center text-zinc-400 font-mono text-xs">Carregando Wizard de Onboarding...</div>
    }>
      <OnboardingContent />
    </Suspense>
  );
}
