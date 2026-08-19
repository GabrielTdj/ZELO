'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { checkAuthSession } from '@/lib/auth';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import ThemeToggle from '@/components/ThemeToggle';
import RevealOnScroll from '@/components/RevealOnScroll';
import AnimatedCounter from '@/components/AnimatedCounter';
import ZeloLogo from '@/components/ZeloLogo';
import { 
  Plus, 
  Users, 
  Database, 
  ExternalLink, 
  Crown, 
  ArrowLeft, 
  ShieldCheck, 
  Zap, 
  Layers, 
  Bot, 
  CheckCircle2, 
  FlaskConical,
  X
} from 'lucide-react';

interface Client {
  id: string;
  name: string;
  slug: string;
  active_tier: string;
  has_lp_addon: boolean;
  has_traffic_addon?: boolean;
  has_whatsapp_bot?: boolean;
  external_lp_url?: string;
  google_calendar_id: string;
  brand_description: string;
  created_at: string;
}

export default function AdminPage() {
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [calendarId, setCalendarId] = useState('');
  const [tier, setTier] = useState('basic');
  const [description, setDescription] = useState('');
  const [hasLpAddon, setHasLpAddon] = useState(false);
  const [externalLpUrl, setExternalLpUrl] = useState('');
  const [hasWhatsappBot, setHasWhatsappBot] = useState(true);

  const getClients = async () => {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as Client[];
  };

  const fetchClients = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getClients();
      setClients(data);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Erro ao carregar clientes do Supabase.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      const auth = await checkAuthSession(router);
      if (!auth) return;
      if (auth.profile.role !== 'admin') {
        router.replace('/dashboard');
        return;
      }
      await fetchClients();
    };
    init();
  }, [router]);

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !slug) {
      alert('Nome e slug são obrigatórios');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('clients')
        .insert({
          name,
          slug,
          google_calendar_id: calendarId || 'primary',
          active_tier: tier,
          brand_description: description,
          has_lp_addon: hasLpAddon,
          external_lp_url: externalLpUrl || null,
          has_whatsapp_bot: hasWhatsappBot,
          brand_identity: {
            colors: {
              primary: '#10b981',
              text: '#f8fafc',
              background: '#09090b'
            },
            font: 'Inter',
            toneOfVoice: 'Profissional e acolhedor.'
          }
        });

      if (error) throw error;

      setName('');
      setSlug('');
      setCalendarId('');
      setDescription('');
      setHasLpAddon(false);
      setExternalLpUrl('');
      setHasWhatsappBot(true);
      setShowAddForm(false);
      
      await fetchClients();
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Erro ao criar cliente');
    } finally {
      setSubmitting(false);
    }
  };

  const seedSandboxClient = async () => {
    try {
      setSubmitting(true);
      const mockSlug = 'sandbox-viva-' + Math.floor(Math.random() * 1000);
      const { data, error } = await supabase
        .from('clients')
        .insert({
          name: 'Clínica Viva Bem [Sandbox]',
          slug: mockSlug,
          google_calendar_id: 'primary',
          active_tier: 'intermediate',
          brand_description: 'Ambiente Sandbox: Clínica de estética e bem-estar para validação operacional e IA.',
          brand_identity: {
            colors: {
              primary: '#10b981',
              text: '#f8fafc',
              background: '#09090b'
            },
            font: 'Inter',
            toneOfVoice: 'Empático, acolhedor e sofisticado.'
          }
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        await supabase
          .from('landing_pages')
          .insert({
            client_id: data.id,
            headline: 'Rejuvenesça sua pele de forma natural',
            subheadline: 'Agende uma avaliação facial com nossas especialistas.',
            cta_destination: 'calendar',
            is_published: true,
            sections: {
              benefits: [
                { title: 'Tecnologia Avançada', description: 'Tratamentos de ponta para rejuvenescimento.' }
              ]
            }
          });
      }

      await fetchClients();
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Erro ao gerar ambiente sandbox');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col items-center justify-center text-[var(--fg-secondary)] gap-4 transition-colors">
        <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <span className="text-xs uppercase tracking-wider font-mono font-bold">Iniciando Zelo Admin Control Center...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative bg-[var(--bg-primary)] text-[var(--fg-primary)] font-sans transition-colors duration-300 pb-20">
      <ZeloThemeBackground />

      <header className="sticky top-4 left-1/2 z-50 w-[94%] max-w-7xl mx-auto mb-8">
        <div className="floating-dock-pill py-3 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 shrink-0">
            <Link href="/" className="flex items-center gap-2 text-xs font-bold font-display hover:text-emerald-500 transition-colors whitespace-nowrap">
              <ArrowLeft className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Voltar para o Início</span>
            </Link>
            <span className="text-zinc-600 dark:text-zinc-700">|</span>
            <Link href="/dashboard" className="flex items-center gap-2 text-xs font-bold font-display hover:text-emerald-500 transition-colors whitespace-nowrap">
              <Zap className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Cockpit Comercial</span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <ZeloLogo />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 space-y-8 relative z-10">
        <RevealOnScroll className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[var(--card-border)]">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1.5 whitespace-nowrap">
                <Crown className="w-3.5 h-3.5 text-emerald-500" />
                Root Multi-Tenant Control
              </span>
              <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1.5 whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                RLS Guard Active
              </span>
            </div>

            <h1 className="text-3xl md:text-4xl font-extrabold font-display tracking-tight text-[var(--fg-primary)]">
              Superadmin <span className="bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500 bg-clip-text text-transparent">Platform Center</span>
            </h1>
            <p className="text-xs text-[var(--fg-secondary)] max-w-2xl font-sans">
              Painel central de governança multi-empresa, atribuição de recursos, gestão de licenças e observabilidade do ecossistema Zelo.AI.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={seedSandboxClient}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-mono font-bold transition-all border border-white/10 flex items-center gap-2 whitespace-nowrap shadow-sm cursor-pointer disabled:opacity-50"
              title="Cria instantaneamente um ambiente isolado para testes e validação"
            >
              <FlaskConical className="w-4 h-4 text-emerald-400" />
              <span>+ Criar Empresa Sandbox</span>
            </button>

            <button
              onClick={() => setShowAddForm(true)}
              className="btn btn-primary px-6 py-2.5 rounded-xl text-xs font-bold font-display flex items-center gap-2 whitespace-nowrap shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Criar Nova Empresa</span>
            </button>
          </div>
        </RevealOnScroll>

        <RevealOnScroll className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bento-card space-y-2">
            <div className="flex items-center justify-between text-[var(--fg-secondary)]">
              <span className="text-xs font-mono font-bold uppercase tracking-wider">Empresas Totais</span>
              <Users className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-display text-[var(--fg-primary)]">
                <AnimatedCounter target={clients.length} />
              </span>
              <span className="text-[11px] font-mono text-emerald-500 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">
                Ativos
              </span>
            </div>
            <p className="text-[11px] text-[var(--fg-secondary)]">Clientes cadastrados na base</p>
          </div>

          <div className="bento-card space-y-2">
            <div className="flex items-center justify-between text-[var(--fg-secondary)]">
              <span className="text-xs font-mono font-bold uppercase tracking-wider">Infra & Database</span>
              <Database className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold font-display text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                Operacional
              </span>
            </div>
            <p className="text-[11px] text-[var(--fg-secondary)]">PostgreSQL & RLS Ativo</p>
          </div>

          <div className="bento-card space-y-2">
            <div className="flex items-center justify-between text-[var(--fg-secondary)]">
              <span className="text-xs font-mono font-bold uppercase tracking-wider">Motor de IA</span>
              <Bot className="w-4 h-4 text-purple-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold font-display text-[var(--fg-primary)]">
                Gemini 2.5
              </span>
              <span className="text-[11px] font-mono text-purple-400 font-bold bg-purple-500/10 px-2 py-0.5 rounded">
                Flash
              </span>
            </div>
            <p className="text-[11px] text-[var(--fg-secondary)]">Qualificação & copies ativas</p>
          </div>

          <div className="bento-card space-y-2">
            <div className="flex items-center justify-between text-[var(--fg-secondary)]">
              <span className="text-xs font-mono font-bold uppercase tracking-wider">Modo de Acesso</span>
              <ShieldCheck className="w-4 h-4 text-amber-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold font-display text-amber-400">
                Superadmin
              </span>
            </div>
            <p className="text-[11px] text-[var(--fg-secondary)]">Privilégios root autorizados</p>
          </div>
        </RevealOnScroll>

        {showAddForm && (
          <RevealOnScroll className="bento-card p-6 md:p-8 border-2 border-emerald-500/30 bg-zinc-900/95 backdrop-blur-xl relative z-20 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold font-display text-white">Cadastrar Nova Empresa Zelo.AI</h3>
                  <p className="text-xs text-zinc-400">Adicione uma nova empresa cliente com permissões e planos isolados</p>
                </div>
              </div>

              <button 
                onClick={() => setShowAddForm(false)}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddClient} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400 font-bold">Nome Comercial da Empresa</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Odonto Premier"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-'));
                    }}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-white/10 text-white text-xs focus:border-emerald-500 focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400 font-bold">Slug de Subdomínio (Identificador Único)</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: odonto-premier"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-white/10 text-white text-xs font-mono focus:border-emerald-500 focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400 font-bold">Plano de Assinatura (Tier)</label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-white/10 text-white text-xs focus:border-emerald-500 focus:outline-none transition-colors"
                  >
                    <option value="basic">Basic (R$ 199/mês - Chatbot & Agenda)</option>
                    <option value="intermediate">Intermediate (R$ 399/mês - Anúncios & Vendas)</option>
                    <option value="premium">Premium (R$ 899/mês - Brand Engine & LP Exclusiva)</option>
                    <option value="growth_media_ads">Growth Media & Ads (R$ 299/mês - Tráfego sem Bot)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400 font-bold">Google Calendar ID</label>
                  <input
                    type="text"
                    placeholder="primary ou e-mail da agenda"
                    value={calendarId}
                    onChange={(e) => setCalendarId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-white/10 text-white text-xs font-mono focus:border-emerald-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-400 font-bold">Descrição da Empresa / Nicho de Atuação</label>
                <textarea
                  rows={2}
                  placeholder="Ex: Clínica odontológica focada em implantes e estética dental em São Paulo."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-white/10 text-white text-xs focus:border-emerald-500 focus:outline-none transition-colors resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={hasLpAddon}
                    onChange={(e) => setHasLpAddon(e.target.checked)}
                    className="rounded border-white/10 bg-zinc-950 text-emerald-500 focus:ring-emerald-500"
                  />
                  <span>Ativar Addon de Landing Page (R$ 99/mês)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={hasWhatsappBot}
                    onChange={(e) => setHasWhatsappBot(e.target.checked)}
                    className="rounded border-white/10 bg-zinc-950 text-emerald-500 focus:ring-emerald-500"
                  />
                  <span>Ativar Motor de Bot WhatsApp</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-mono text-zinc-400 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary px-6 py-2.5 rounded-xl text-xs font-bold font-display flex items-center gap-2 whitespace-nowrap"
                >
                  {submitting ? 'Salvando...' : 'Salvar e Cadastrar Empresa'}
                </button>
              </div>
            </form>
          </RevealOnScroll>
        )}

        <RevealOnScroll className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold font-display text-[var(--fg-primary)] flex items-center gap-2">
              Empresas Registradas 
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                {clients.length}
              </span>
            </h2>
          </div>

          {clients.length === 0 ? (
            <div className="bento-card p-12 text-center flex flex-col items-center justify-center gap-4 my-8">
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                <Layers className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold font-display text-[var(--fg-primary)]">Nenhuma empresa cadastrada</h3>
              <p className="text-xs text-[var(--fg-secondary)] max-w-md font-sans">
                Cadastre sua primeira empresa real ou gere um ambiente Sandbox isolado para validação rápida de fluxos.
              </p>

              <div className="flex items-center gap-3 pt-2 flex-wrap justify-center">
                <button
                  onClick={seedSandboxClient}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-mono font-bold transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <FlaskConical className="w-4 h-4 text-emerald-400" />
                  + Criar Empresa Sandbox
                </button>

                <button
                  onClick={() => setShowAddForm(true)}
                  className="btn btn-primary px-6 py-2.5 rounded-xl text-xs font-bold font-display flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Criar Primeira Empresa
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {clients.map((c) => (
                <div 
                  key={c.id} 
                  className="bento-card space-y-4 hover:border-emerald-500/40 transition-all duration-300 group flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold font-display text-[var(--fg-primary)] group-hover:text-emerald-400 transition-colors">
                            {c.name}
                          </h3>
                          {c.name.includes('[Sandbox]') && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20 font-bold">
                              SANDBOX
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-mono text-[var(--fg-secondary)] flex items-center gap-1 mt-0.5">
                          <span>slug:</span>
                          <span className="text-emerald-500 font-bold">{c.slug}</span>
                        </p>
                      </div>

                      <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
                        {c.active_tier.toUpperCase()}
                      </span>
                    </div>

                    {c.brand_description && (
                      <p className="text-xs text-[var(--fg-secondary)] line-clamp-2 font-sans">
                        {c.brand_description}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {c.has_lp_addon && (
                        <span className="text-[10px] font-mono bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded border border-purple-500/20">
                          + LP Addon
                        </span>
                      )}
                      {c.has_whatsapp_bot !== false && (
                        <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                          Bot WhatsApp
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[var(--card-border)] flex items-center justify-between gap-2 mt-auto">
                    <Link
                      href={`/dashboard?clientId=${c.id}`}
                      className="text-xs font-bold font-display text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <span>Cockpit Dashboard</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>

                    <Link
                      href={`/dashboard/onboarding?clientId=${c.id}`}
                      className="text-xs font-mono text-[var(--fg-secondary)] hover:text-white transition-colors whitespace-nowrap"
                    >
                      Wizard Onboarding ⚙️
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </RevealOnScroll>
      </main>
    </div>
  );
}
