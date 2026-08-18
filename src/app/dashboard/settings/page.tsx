'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { checkAuthSession } from '@/lib/auth';
import { 
  TrendingUp, RotateCw, Save, Sparkles, Building2, CreditCard
} from 'lucide-react';
import RoiComparisonBlock from '@/components/RoiComparisonBlock';

interface Client {
  id: string;
  name: string;
  slug: string;
  active_tier: string;
  google_calendar_id: string;
  brand_description: string;
  brand_identity: Record<string, unknown>;
  financial_params?: {
    ticket_medio?: number;
    conversao_agendamento?: number;
    custo_hora_humana?: number;
    custo_criacao_post?: number;
  };
  weekly_report_enabled?: boolean;
}

function SettingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [calendarId] = useState('');
  const [externalLpUrl, setExternalLpUrl] = useState('');
  const [hasWhatsappBot, setHasWhatsappBot] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);

  const [runningAutoGrill, setRunningAutoGrill] = useState(false);
  const [, setBrandIdentity] = useState<Record<string, unknown> | null>(null);

  const [ticketMedio, setTicketMedio] = useState<number>(200);
  const [conversaoAgendamento, setConversaoAgendamento] = useState<number>(20);
  const [custoHoraHumana, setCustoHoraHumana] = useState<number>(15);
  const [custoCriacaoPost, setCustoCriacaoPost] = useState<number>(50);
  const [weeklyReportEnabled, setWeeklyReportEnabled] = useState<boolean>(true);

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
      setClients(clientsList);

      if (clientsList.length > 0) {
        let active = clientsList[0];
        if (clientId) {
          const found = clientsList.find(c => c.id === clientId);
          if (found) active = found;
        }
        setClient(active);
        
        setName(active.name);
        setDescription(active.brand_description || '');
        setExternalLpUrl((active as any).external_lp_url || '');
        setHasWhatsappBot((active as any).has_whatsapp_bot ?? true);

        const params = active.financial_params || {};
        setTicketMedio(params.ticket_medio ?? 200);
        setConversaoAgendamento(params.conversao_agendamento ?? 20);
        setCustoHoraHumana(params.custo_hora_humana ?? 15);
        setCustoCriacaoPost(params.custo_criacao_post ?? 50);
        setWeeklyReportEnabled(active.weekly_report_enabled ?? true);
        setBrandIdentity((active.brand_identity as Record<string, unknown>) || null);
      }
    } catch (err) {
      console.error('Error loading settings client list:', err);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    const initSettings = async () => {
      setLoading(true);
      const auth = await checkAuthSession(router);
      if (!auth) return;

      if (auth.profile.role === 'user' && auth.profile.client_id) {
        if (clientId !== auth.profile.client_id) {
          router.replace(`/dashboard/settings?clientId=${auth.profile.client_id}`);
          return;
        }
      }

      await loadClientsAndSelectActive(auth.profile);
    };

    initSettings();
  }, [clientId, router, loadClientsAndSelectActive]);

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;

    setSaving(true);
    try {
      const updatedParams = {
        ticket_medio: Number(ticketMedio),
        conversao_agendamento: Number(conversaoAgendamento),
        custo_hora_humana: Number(custoHoraHumana),
        custo_criacao_post: Number(custoCriacaoPost)
      };

      const { error } = await supabase
        .from('clients')
        .update({
          name,
          brand_description: description,
          google_calendar_id: calendarId || null,
          financial_params: updatedParams,
          weekly_report_enabled: weeklyReportEnabled,
          external_lp_url: externalLpUrl || null,
          has_whatsapp_bot: hasWhatsappBot,
        } as any)
        .eq('id', client.id);

      if (error) throw error;
      alert('Configurações salvas com sucesso!');
      
      setClient({
        ...client,
        name,
        brand_description: description,
        google_calendar_id: calendarId,
        financial_params: updatedParams,
        weekly_report_enabled: weeklyReportEnabled,
        external_lp_url: externalLpUrl || null,
        has_whatsapp_bot: hasWhatsappBot,
      } as any);
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  };

  const handleRunAutoGrill = async () => {
    if (!client) return;
    setRunningAutoGrill(true);
    try {
      const res = await fetch('/api/brand/grill-me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: client.id, brandDescription: description })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao gerar inteligência de marca.');
      
      setBrandIdentity(data.brand_identity);
      alert('Auto-Grill-Me IA concluído com sucesso!');
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Erro ao rodar Auto-Grill-Me.');
    } finally {
      setRunningAutoGrill(false);
    }
  };

  const [purchasingTier, setPurchasingTier] = useState<string | null>(null);

  const handleCheckout = async (planTier: 'pro' | 'premium') => {
    if (!client) return;
    setPurchasingTier(planTier);
    try {
      const res = await fetch('/api/checkout/mercadopago', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planTier, clientId: client.id })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao gerar checkout.');

      if (data.init_point) {
        window.open(data.init_point, '_blank');
      } else {
        alert(`Checkout Mercado Pago (${data.currencySymbol} ${data.amount}) gerado com sucesso!`);
      }
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Erro ao processar assinatura.');
    } finally {
      setPurchasingTier(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400 gap-3">
        <RotateCw className="animate-spin text-emerald-400" size={24} />
        <span className="font-mono text-xs uppercase tracking-wider">Carregando Configurações...</span>
      </div>
    );
  }

  if (!client) return null;

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-5xl mx-auto text-zinc-900 dark:text-zinc-100 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold font-syne text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            Configurações & Parâmetros de Marca
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Security Shielded
            </span>
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Gerenciamento de integrações, relatórios e parâmetros financeiros de ROI</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={client ? `/dashboard/settings/integrations?clientId=${client.id}` : '/dashboard/settings/integrations'}
            className="px-4 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-bold font-syne flex items-center gap-2 transition-all shadow-sm"
          >
            <CreditCard className="w-4 h-4" />
            Integrar PIX (Mercado Pago / Asaas)
          </Link>

          <button
            onClick={handleUpdateSettings}
            disabled={saving}
            className="btn-primary px-6 py-3 rounded-xl text-xs font-bold font-syne flex items-center gap-2 shadow-xl"
          >
            {saving ? <RotateCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="p-6 border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/80 shadow-sm space-y-4">
          <h3 className="text-base font-bold font-syne text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-500" /> Perfil da Empresa
          </h3>
          <div className="space-y-4">
            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Nome da Empresa</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Descrição da Marca / Tom de Voz</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">URL da Landing Page Externa (Opcional)</label>
              <input
                type="url"
                placeholder="https://sua-empresa.com.br/lp"
                value={externalLpUrl}
                onChange={(e) => setExternalLpUrl(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-zinc-500 font-mono mt-1 block">Utilizado para clientes com site/LP própria fora do Zelo.</span>
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/5">
              <div>
                <span className="text-xs font-bold font-syne text-zinc-900 dark:text-white block">Bot de Atendimento Automatizado no WhatsApp</span>
                <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 block">Desative para clientes com atendimento 100% humano no WhatsApp.</span>
              </div>
              <input
                type="checkbox"
                checked={hasWhatsappBot}
                onChange={(e) => setHasWhatsappBot(e.target.checked)}
                className="w-5 h-5 rounded bg-white dark:bg-zinc-900 border-zinc-300 dark:border-white/10 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
              />
            </div>
            <button
              onClick={handleRunAutoGrill}
              disabled={runningAutoGrill}
              className="px-4 py-2.5 rounded-xl bg-violet-500/15 dark:bg-violet-500/20 border border-violet-500/30 text-violet-700 dark:text-violet-300 text-xs font-mono font-bold flex items-center gap-2 hover:bg-violet-500/25"
            >
              {runningAutoGrill ? <RotateCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {runningAutoGrill ? 'Sintetizando Marca...' : 'Rodar Auto-Grill-Me IA'}
            </button>
          </div>
        </div>

        <div className="p-6 border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/80 shadow-sm space-y-4">
          <h3 className="text-base font-bold font-syne text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" /> Parâmetros Financeiros & Cálculo de ROI
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Ticket Médio (R$)</label>
              <input
                type="number"
                value={ticketMedio}
                onChange={(e) => setTicketMedio(Number(e.target.value))}
                className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Conversão Agendamento (%)</label>
              <input
                type="number"
                value={conversaoAgendamento}
                onChange={(e) => setConversaoAgendamento(Number(e.target.value))}
                className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="p-6 border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/80 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-base font-bold font-syne text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-500" /> Plano de Assinatura & Cobrança (Mercado Pago / Pix)
            </h3>
            <span className="text-xs font-mono font-extrabold uppercase px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 w-fit">
              Plano Atual: {client.active_tier || 'basic'}
            </span>
          </div>

          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Assine ou faça upgrade do seu plano para liberar automações avançadas de atendimento, geração de carousels e integrações ilimitadas.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 flex flex-col justify-between space-y-4">
              <div>
                <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-bold uppercase tracking-wider block">Plano Pro</span>
                <h4 className="text-2xl font-extrabold text-zinc-900 dark:text-white mt-1">
                  {(client as any).currency_symbol || 'R$'} {(client as any).currency_code === 'USD' ? '59' : '299'}<span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">/mês</span>
                </h4>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                  Ideal para PMEs em expansão. Inclui IA WhatsApp ilimitada, respostas rápidas e relatórios semanais.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCheckout('pro')}
                disabled={purchasingTier !== null}
                className="w-full py-3 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/20 hover:bg-emerald-500/25 dark:hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold font-syne flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
              >
                {purchasingTier === 'pro' ? <RotateCw className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                {purchasingTier === 'pro' ? 'Gerando Checkout...' : 'Assinar Plano Pro (Pix / Cartão)'}
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 border border-violet-500/30 flex flex-col justify-between space-y-4">
              <div>
                <span className="text-xs font-mono text-violet-700 dark:text-violet-400 font-bold uppercase tracking-wider block">Plano Premium</span>
                <h4 className="text-2xl font-extrabold text-zinc-900 dark:text-white mt-1">
                  {(client as any).currency_symbol || 'R$'} {(client as any).currency_code === 'USD' ? '159' : '799'}<span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">/mês</span>
                </h4>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                  Para operações executivas de alta escala. Suporte prioritário, estúdio de postagens $0 e inteligência de marca.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCheckout('premium')}
                disabled={purchasingTier !== null}
                className="w-full py-3 rounded-xl bg-violet-500/15 dark:bg-violet-500/20 hover:bg-violet-500/25 dark:hover:bg-violet-500/30 border border-violet-500/40 text-violet-800 dark:text-violet-300 text-xs font-bold font-syne flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
              >
                {purchasingTier === 'premium' ? <RotateCw className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                {purchasingTier === 'premium' ? 'Gerando Checkout...' : 'Assinar Plano Premium'}
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-zinc-200 dark:border-white/10 mt-6">
            <RoiComparisonBlock showCta={false} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={
      <div className="p-10 text-center text-zinc-400 font-mono text-xs">Carregando Configurações...</div>
    }>
      <SettingsContent />
    </Suspense>
  );
}
