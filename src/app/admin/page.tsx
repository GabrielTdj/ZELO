'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import RevealOnScroll from '@/components/RevealOnScroll';
import AnimatedCounter from '@/components/AnimatedCounter';
import { Plus, Users, Settings, Database, Activity, Sparkles, AlertCircle, ExternalLink, Crown, ArrowLeft, Shield } from 'lucide-react';
import SpatialCanvasGrid from '@/components/SpatialCanvasGrid';

import { useRouter } from 'next/navigation';
import { checkAuthSession } from '@/lib/auth';

interface Client {
  id: string;
  name: string;
  slug: string;
  active_tier: string;
  has_lp_addon: boolean;
  google_calendar_id: string;
  brand_description: string;
  created_at: string;
}

export default function AdminPage() {
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [calendarId, setCalendarId] = useState('');
  const [tier, setTier] = useState('basic');
  const [description, setDescription] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#10b981');
  const [hasLpAddon, setHasLpAddon] = useState(false);
  const [externalLpUrl, setExternalLpUrl] = useState('');
  const [hasWhatsappBot, setHasWhatsappBot] = useState(true);

  const getClients = async () => {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      const auth = await checkAuthSession(router);
      if (!auth) return;

      if (auth.profile.role !== 'admin') {
        router.replace('/dashboard');
        return;
      }

      if (active) {
        setIsAdmin(true);
        setLoading(true);
        try {
          const data = await getClients();
          if (active) {
            setClients(data);
          }
        } catch (err) {
          if (active) {
            setError(err instanceof Error ? err.message : 'Erro ao carregar clientes.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [router]);

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !slug) {
      alert('Nome e slug são obrigatórios');
      return;
    }

    try {
      const { error } = await supabase
        .from('clients')
        .insert({
          name,
          slug: slug.toLowerCase().replace(/\s+/g, '-'),
          google_calendar_id: calendarId || null,
          active_tier: tier,
          has_lp_addon: hasLpAddon,
          external_lp_url: externalLpUrl || null,
          has_whatsapp_bot: tier === 'growth_media_ads' ? false : hasWhatsappBot,
          brand_description: description,
          brand_identity: {
            colors: {
              primary: primaryColor,
              text: '#f8fafc',
              background: '#09090b'
            },
            font: 'Syne',
            toneOfVoice: 'Profissional e executivo'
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
      
      fetchClients();
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Erro ao criar cliente');
    }
  };

  const seedMockClient = async () => {
    try {
      const mockSlug = 'clinica-viva-' + Math.floor(Math.random() * 1000);
      const { data, error } = await supabase
        .from('clients')
        .insert({
          name: 'Clínica Viva Bem',
          slug: mockSlug,
          google_calendar_id: 'primary',
          active_tier: 'intermediate',
          brand_description: 'Clínica de estética e bem-estar focada em tratamentos faciais e cuidados corporais.',
          brand_identity: {
            colors: {
              primary: '#10b981',
              text: '#f8fafc',
              background: '#09090b'
            },
            font: 'Syne',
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
            subheadline: 'Agende uma avaliação facial gratuita com nossas especialistas.',
            cta_destination: 'calendar',
            is_published: true,
            sections: {
              benefits: [
                { title: 'Tecnologia Avançada', description: 'Tratamentos de ponta para rejuvenescimento.' }
              ]
            }
          });
      }

      alert('Cliente Clinica Viva Bem criado com sucesso!');
      fetchClients();
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Erro ao semear banco');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      <SpatialCanvasGrid />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10 relative z-10">
        <div className="flex items-center gap-3">
          <Link href="/" className="px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center gap-1.5 text-xs font-mono">
            <ArrowLeft className="w-4 h-4 text-emerald-500" />
            <span>Voltar para o Início</span>
          </Link>
          <Link href="/dashboard" className="px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white text-xs font-mono">
            Cockpit
          </Link>
          <div>
            <h1 className="text-3xl font-extrabold font-syne text-white flex items-center gap-2">
              Superadmin Platform Control Center
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20">
                Multi-Tenant Root
              </span>
            </h1>
            <p className="text-xs text-zinc-400 mt-1">Gerenciamento global de inquilinos, planos e autorizações de acesso</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={seedMockClient}
            className="px-4 py-2.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white text-xs font-mono font-bold"
          >
            + Semear Cliente Demo
          </button>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="btn-primary px-6 py-2.5 rounded-xl text-xs font-bold font-syne flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Criar Novo Inquilino
          </button>
        </div>
      </div>

      {/* Add Client Modal */}
      {showAddForm && (
        <form onSubmit={handleAddClient} className="glass-card p-6 border border-white/10 rounded-2xl bg-zinc-950/90 relative z-10 space-y-4">
          <h3 className="text-base font-bold font-syne text-white">Cadastrar Novo Inquilino Zelo.AI</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder="Nome da Empresa"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
              }}
              className="px-4 py-3 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs"
            />
            <input
              type="text"
              required
              placeholder="Slug do Subdomínio"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="px-4 py-3 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs"
            />
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value)}
              className="px-4 py-3 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs"
            >
              <option value="basic">Growth Core (basic)</option>
              <option value="intermediate">Growth Machine (intermediate)</option>
              <option value="premium">Growth Premium (premium)</option>
              <option value="growth_media_ads">Zelo Growth: Mídia & Performance (growth_media_ads)</option>
            </select>
            <input
              type="url"
              placeholder="URL da LP Externa (ex: https://site.com.br/lp)"
              value={externalLpUrl}
              onChange={(e) => setExternalLpUrl(e.target.value)}
              className="px-4 py-3 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddForm(false)} className="px-4 py-2 text-xs text-zinc-400">
              Cancelar
            </button>
            <button type="submit" className="btn-primary px-6 py-2 rounded-xl text-xs font-bold font-syne">
              Salvar Inquilino
            </button>
          </div>
        </form>
      )}

      {/* Tenant Grid List */}
      <div className="space-y-4 relative z-10">
        <h2 className="text-lg font-bold font-syne text-white">Inquilinos Registrados ({clients.length})</h2>

        {clients.length === 0 ? (
          <div className="glass-card p-12 text-center text-zinc-500 text-xs font-mono">
            Nenhum inquilino cadastrado no banco de dados.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clients.map((c) => (
              <div key={c.id} className="glass-card p-6 border border-white/10 rounded-2xl bg-zinc-950/80 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold font-syne text-white">{c.name}</h3>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                    {c.active_tier.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs font-mono text-zinc-400">Slug: {c.slug}</p>
                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <Link
                    href={`/dashboard?clientId=${c.id}`}
                    className="text-xs font-bold font-syne text-emerald-400 flex items-center gap-1 hover:underline"
                  >
                    Acessar Dashboard →
                  </Link>
                  <Link
                    href={`/dashboard/onboarding?clientId=${c.id}`}
                    className="text-xs font-mono text-zinc-400 hover:text-white"
                  >
                    Wizard Onboarding
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
