'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabaseBrowser as supabase } from '@/lib/supabase-browser';
import { renderAdCreativeClientSide } from '@/lib/client-renderer';
import {
  Megaphone, Sparkles, Copy, Check, ExternalLink, Download, Lock, ArrowRight,
  TrendingUp, Target, Search, Image as ImageIcon, Eye
} from 'lucide-react';
import PacingStatusCard, { PacingAdjustmentLog } from '@/components/ads/PacingStatusCard';
import FunnelEfficiencyChart from '@/components/ads/FunnelEfficiencyChart';

import { Client, getPlanPermissions } from '@/lib/plan-gates';
import { ChatSession, CalendarEvent } from '@/types/database.types';
import { authenticatedFetch, checkAuthSession } from '@/lib/auth';
import { SAFE_CLIENT_SELECT } from '@/lib/client-safe-fields';

interface AdVariation {
  id: string;
  angle: string;
  metaCopy: {
    hook: string;
    body: string;
    cta: string;
  };
  googleCopy: {
    headlines: string[];
    descriptions: string[];
  };
  visualCreative: {
    headline: string;
    subtitle: string;
    ctaText: string;
    themeColor: string;
    textColor: string;
    accentColor: string;
  };
}

interface AttributionStat {
  source: string;
  campaign: string;
  totalLeads: number;
  confirmedBookings: number;
  conversionRate: number;
}

function AdsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'generator' | 'utm' | 'roi'>('generator');
  const [platformTab, setPlatformTab] = useState<'google' | 'meta' | 'visual'>('google');

  const [campaignObjective, setCampaignObjective] = useState('Agendamentos de Consultas via WhatsApp');
  const [isGenerating, setIsGenerating] = useState(false);
  const [variations, setVariations] = useState<AdVariation[]>([]);
  const [selectedVariation, setSelectedVariation] = useState<AdVariation | null>(null);
  const [renderedBanners, setRenderedBanners] = useState<{ feed?: string; stories?: string }>({});
  const [isRendering, setIsRendering] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [utmDestination, setUtmDestination] = useState<'lp' | 'wame'>('lp');
  const [utmSource, setUtmSource] = useState('meta_ads');
  const [utmMedium, setUtmMedium] = useState('cpc');
  const [utmCampaign, setUtmCampaign] = useState('campanha_principal');
  const [customMsg, setCustomMsg] = useState('Olá! Vim do anúncio e gostaria de agendar uma consulta.');
  const [generatedUtmUrl, setGeneratedUtmUrl] = useState('');

  const [stats, setStats] = useState<AttributionStat[]>([]);
  const [totalAdsLeads, setTotalAdsLeads] = useState(0);
  const [totalAdsBookings, setTotalAdsBookings] = useState(0);
  const [overallConversion, setOverallConversion] = useState(0);
  const [pacingHistory, setPacingHistory] = useState<PacingAdjustmentLog[]>([]);
  const [analyzingFunnel, setAnalyzingFunnel] = useState(false);
  const [funnelAnalysisError, setFunnelAnalysisError] = useState<string | null>(null);
  const [funnelAnalysis, setFunnelAnalysis] = useState<{
    conversion_rates?: {
      captured_to_qualified: number;
      qualified_to_scheduled: number;
      overall_conversion: number;
      details?: { impressions: number | null; clicks: number | null; captured_leads: number; qualified_leads: number; scheduled_bookings: number };
    };
    funnel_bottlenecks?: Array<{ stage: string; rate: number; threshold: number; issue: string; recommended_action: string }>;
    external_metrics?: {
      meta_ads: { status: string; impressions: number | null; clicks: number | null; spend: number | null; currency: string | null; reason?: string };
      google_ads: { status: string; impressions: number | null; clicks: number | null; spend: number | null; currency: string | null; reason?: string };
    };
  } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const auth = await checkAuthSession(router);
      if (!auth) return;
      const ownedClientId = auth.profile.client_id;
      if (!ownedClientId || (clientId && clientId !== ownedClientId)) {
        setClient(null);
        return;
      }
      if (!clientId) {
        router.replace(`/dashboard/ads?clientId=${ownedClientId}`);
        return;
      }

      const { data: clientData } = await supabase
        .from('clients')
        .select(SAFE_CLIENT_SELECT)
        .eq('id', ownedClientId)
        .single();

      if (clientData) {
        setClient(clientData);
      }

      const { data: sessions } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('client_id', ownedClientId);

      const { data: events } = await supabase
        .from('calendar_events')
        .select('*')
        .eq('client_id', ownedClientId);

      const { data: pacingData } = await supabase
        .from('ad_budget_pacing_history')
        .select('*')
        .eq('client_id', ownedClientId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (pacingData) {
        setPacingHistory(pacingData as PacingAdjustmentLog[]);
      }

      const campaignMap: Record<string, { totalLeads: number; confirmedBookings: number; source: string; campaign: string }> = {};

      ((sessions || []) as ChatSession[]).forEach((sess: ChatSession) => {
        const src = sess.utm_source || 'Orgânico / Direto';
        const camp = sess.utm_campaign || 'N/A';
        const key = `${src}_${camp}`;

        if (!campaignMap[key]) {
          campaignMap[key] = { totalLeads: 0, confirmedBookings: 0, source: src, campaign: camp };
        }
        campaignMap[key].totalLeads += 1;

        const isBooked = ((events || []) as CalendarEvent[]).some((ev: CalendarEvent) => ev.lead_phone === sess.lead_phone && ev.status === 'scheduled');
        if (isBooked) {
          campaignMap[key].confirmedBookings += 1;
        }
      });

      const parsedStats: AttributionStat[] = Object.values(campaignMap).map(item => {
        const conversionRate = item.totalLeads > 0 ? (item.confirmedBookings / item.totalLeads) * 100 : 0;
        return {
          source: item.source,
          campaign: item.campaign,
          totalLeads: item.totalLeads,
          confirmedBookings: item.confirmedBookings,
          conversionRate: Math.round(conversionRate * 10) / 10,
        };
      });

      setStats(parsedStats);

      const adsStats = parsedStats.filter(s => s.source !== 'Orgânico / Direto');
      const adsLeads = adsStats.reduce((acc, curr) => acc + curr.totalLeads, 0);
      const adsBookings = adsStats.reduce((acc, curr) => acc + curr.confirmedBookings, 0);
      const rate = adsLeads > 0 ? (adsBookings / adsLeads) * 100 : 0;

      setTotalAdsLeads(adsLeads);
      setTotalAdsBookings(adsBookings);
      setOverallConversion(Math.round(rate * 10) / 10);

    } catch (err) {
      console.error('Error fetching ads dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [clientId, router]);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchData();
    });
  }, [fetchData]);

  useEffect(() => {
    if (!client) return;
    const generateUrl = async () => {
      await Promise.resolve();
      const permissions = getPlanPermissions(client);
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://zelo.ai';
      if (utmDestination === 'lp') {
        const rawTarget = permissions.defaultTrafficUrl || `/lp/${client.slug}`;
        const fullUrlString = rawTarget.startsWith('http://') || rawTarget.startsWith('https://')
          ? rawTarget
          : `${origin}${rawTarget.startsWith('/') ? '' : '/'}${rawTarget}`;

        let url: URL;
        try {
          url = new URL(fullUrlString);
        } catch {
          url = new URL(`${origin}/lp/${client.slug}`);
        }

        if (utmSource) url.searchParams.set('utm_source', utmSource);
        if (utmMedium) url.searchParams.set('utm_medium', utmMedium);
        if (utmCampaign) url.searchParams.set('utm_campaign', utmCampaign);
        setGeneratedUtmUrl(url.toString());
      } else {
        const formattedText = `${customMsg} [utm_source:${utmSource || 'meta_ads'}|utm_campaign:${utmCampaign || 'campanha'}]`;
        const rawPhone = String((client.brand_identity as { owner_phone?: unknown } | null)?.owner_phone || '').replace(/\D/g, '');
        setGeneratedUtmUrl(rawPhone.length >= 10 && rawPhone.length <= 15
          ? `https://wa.me/${rawPhone}?text=${encodeURIComponent(formattedText)}`
          : '');
      }
    };
    generateUrl();
  }, [client, utmDestination, utmSource, utmMedium, utmCampaign, customMsg]);

  const copyToClipboard = async (text: string, fieldId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldId);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleGenerateAds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    setIsGenerating(true);
    try {
      const response = await authenticatedFetch('/api/ads/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id,
          campaignObjective
        })
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Erro ao gerar anúncios.');

      setVariations(result.variations || []);
      if (result.variations && result.variations.length > 0) {
        handleSelectVariation(result.variations[0]);
      }
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Erro ao gerar anúncios.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectVariation = async (variation: AdVariation) => {
    setSelectedVariation(variation);
    if (!client) return;
    setIsRendering(true);
    try {
      const feedDataUrl = await renderAdCreativeClientSide(variation.visualCreative, client.name, '1:1');
      const storyDataUrl = await renderAdCreativeClientSide(variation.visualCreative, client.name, '9:16');
      setRenderedBanners({ feed: feedDataUrl, stories: storyDataUrl });
    } catch (err) {
      console.error('Error rendering ad banners client-side:', err);
    } finally {
      setIsRendering(false);
    }
  };

  const handleRunFunnelAnalysis = async () => {
    if (!client || analyzingFunnel) return;
    setAnalyzingFunnel(true);
    setFunnelAnalysisError(null);
    try {
      const res = await authenticatedFetch('/api/ads/funnel-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: client.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFunnelAnalysisError(data.error || 'Não foi possível analisar o funil.');
        return;
      }
      setFunnelAnalysis(data);
    } catch {
      setFunnelAnalysisError('Erro de comunicação ao executar análise de funil.');
    } finally {
      setAnalyzingFunnel(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-zinc-400 gap-3">
        <Sparkles className="animate-spin text-amber-500" size={24} />
        <span className="font-mono text-xs uppercase tracking-wider">Carregando Inteligência de Tráfego...</span>
      </div>
    );
  }

  if (!client) return null;

  const permissions = getPlanPermissions(client);

  return (
    <div className="w-full min-w-0 overflow-hidden p-6 md:p-10 space-y-8 max-w-7xl mx-auto text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit text-zinc-900 dark:text-zinc-100 flex flex-wrap items-center gap-2 break-words">
            Dashboard de Ads & Atribuição Observada
            {permissions.canGenerateAds ? (
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Rascunhos habilitados
              </span>
            ) : (
              <span className="text-xs font-mono font-extrabold px-2.5 py-0.5 rounded-full bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-500" /> [Upgrade Requerido]
              </span>
            )}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Rascunhos sujeitos a revisão humana e contagens locais por UTM</p>
        </div>

        {/* Tab Selector */}
        <div className="flex max-w-full flex-wrap items-center gap-2 p-1 rounded-xl bg-zinc-100 dark:bg-slate-900 border border-zinc-200 dark:border-white/10">
          <button
            onClick={() => setActiveTab('generator')}
            data-testid="tab-generator"
            className={`px-4 py-2 rounded-lg text-xs font-bold font-outfit transition-all cursor-pointer ${
              activeTab === 'generator' ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 shadow-sm' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Gerador de Ads
          </button>
          <button
            onClick={() => setActiveTab('utm')}
            data-testid="tab-utm"
            className={`px-4 py-2 rounded-lg text-xs font-bold font-outfit transition-all cursor-pointer ${
              activeTab === 'utm' ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 shadow-sm' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Links UTM
          </button>
          <button
            onClick={() => setActiveTab('roi')}
            data-testid="tab-roi"
            className={`px-4 py-2 rounded-lg text-xs font-bold font-outfit transition-all cursor-pointer ${
              activeTab === 'roi' ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 shadow-sm' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            Atribuição observada
          </button>
        </div>
      </div>

      {/* Teaser UX Lock Overlay Banner when ads feature is locked */}
      {!permissions.canGenerateAds && (
        <div className="p-8 rounded-3xl space-y-4 border border-amber-500/40 bg-amber-500/5 dark:bg-amber-500/10 relative overflow-hidden shadow-sm">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                <Lock className="w-3.5 h-3.5" /> ACESSO NÃO HABILITADO PARA ESTE TENANT
              </div>
              <h3 className="text-xl font-extrabold font-outfit text-zinc-900 dark:text-white">
                Estúdio de rascunhos de anúncios indisponível para {client.name}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 max-w-xl leading-relaxed">
                Gere rascunhos para revisão e organize links UTM. A aplicação não calcula ROI nem altera orçamento sem dados medidos e autorização.
              </p>
            </div>

            <Link
              href="/checkout"
              className="btn-gold px-6 py-3.5 rounded-2xl text-xs font-extrabold font-outfit uppercase tracking-wider flex items-center gap-2 shrink-0 shadow-xl cursor-pointer hover:scale-[1.02] transition-all"
            >
              Ver status comercial <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Pacing Status & Bayesian Indicators Card */}
      <PacingStatusCard
        totalLeads={totalAdsLeads}
        pacingHistory={pacingHistory}
      />

      {/* Embedded Conversion Funnel Graph */}
      <FunnelEfficiencyChart
        totalLeads={totalAdsLeads}
        totalBookings={totalAdsBookings}
        conversionRate={overallConversion}
      />

      {/* Tab: Generator */}
      {activeTab === 'generator' && (
        <div className="space-y-6">
          <form onSubmit={handleGenerateAds} className="p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
            <h3 className="text-base font-bold font-outfit text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-amber-500" /> Objetivo da Campanha
            </h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                value={campaignObjective}
                onChange={(e) => setCampaignObjective(e.target.value)}
                placeholder="Ex: Agendamentos de Consultas via WhatsApp"
                className="flex-1 px-4 py-3 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={isGenerating}
                className="btn-gold px-6 py-3 rounded-xl text-xs font-bold font-outfit uppercase tracking-wider flex items-center gap-2 shrink-0 cursor-pointer"
              >
                {isGenerating ? <Sparkles className="w-4 h-4 animate-spin text-black" /> : <Sparkles className="w-4 h-4 text-black" />}
                {isGenerating ? 'Gerando Copies...' : 'Gerar Variações IA'}
              </button>
            </div>
          </form>

          {variations.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-3">
                <h4 className="text-xs font-mono font-bold text-zinc-700 dark:text-zinc-400 uppercase">Ângulos de Anúncio ({variations.length})</h4>
                {variations.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => handleSelectVariation(v)}
                    className={`w-full p-4 rounded-xl border text-left transition-all ${
                      selectedVariation?.id === v.id
                        ? 'bg-amber-500/10 border-amber-500/50 text-zinc-900 dark:text-white shadow-sm'
                        : 'bg-zinc-50 dark:bg-slate-900/40 border-zinc-200 dark:border-white/5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <span className="text-xs font-bold font-outfit text-zinc-900 dark:text-white block mb-1">{v.angle}</span>
                    <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 line-clamp-2">{v.metaCopy.hook}</p>
                  </button>
                ))}
              </div>

              {selectedVariation && (
                <div className="lg:col-span-8 p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-6">
                  {/* Platform Sub-Tabs Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-white/10">
                    <div className="flex items-center gap-2 p-1 rounded-xl bg-zinc-100 dark:bg-slate-950 border border-zinc-200 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => setPlatformTab('google')}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold font-outfit transition-all flex items-center gap-2 cursor-pointer ${
                          platformTab === 'google'
                            ? 'bg-blue-500/15 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 border border-blue-500/30 shadow-sm'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                        }`}
                      >
                        <Search className="w-3.5 h-3.5 text-blue-500" /> Google Search Ads
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlatformTab('meta')}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold font-outfit transition-all flex items-center gap-2 cursor-pointer ${
                          platformTab === 'meta'
                            ? 'bg-purple-500/15 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 border border-purple-500/30 shadow-sm'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                        }`}
                      >
                        <Megaphone className="w-3.5 h-3.5 text-purple-500" /> Meta Ads (Instagram/FB)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlatformTab('visual')}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold font-outfit transition-all flex items-center gap-2 cursor-pointer ${
                          platformTab === 'visual'
                            ? 'bg-amber-500/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 shadow-sm'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                        }`}
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-amber-500" /> Banners Criativos
                      </button>
                    </div>

                    <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                      Ângulo: <strong className="text-zinc-900 dark:text-white">{selectedVariation.angle}</strong>
                    </span>
                  </div>

                  {/* Tab 1: Google Search Ads */}
                  {platformTab === 'google' && (
                    <div className="space-y-6">
                      {/* Google Search Live Preview Box */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-mono font-bold text-zinc-400 uppercase flex items-center gap-2">
                            <Eye className="w-3.5 h-3.5 text-blue-400" /> Pré-visualização do Anúncio (Google.com)
                          </h4>
                          <span className="text-[10px] font-mono text-zinc-500">Google Sponsored Search</span>
                        </div>

                        <div className="p-5 rounded-2xl bg-slate-950 border border-blue-500/30 shadow-xl space-y-2.5">
                          {/* Sponsored Tag & URL */}
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-zinc-200 text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700">
                              Patrocinado
                            </span>
                            <span className="text-zinc-400 text-xs truncate">
                              {client.external_lp_url || `https://zelo.ai/lp/${client.slug}`}
                            </span>
                          </div>

                          {/* Combined Blue Headlines */}
                          <div className="text-base md:text-lg font-medium text-blue-400 hover:underline cursor-pointer leading-tight">
                            {(selectedVariation.googleCopy?.headlines || []).join(' | ') || 'Título do Anúncio no Google'}
                          </div>

                          {/* Combined Description Snippet */}
                          <p className="text-xs md:text-sm text-zinc-300 leading-relaxed font-sans">
                            {(selectedVariation.googleCopy?.descriptions || []).join(' ') || 'Descrição detalhada do anúncio gerada por Inteligência Artificial.'}
                          </p>

                          {/* Sitelinks Extensions Simulation */}
                          <div className="pt-3 border-t border-white/5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <div className="p-2 rounded-lg bg-slate-900/80 border border-white/5 text-[11px]">
                              <span className="text-blue-400 font-semibold block">Agendamento Online</span>
                              <span className="text-zinc-500 text-[10px] line-clamp-1">Consulte a disponibilidade</span>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-900/80 border border-white/5 text-[11px]">
                              <span className="text-blue-400 font-semibold block hover:underline cursor-pointer">Atendimento WhatsApp</span>
                              <span className="text-zinc-500 text-[10px] line-clamp-1">Fale diretamente via Chat</span>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-900/80 border border-white/5 text-[11px] hidden sm:block">
                              <span className="text-blue-400 font-semibold block">Serviços</span>
                              <span className="text-zinc-500 text-[10px] line-clamp-1">Informações sujeitas à revisão</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Headlines Breakdown & Character Counter */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-mono font-bold text-amber-400 uppercase">
                            Títulos (Headlines) - Máx 30 caracteres cada
                          </h4>
                          <button
                            type="button"
                            onClick={() => copyToClipboard((selectedVariation.googleCopy?.headlines || []).join('\n'), 'google_headlines')}
                            className="text-[11px] font-mono text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            {copiedField === 'google_headlines' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedField === 'google_headlines' ? 'Copiados!' : 'Copiar Todos Títulos'}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5">
                          {(selectedVariation.googleCopy?.headlines || []).map((headline: string, idx: number) => {
                            const charCount = headline.length;
                            const isOver = charCount > 30;
                            return (
                              <div key={idx} className="p-3 rounded-xl bg-slate-900/80 border border-white/10 flex items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                  <span className="text-white font-medium truncate">{headline}</span>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                                    isOver
                                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  }`}>
                                    {charCount}/30 chars
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(headline, `h_${idx}`)}
                                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 transition-colors cursor-pointer"
                                    title="Copiar título"
                                  >
                                    {copiedField === `h_${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Descriptions Breakdown & Character Counter */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-mono font-bold text-amber-400 uppercase">
                            Descrições (Descriptions) - Máx 90 caracteres cada
                          </h4>
                          <button
                            type="button"
                            onClick={() => copyToClipboard((selectedVariation.googleCopy?.descriptions || []).join('\n'), 'google_descriptions')}
                            className="text-[11px] font-mono text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            {copiedField === 'google_descriptions' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedField === 'google_descriptions' ? 'Copiadas!' : 'Copiar Todas Descrições'}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5">
                          {(selectedVariation.googleCopy?.descriptions || []).map((desc: string, idx: number) => {
                            const charCount = desc.length;
                            const isOver = charCount > 90;
                            return (
                              <div key={idx} className="p-3 rounded-xl bg-slate-900/80 border border-white/10 flex items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                  <span className="text-white font-medium leading-normal">{desc}</span>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                                    isOver
                                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  }`}>
                                    {charCount}/90 chars
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(desc, `d_${idx}`)}
                                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 transition-colors cursor-pointer"
                                    title="Copiar descrição"
                                  >
                                    {copiedField === `d_${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Full Google Bundle Copy Action */}
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            const fullBundle = `=== TÍTULOS (HEADLINES) ===\n${(selectedVariation.googleCopy?.headlines || []).join('\n')}\n\n=== DESCRIÇÕES (DESCRIPTIONS) ===\n${(selectedVariation.googleCopy?.descriptions || []).join('\n')}`;
                            copyToClipboard(fullBundle, 'google_full');
                          }}
                          className="w-full py-3 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-300 text-xs font-bold font-outfit uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-blue-600/30 transition-all cursor-pointer shadow-lg"
                        >
                          {copiedField === 'google_full' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-blue-400" />}
                          {copiedField === 'google_full' ? 'Pacote Completo Google Ads Copiado!' : 'Copiar Anúncio Completo para Google Ads'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Meta Ads */}
                  {platformTab === 'meta' && (
                    <div className="space-y-6">
                      <h3 className="text-lg font-bold font-outfit text-white mb-2 flex items-center gap-2">
                        <Megaphone className="w-4 h-4 text-purple-400" /> Meta Ads Copy (Instagram & Facebook)
                      </h3>
                      <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5 space-y-3 text-xs text-zinc-300 font-sans">
                        <div>
                          <span className="text-[10px] font-mono text-amber-400 font-bold block mb-1">HOOK (GANCHO INICIAL)</span>
                          <p className="font-semibold text-white">{selectedVariation.metaCopy.hook}</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-mono text-amber-400 font-bold block mb-1">CORPO DO ANÚNCIO</span>
                          <p className="whitespace-pre-line">{selectedVariation.metaCopy.body}</p>
                        </div>
                        <div className="pt-2 flex items-center justify-between border-t border-white/10">
                          <span className="text-[10px] font-mono text-zinc-500">CTA: {selectedVariation.metaCopy.cta}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(`${selectedVariation.metaCopy.hook}\n\n${selectedVariation.metaCopy.body}`, 'meta')}
                            className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-zinc-300 flex items-center gap-1.5 hover:bg-white/10 cursor-pointer"
                          >
                            {copiedField === 'meta' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            {copiedField === 'meta' ? 'Copiado!' : 'Copiar Textos Meta'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tab 3: Visual Banners */}
                  {platformTab === 'visual' && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-mono font-bold text-amber-400 uppercase flex items-center gap-2">
                          <ImageIcon className="w-3.5 h-3.5 text-amber-400" /> Criativos Visuais Renderizados
                        </h4>
                        {isRendering && (
                          <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 animate-spin text-amber-400" /> Renderizando banners...
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {/* Feed Banner 1:1 */}
                        <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white font-outfit">Feed (1:1 Square)</span>
                            {renderedBanners.feed && (
                              <a
                                href={renderedBanners.feed}
                                download={`ad_feed_${selectedVariation.id}.png`}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono text-amber-300 hover:bg-amber-500/20 flex items-center gap-1"
                              >
                                <Download className="w-3 h-3" /> Baixar PNG
                              </a>
                            )}
                          </div>
                          <div className="aspect-square rounded-xl overflow-hidden bg-slate-950 border border-white/5 flex items-center justify-center">
                            {renderedBanners.feed ? (
                              <img src={renderedBanners.feed} alt="Feed Banner" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xs font-mono text-zinc-500">Nenhum banner gerado</span>
                            )}
                          </div>
                        </div>

                        {/* Stories / Reels Banner 9:16 */}
                        <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white font-outfit">Stories & Reels (9:16 Vertical)</span>
                            {renderedBanners.stories && (
                              <a
                                href={renderedBanners.stories}
                                download={`ad_stories_${selectedVariation.id}.png`}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono text-amber-300 hover:bg-amber-500/20 flex items-center gap-1"
                              >
                                <Download className="w-3 h-3" /> Baixar PNG
                              </a>
                            )}
                          </div>
                          <div className="aspect-[9/16] max-h-[380px] mx-auto rounded-xl overflow-hidden bg-slate-950 border border-white/5 flex items-center justify-center">
                            {renderedBanners.stories ? (
                              <img src={renderedBanners.stories} alt="Stories Banner" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xs font-mono text-zinc-500">Nenhum banner gerado</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab: UTM Generator */}
      {activeTab === 'utm' && (
        <div className="p-6 md:p-8 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-lg font-bold font-outfit text-zinc-900 dark:text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-amber-500" /> Gerador de Links Rastreados UTM
            </h3>
            {client.external_lp_url && (
              <a
                href={client.external_lp_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-mono font-bold hover:bg-amber-500/20 transition-all shrink-0"
              >
                <span>LP Externa: {client.external_lp_url}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {/* Destination Selector */}
          <div className="flex items-center gap-3 p-1 rounded-xl bg-zinc-100 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 w-fit">
            <button
              type="button"
              onClick={() => setUtmDestination('lp')}
              className={`px-4 py-2 rounded-lg text-xs font-bold font-outfit transition-all cursor-pointer ${
                utmDestination === 'lp' ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 shadow-sm' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              Landing Page
            </button>
            <button
              type="button"
              onClick={() => setUtmDestination('wame')}
              className={`px-4 py-2 rounded-lg text-xs font-bold font-outfit transition-all cursor-pointer ${
                utmDestination === 'wame' ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border border-emerald-500/30 shadow-sm' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              WhatsApp Direto (wa.me)
            </button>
          </div>

          {utmDestination === 'wame' && (
            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Mensagem Inicial WhatsApp</label>
              <input
                type="text"
                value={customMsg}
                onChange={(e) => setCustomMsg(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Origem (utm_source)</label>
              <input
                type="text"
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Mídia (utm_medium)</label>
              <input
                type="text"
                value={utmMedium}
                onChange={(e) => setUtmMedium(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Campanha (utm_campaign)</label>
              <input
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-white/10 flex items-center justify-between gap-4 font-mono text-xs text-amber-800 dark:text-amber-300 shadow-sm">
            <span className="truncate">{generatedUtmUrl || 'Configure um telefone do tenant antes de gerar o link.'}</span>
            <button
              onClick={() => copyToClipboard(generatedUtmUrl, 'utm')}
              disabled={!generatedUtmUrl}
              className="btn-gold px-4 py-2 rounded-xl text-xs font-bold font-outfit shrink-0 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {copiedField === 'utm' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedField === 'utm' ? 'Copiado!' : 'Copiar Link'}
            </button>
          </div>
        </div>
      )}

      {/* Tab: observed attribution */}
      {activeTab === 'roi' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold font-outfit text-zinc-900 dark:text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-amber-500" /> Diagnóstico de Funil &amp; Métricas Externas
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Consulta gargalos no banco e adaptadores Meta/Google Ads (sem inventar métricas quando tokens estão ausentes).
                </p>
              </div>
              <button
                type="button"
                data-testid="run-funnel-analysis-btn"
                onClick={handleRunFunnelAnalysis}
                disabled={analyzingFunnel || !permissions.canGenerateAds}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold font-outfit flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className={`w-4 h-4 ${analyzingFunnel ? 'animate-spin' : ''}`} />
                {analyzingFunnel ? 'Analisando funil...' : 'Analisar Funil & Gargalos'}
              </button>
            </div>

            {funnelAnalysisError && (
              <div role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                {funnelAnalysisError}
              </div>
            )}

            {funnelAnalysis && (
              <div data-testid="funnel-analysis-result" className="space-y-4 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                    <span className="text-zinc-500 font-mono block">Qualificação</span>
                    <strong className="text-lg font-mono">{funnelAnalysis.conversion_rates?.captured_to_qualified ?? 0}%</strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                    <span className="text-zinc-500 font-mono block">Agendamento</span>
                    <strong className="text-lg font-mono">{funnelAnalysis.conversion_rates?.qualified_to_scheduled ?? 0}%</strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                    <span className="text-zinc-500 font-mono block">Conversão Geral</span>
                    <strong className="text-lg font-mono">{funnelAnalysis.conversion_rates?.overall_conversion ?? 0}%</strong>
                  </div>
                </div>

                {funnelAnalysis.external_metrics && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {(['meta_ads', 'google_ads'] as const).map((net) => {
                      const m = funnelAnalysis.external_metrics![net];
                      return (
                        <div key={net} className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold uppercase">{net === 'meta_ads' ? 'Meta Ads' : 'Google Ads'}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800">{m.status}</span>
                          </div>
                          {m.status === 'available' ? (
                            <p className="font-mono">
                              Impressões: {m.impressions} • Cliques: {m.clicks} • Gasto: {m.currency || 'BRL'} {m.spend}
                            </p>
                          ) : (
                            <p className="text-zinc-500">{m.reason || 'Métricas externas indisponíveis.'}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {funnelAnalysis.funnel_bottlenecks && funnelAnalysis.funnel_bottlenecks.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-mono font-bold uppercase text-amber-600 dark:text-amber-400">Gargalos detectados</span>
                    {funnelAnalysis.funnel_bottlenecks.map((b, i) => (
                      <div key={i} className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                        <strong>{b.stage} ({b.rate}% &lt; {b.threshold}%):</strong> {b.issue} — {b.recommended_action}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-6">
          <h3 className="text-lg font-bold font-outfit text-zinc-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-500" /> Contagens observadas por origem de tráfego
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-white/10 font-mono text-zinc-500 dark:text-zinc-400 uppercase text-[10px]">
                  <th className="py-3 px-4">Origem</th>
                  <th className="py-3 px-4">Campanha</th>
                  <th className="py-3 px-4 text-center">Leads</th>
                  <th className="py-3 px-4 text-center">Agendamentos</th>
                  <th className="py-3 px-4 text-center">Taxa Conversão</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-white/5">
                {stats.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-zinc-500 dark:text-zinc-400 font-mono">
                      Nenhum dado de conversão registrado ainda.
                    </td>
                  </tr>
                ) : (
                  stats.map((s, idx) => (
                    <tr key={idx} className="hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-zinc-900 dark:text-white">{s.source}</td>
                      <td className="py-3.5 px-4 font-mono text-zinc-600 dark:text-zinc-400">{s.campaign}</td>
                      <td className="py-3.5 px-4 text-center font-mono text-zinc-700 dark:text-zinc-300">{s.totalLeads}</td>
                      <td className="py-3.5 px-4 text-center font-mono text-emerald-700 dark:text-emerald-400 font-bold">{s.confirmedBookings}</td>
                      <td className="py-3.5 px-4 text-center font-mono text-amber-700 dark:text-amber-400">{s.conversionRate}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}
    </div>
  );
}

export default function AdsPage() {
  return (
    <Suspense fallback={
      <div className="p-10 text-center text-zinc-400 font-mono text-xs">Carregando Tráfego...</div>
    }>
      <AdsPageContent />
    </Suspense>
  );
}
