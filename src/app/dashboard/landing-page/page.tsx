'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabaseBrowser as supabase } from '@/lib/supabase-browser';
import { checkAuthSession, authenticatedFetch } from '@/lib/auth';
import { SAFE_CLIENT_SELECT } from '@/lib/client-safe-fields';
import Link from 'next/link';
import { 
  Save, RotateCw, Layout, Eye, Smartphone, Monitor, Tablet, Lock, ArrowRight, ShieldCheck
} from 'lucide-react';

interface Client {
  id: string;
  name: string;
  slug: string;
  active_tier: string;
  has_lp_addon?: boolean;
  brand_identity?: {
    colors?: {
      primary?: string;
    };
  };
}

interface SectionItem {
  title: string;
  description: string;
}

interface FaqItem {
  question: string;
  answer: string;
}

interface LandingPage {
  id: string;
  client_id: string;
  headline: string;
  subheadline: string;
  sections: {
    benefits?: SectionItem[];
    faqs?: FaqItem[];
  };
  cta_destination: string;
  is_published: boolean;
  claim_review_status?: 'pending' | 'approved' | 'rejected';
  claim_evidence?: Record<string, string>;
  claim_reviewed_at?: string | null;
}

function LandingPageEditorContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [lp, setLp] = useState<LandingPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submittingEvidence, setSubmittingEvidence] = useState(false);
  const [evidenceMessage, setEvidenceMessage] = useState<string | null>(null);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'benefits' | 'evidence'>('general');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const [headline, setHeadline] = useState('');
  const [subheadline, setSubheadline] = useState('');
  const [ctaDestination, setCtaDestination] = useState('whatsapp');
  const [benefits, setBenefits] = useState<SectionItem[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [evidenceSource, setEvidenceSource] = useState('');
  const [evidencePeriod, setEvidencePeriod] = useState('');
  const [evidenceSample, setEvidenceSample] = useState('');
  const [evidenceMethod, setEvidenceMethod] = useState('');
  const [evidenceAuthorization, setEvidenceAuthorization] = useState('');

  const loadLpData = useCallback(async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('landing_pages')
        .select('*')
        .eq('client_id', id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setLp(data as LandingPage);
        setHeadline(data.headline);
        setSubheadline(data.subheadline);
        setCtaDestination(data.cta_destination);
        setBenefits(data.sections?.benefits || []);
        setFaqs(data.sections?.faqs || []);
        const ev = (data.claim_evidence || {}) as Record<string, string>;
        setEvidenceSource(ev.source || '');
        setEvidencePeriod(ev.period || '');
        setEvidenceSample(ev.sample || '');
        setEvidenceMethod(ev.method || '');
        setEvidenceAuthorization(ev.authorization || '');
      } else {
        setLp(null);
      }
    } catch (err) {
      console.error('Error loading landing page configuration:', err);
    }
  }, []);

  const loadClientsAndSelectActive = useCallback(async (profile: { client_id: string | null; role: string }) => {
    try {
      if (!profile.client_id || (clientId && clientId !== profile.client_id)) return;
      const { data: active, error: clientsErr } = await supabase.from('clients').select(SAFE_CLIENT_SELECT).eq('id', profile.client_id).single();
      if (clientsErr) throw clientsErr;
      if (!active) return;
      setClient(active as Client);
      await loadLpData(profile.client_id);
    } catch (err) {
      console.error('Error loading landing page clients:', err);
    } finally {
      setLoading(false);
    }
  }, [clientId, loadLpData]);

  useEffect(() => {
    const initLpEditor = async () => {
      setLoading(true);
      const auth = await checkAuthSession(router);
      if (!auth) return;

      if (auth.profile.client_id && !clientId) {
          router.replace(`/dashboard/landing-page?clientId=${auth.profile.client_id}`);
          return;
      }

      await loadClientsAndSelectActive(auth.profile);
    };

    initLpEditor();
  }, [clientId, router, loadClientsAndSelectActive]);

  const handleCreateDefaultLp = async () => {
    if (!client) return;
    setSaving(true);
    try {
      const defaultData = {
        client_id: client.id,
        headline: `Informações da ${client.name}`,
        subheadline: 'Conteúdo em rascunho para revisão antes da publicação.',
        cta_destination: 'whatsapp',
        sections: {
          benefits: [
            { title: 'Informações de atendimento', description: 'Descreva somente fatos que possam ser comprovados antes de solicitar publicação.' },
          ],
          faqs: [
            { question: 'Como solicitar atendimento?', answer: 'Informe aqui o processo real adotado pela empresa.' },
          ],
        },
        is_published: false,
        claim_review_status: 'pending',
        claim_evidence: {},
        claim_reviewed_by: null,
        claim_reviewed_at: null,
      };

      const { data, error } = await supabase
        .from('landing_pages')
        .insert(defaultData)
        .select()
        .single();

      if (error) throw error;

      setLp(data as LandingPage);
      setHeadline(data.headline);
      setSubheadline(data.subheadline);
      setCtaDestination(data.cta_destination);
      setBenefits(data.sections?.benefits || []);
      setFaqs(data.sections?.faqs || []);

    } catch (err) {
      console.error('Error creating default LP:', err);
      alert('Erro ao criar Landing Page padrão.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLp = async () => {
    if (!client) return;
    setSaving(true);
    try {
      const payload = {
        client_id: client.id,
        headline,
        subheadline,
        cta_destination: ctaDestination,
        sections: {
          benefits,
          faqs
        },
        is_published: false,
        claim_review_status: 'pending',
        claim_evidence: {},
        claim_reviewed_by: null,
        claim_reviewed_at: null,
      };

      if (lp) {
        const { error } = await supabase
          .from('landing_pages')
          .update(payload)
          .eq('id', lp.id)
          .eq('client_id', client.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('landing_pages')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        setLp(data as LandingPage);
      }

      alert('Rascunho salvo. A publicação exige revisão de claims e evidências.');
    } catch (err) {
      console.error('Error saving landing page:', err);
      alert('Erro ao salvar Landing Page.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !lp) return;
    setSubmittingEvidence(true);
    setEvidenceMessage(null);
    setEvidenceError(null);
    try {
      const res = await authenticatedFetch('/api/landing-page/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id,
          action: 'submit_evidence',
          claimEvidence: {
            source: evidenceSource.trim(),
            period: evidencePeriod.trim(),
            sample: evidenceSample.trim(),
            method: evidenceMethod.trim(),
            authorization: evidenceAuthorization.trim(),
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setEvidenceError(json.error || 'Erro ao enviar evidências para revisão.');
        return;
      }
      if (json.landingPage) {
        setLp(json.landingPage as LandingPage);
      }
      setEvidenceMessage(json.message || 'Evidências enviadas para aprovação administrativa.');
    } catch (err) {
      console.error('Error submitting LP evidence:', err);
      setEvidenceError('Falha de rede ao enviar evidências.');
    } finally {
      setSubmittingEvidence(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-zinc-400 gap-3">
        <RotateCw className="animate-spin text-amber-500" size={24} />
        <span className="font-mono text-xs uppercase tracking-wider">Carregando Construtor Visual...</span>
      </div>
    );
  }

  if (!client) return null;

  const hasLpUnlocked = client.active_tier === 'premium' || client.has_lp_addon === true;

  return (
    <div className="w-full min-w-0 overflow-x-hidden p-6 md:p-10 space-y-8 max-w-7xl mx-auto text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            Configuração de rascunho público
            {hasLpUnlocked ? (
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Editor habilitado
              </span>
            ) : (
              <span className="text-xs font-mono font-extrabold px-2.5 py-0.5 rounded-full bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-500" /> [Upgrade Requerido]
              </span>
            )}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Edite rascunhos; a rota pública exige revisão de claims e evidências.</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/lp/${client.slug}`}
            target="_blank"
            rel="noreferrer"
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-transparent shadow-sm text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white text-xs font-bold font-outfit flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-4 h-4 text-amber-500" /> Ver Página Pública
          </Link>
          {hasLpUnlocked && (
            <button
              type="button"
              onClick={handleSaveLp}
              disabled={saving}
              className="btn-gold min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-bold font-outfit uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg hover:scale-[1.02] transition-all"
            >
              {saving ? <RotateCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Salvando...' : 'Salvar rascunho'}
            </button>
          )}
        </div>
      </div>

      {/* Teaser UX Lock Overlay Banner when not unlocked */}
      {!hasLpUnlocked && (
        <div className="p-8 rounded-3xl space-y-4 border border-amber-500/40 bg-amber-500/5 dark:bg-amber-500/10 relative overflow-hidden shadow-sm">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                <Lock className="w-3.5 h-3.5" /> ACESSO NÃO HABILITADO PARA ESTE TENANT
              </div>
              <h3 className="text-xl font-extrabold font-outfit text-zinc-900 dark:text-white">
                Construtor de Landing Pages indisponível para {client.name}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 max-w-xl leading-relaxed">
                O editor completo e a publicação da Landing Page ficam liberados no plano Premium ou com o add-on Landing Page. Nenhuma publicação é criada enquanto o módulo não estiver contratado.
              </p>
            </div>

            <Link
              href="/checkout?plan=premium&addon=lp_addon"
              className="btn-gold px-6 py-3.5 rounded-2xl text-xs font-extrabold font-outfit uppercase tracking-wider flex items-center gap-2 shrink-0 shadow-xl cursor-pointer hover:scale-[1.02] transition-all"
            >
              Desbloquear no Checkout <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {!lp ? (
        <div className="p-12 text-center space-y-4 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
          <Layout className="w-12 h-12 text-amber-500 mx-auto opacity-80" />
          <h3 className="text-xl font-bold font-outfit text-zinc-900 dark:text-white">Nenhum rascunho de Landing Page</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Gere uma estrutura neutra e registre evidências antes de solicitar qualquer publicação.
          </p>
          <button
            type="button"
            onClick={handleCreateDefaultLp}
            disabled={saving}
            className="btn-gold px-8 py-3 rounded-xl text-xs font-bold font-outfit uppercase tracking-wider"
          >
            Gerar Landing Page Padrão
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Form Configurator */}
          <div className="lg:col-span-6 p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-6">
            {/* Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-200 dark:border-white/10">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('general')}
                  className={`min-h-[36px] px-3 py-2 rounded-lg text-xs font-mono font-bold transition-all ${
                    activeTab === 'general' ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  Geral
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('benefits')}
                  className={`min-h-[36px] px-3 py-2 rounded-lg text-xs font-mono font-bold transition-all ${
                    activeTab === 'benefits' ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  Diferenciais ({benefits.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('evidence')}
                  className={`min-h-[36px] px-3 py-2 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === 'evidence' ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Evidências &amp; Publicação
                </button>
              </div>
              <span
                data-testid="lp-review-status-badge"
                className={`text-[11px] font-mono px-2.5 py-1 rounded-full border ${
                  lp.is_published && lp.claim_review_status === 'approved'
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                    : lp.claim_review_status === 'rejected'
                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                }`}
              >
                {lp.is_published && lp.claim_review_status === 'approved'
                  ? 'Publicado (Aprovado)'
                  : lp.claim_review_status === 'rejected'
                  ? 'Revisão Rejeitada'
                  : 'Pendente de Aprovação'}
              </span>
            </div>

            {/* General Tab */}
            {activeTab === 'general' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="landing-headline" className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Título Principal (Headline)</label>
                  <input
                    id="landing-headline"
                    name="headline"
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label htmlFor="landing-subheadline" className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Subtítulo (Subheadline)</label>
                  <textarea
                    id="landing-subheadline"
                    name="subheadline"
                    rows={3}
                    value={subheadline}
                    onChange={(e) => setSubheadline(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label htmlFor="landing-cta-destination" className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Destino do Botão Principal (CTA)</label>
                  <select
                    id="landing-cta-destination"
                    name="cta_destination"
                    value={ctaDestination}
                    onChange={(e) => setCtaDestination(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    <option value="whatsapp">Redirecionar para o WhatsApp Bot</option>
                    <option value="calendar">Abrir Calendário de Agendamento</option>
                  </select>
                </div>
              </div>
            )}

            {/* Benefits Tab */}
            {activeTab === 'benefits' && (
              <div className="space-y-3">
                {benefits.map((b, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 space-y-2">
                    <input
                      type="text"
                      value={b.title}
                      onChange={(e) => {
                        const next = [...benefits];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setBenefits(next);
                      }}
                      placeholder="Título do diferencial"
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={b.description}
                      onChange={(e) => {
                        const next = [...benefits];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setBenefits(next);
                      }}
                      placeholder="Descrição verificável"
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 text-xs"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setBenefits([...benefits, { title: '', description: '' }])}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-zinc-200 dark:border-white/10 text-xs font-mono hover:bg-zinc-100 dark:hover:bg-white/5"
                >
                  + Adicionar diferencial
                </button>
              </div>
            )}

            {/* Evidence & Publication Tab */}
            {activeTab === 'evidence' && (
              <form onSubmit={handleSubmitEvidence} className="space-y-3" data-testid="lp-evidence-form">
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Para publicar esta Landing Page em <code>/lp/{client.slug}</code>, informe as 5 evidências auditáveis de claims e envie para aprovação do administrador em <Link href="/admin" className="underline text-amber-500">/admin</Link>.
                </p>
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label htmlFor="lp-ev-source" className="text-[11px] font-mono uppercase block mb-1 font-bold text-zinc-700 dark:text-zinc-400">Fonte (source)</label>
                    <input id="lp-ev-source" type="text" required value={evidenceSource} onChange={(e) => setEvidenceSource(e.target.value)} placeholder="Ex: Relatório interno CRM / pesquisa auditada" className="w-full px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-xs" />
                  </div>
                  <div>
                    <label htmlFor="lp-ev-period" className="text-[11px] font-mono uppercase block mb-1 font-bold text-zinc-700 dark:text-zinc-400">Período (period)</label>
                    <input id="lp-ev-period" type="text" required value={evidencePeriod} onChange={(e) => setEvidencePeriod(e.target.value)} placeholder="Ex: Jan–Mar 2026" className="w-full px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-xs" />
                  </div>
                  <div>
                    <label htmlFor="lp-ev-sample" className="text-[11px] font-mono uppercase block mb-1 font-bold text-zinc-700 dark:text-zinc-400">Amostra (sample)</label>
                    <input id="lp-ev-sample" type="text" required value={evidenceSample} onChange={(e) => setEvidenceSample(e.target.value)} placeholder="Ex: 120 atendimentos concluídos" className="w-full px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-xs" />
                  </div>
                  <div>
                    <label htmlFor="lp-ev-method" className="text-[11px] font-mono uppercase block mb-1 font-bold text-zinc-700 dark:text-zinc-400">Método (method)</label>
                    <input id="lp-ev-method" type="text" required value={evidenceMethod} onChange={(e) => setEvidenceMethod(e.target.value)} placeholder="Ex: Contagem de registros no Supabase sem deduplicação" className="w-full px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-xs" />
                  </div>
                  <div>
                    <label htmlFor="lp-ev-auth" className="text-[11px] font-mono uppercase block mb-1 font-bold text-zinc-700 dark:text-zinc-400">Autorização (authorization)</label>
                    <input id="lp-ev-auth" type="text" required value={evidenceAuthorization} onChange={(e) => setEvidenceAuthorization(e.target.value)} placeholder="Ex: Autorizado por Responsável Técnico / Proprietário" className="w-full px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-xs" />
                  </div>
                </div>
                {evidenceError && (
                  <p className="text-xs font-mono text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-xl p-2.5">{evidenceError}</p>
                )}
                {evidenceMessage && (
                  <p className="text-xs font-mono text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-2.5">{evidenceMessage}</p>
                )}
                <button
                  type="submit"
                  disabled={!hasLpUnlocked || submittingEvidence}
                  data-testid="submit-lp-evidence-btn"
                  className="btn-gold min-h-[44px] w-full px-4 py-2.5 rounded-xl text-xs font-bold font-outfit uppercase tracking-wider disabled:opacity-50"
                >
                  {submittingEvidence ? 'Enviando...' : 'Solicitar Revisão e Publicação'}
                </button>
              </form>
            )}
          </div>

          {/* Right Column: Live Viewport Preview Frame */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 font-bold uppercase">Simulação Viewport</span>
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-slate-900 border border-zinc-200 dark:border-white/10">
                <button
                  type="button"
                  aria-label="Pré-visualizar em desktop"
                  aria-pressed={previewDevice === 'desktop'}
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer ${previewDevice === 'desktop' ? 'bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-400 dark:text-zinc-500'}`}
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Pré-visualizar em tablet"
                  aria-pressed={previewDevice === 'tablet'}
                  onClick={() => setPreviewDevice('tablet')}
                  className={`p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer ${previewDevice === 'tablet' ? 'bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-400 dark:text-zinc-500'}`}
                >
                  <Tablet className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Pré-visualizar em celular"
                  aria-pressed={previewDevice === 'mobile'}
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer ${previewDevice === 'mobile' ? 'bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-400 dark:text-zinc-500'}`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className={`mx-auto transition-all duration-300 border border-zinc-200 dark:border-white/15 rounded-2xl bg-zinc-950 p-6 overflow-hidden shadow-2xl ${
              previewDevice === 'mobile' ? 'max-w-[340px]' : previewDevice === 'tablet' ? 'max-w-[500px]' : 'w-full'
            }`}>
              <div className="text-center space-y-3">
                <span className="text-[10px] font-mono px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  ✦ {client.name}
                </span>
                <h2 className="text-xl font-extrabold font-outfit text-white leading-tight">
                  {headline || 'Sua Headline Aqui'}
                </h2>
                <p className="text-xs text-zinc-400 font-sans leading-relaxed">
                  {subheadline || 'Seu subtítulo aparecerá neste local.'}
                </p>
                <button type="button" className="btn-gold w-full py-3 rounded-xl text-xs font-bold font-outfit uppercase">
                  Agendar Agora
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LandingPageEditor() {
  return (
    <Suspense fallback={
      <div className="p-10 text-center text-zinc-400 font-mono text-xs">Carregando Editor...</div>
    }>
      <LandingPageEditorContent />
    </Suspense>
  );
}
