'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { checkAuthSession } from '@/lib/auth';
import Link from 'next/link';
import { 
  Save, RotateCw, Layout, ExternalLink, Plus, Trash2,
  Type, HelpCircle, Eye, Sparkles, Smartphone, Monitor, Tablet, Lock, ArrowRight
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

interface TestimonialItem {
  author: string;
  role: string;
  text: string;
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
    testimonials?: TestimonialItem[];
    faqs?: FaqItem[];
  };
  cta_destination: string;
  is_published: boolean;
}

function LandingPageEditorContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [lp, setLp] = useState<LandingPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'benefits' | 'testimonials' | 'faqs'>('general');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const [headline, setHeadline] = useState('');
  const [subheadline, setSubheadline] = useState('');
  const [ctaDestination, setCtaDestination] = useState('whatsapp');
  const [benefits, setBenefits] = useState<SectionItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);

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
        setTestimonials(data.sections?.testimonials || []);
        setFaqs(data.sections?.faqs || []);
      } else {
        setLp(null);
      }
    } catch (err) {
      console.error('Error loading landing page configuration:', err);
    }
  }, []);

  const loadClientsAndSelectActive = useCallback(async (profile: { client_id: string | null; role: string }) => {
    try {
      let query = supabase.from('clients').select('*');
      
      if (profile.role === 'user' && profile.client_id) {
        query = query.eq('id', profile.client_id);
      } else {
        query = query.order('name');
      }

      const { data: allClients, error: clientsErr } = await query;
      
      if (clientsErr) throw clientsErr;
      const clientsList = (allClients || []) as Client[];

      if (clientsList.length > 0) {
        let active = clientsList[0];
        if (clientId) {
          const found = clientsList.find(c => c.id === clientId);
          if (found) active = found;
        }
        setClient(active);
        await loadLpData(active.id);
      }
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

      if (auth.profile.role === 'user' && auth.profile.client_id) {
        if (clientId !== auth.profile.client_id) {
          router.replace(`/dashboard/landing-page?clientId=${auth.profile.client_id}`);
          return;
        }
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
        headline: `Agendamento e Atendimento Exclusivo ${client.name}`,
        subheadline: 'Qualifique seus serviços e escolha o melhor horário diretamente pelo nosso assistente 24h.',
        cta_destination: 'whatsapp',
        sections: {
          benefits: [
            { title: 'Atendimento Rápido 24/7', description: 'Sem filas de espera ou demora na resposta.' },
            { title: 'Agendamento Direto no Calendário', description: 'Escolha a data ideal com total transparência.' },
          ],
          testimonials: [
            { author: 'Mariana Silva', role: 'Cliente Frequente', text: 'Atendimento excelente e agendamento instantâneo!' },
          ],
          faqs: [
            { question: 'Como funcionar o agendamento?', answer: 'Basta clicar no botão e conversar com nosso assistente virtual.' },
          ],
        },
        is_published: true,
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
      setTestimonials(data.sections?.testimonials || []);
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
          testimonials,
          faqs
        },
        is_published: true,
      };

      if (lp) {
        const { error } = await supabase
          .from('landing_pages')
          .update(payload)
          .eq('id', lp.id);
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

      alert('Landing Page salva e publicada com sucesso!');
    } catch (err) {
      console.error('Error saving landing page:', err);
      alert('Erro ao salvar Landing Page.');
    } finally {
      setSaving(false);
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
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            Gerador de Landing Page & Brand Engine
            {hasLpUnlocked ? (
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Ativo /lp/{client.slug}
              </span>
            ) : (
              <span className="text-xs font-mono font-extrabold px-2.5 py-0.5 rounded-full bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-500" /> [Upgrade Requerido]
              </span>
            )}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Crie e edite Landing Pages conversivas publicadas em /lp/{client.slug}</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/lp/${client.slug}`}
            target="_blank"
            className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-transparent shadow-sm text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white text-xs font-bold font-outfit flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-4 h-4 text-amber-500" /> Ver Página Pública
          </Link>
          {hasLpUnlocked && (
            <button
              onClick={handleSaveLp}
              disabled={saving}
              className="btn-gold px-6 py-2.5 rounded-xl text-xs font-bold font-outfit uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg hover:scale-[1.02] transition-all"
            >
              {saving ? <RotateCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Publicando...' : 'Salvar & Publicar'}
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
                <Lock className="w-3.5 h-3.5" /> RECURSO DISPONÍVEL NO PLANO PREMIUM OU LP ADDON
              </div>
              <h3 className="text-xl font-extrabold font-outfit text-zinc-900 dark:text-white">
                Desbloqueie o Construtor de Landing Pages da {client.name}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 max-w-xl leading-relaxed">
                Crie Landing Pages personalizadas com SEO ativado, pré-visualização em tempo real e redirecionamento direto para seu WhatsApp Bot.
              </p>
            </div>

            <Link
              href="/checkout?plan=premium"
              className="btn-gold px-6 py-3.5 rounded-2xl text-xs font-extrabold font-outfit uppercase tracking-wider flex items-center gap-2 shrink-0 shadow-xl cursor-pointer hover:scale-[1.02] transition-all"
            >
              Fazer Upgrade <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {!lp ? (
        <div className="p-12 text-center space-y-4 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
          <Layout className="w-12 h-12 text-amber-500 mx-auto opacity-80" />
          <h3 className="text-xl font-bold font-outfit text-zinc-900 dark:text-white">Nenhuma Landing Page Ativa</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Clique no botão abaixo para gerar a estrutura padrão da Landing Page otimizada para captura de leads.
          </p>
          <button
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
            <div className="flex gap-2 pb-4 border-b border-zinc-200 dark:border-white/10">
              <button
                onClick={() => setActiveTab('general')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                  activeTab === 'general' ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30' : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                Geral
              </button>
              <button
                onClick={() => setActiveTab('benefits')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                  activeTab === 'benefits' ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30' : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                Diferenciais ({benefits.length})
              </button>
              <button
                onClick={() => setActiveTab('testimonials')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                  activeTab === 'testimonials' ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30' : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                Depoimentos ({testimonials.length})
              </button>
            </div>

            {/* General Tab */}
            {activeTab === 'general' && (
              <div className="space-y-4">
                <div>
                  <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Título Principal (Headline)</label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Subtítulo (Subheadline)</label>
                  <textarea
                    rows={3}
                    value={subheadline}
                    onChange={(e) => setSubheadline(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Destino do Botão Principal (CTA)</label>
                  <select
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
          </div>

          {/* Right Column: Live Viewport Preview Frame */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 font-bold uppercase">Simulação Viewport</span>
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-slate-900 border border-zinc-200 dark:border-white/10">
                <button
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer ${previewDevice === 'desktop' ? 'bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-400 dark:text-zinc-500'}`}
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPreviewDevice('tablet')}
                  className={`p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer ${previewDevice === 'tablet' ? 'bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-400 dark:text-zinc-500'}`}
                >
                  <Tablet className="w-4 h-4" />
                </button>
                <button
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
                <button className="btn-gold w-full py-3 rounded-xl text-xs font-bold font-outfit uppercase">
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
