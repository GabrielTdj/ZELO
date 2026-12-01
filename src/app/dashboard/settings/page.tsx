'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabaseBrowser as supabase } from '@/lib/supabase-browser';
import { authenticatedFetch, checkAuthSession } from '@/lib/auth';
import { SAFE_CLIENT_SELECT } from '@/lib/client-safe-fields';
import { 
  TrendingUp, RotateCw, Save, Sparkles, Building2, CreditCard, ShieldAlert
} from 'lucide-react';

interface Client {
  id: string;
  name: string;
  slug: string;
  active_tier: string;
  google_calendar_id: string;
  brand_description: string;
  brand_identity: Record<string, unknown>;
  external_lp_url?: string | null;
  has_whatsapp_bot?: boolean;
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
  const [calendarId, setCalendarId] = useState('');
  const [externalLpUrl, setExternalLpUrl] = useState('');
  const [hasWhatsappBot, setHasWhatsappBot] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);

  const [runningAutoGrill, setRunningAutoGrill] = useState(false);
  const [, setBrandIdentity] = useState<Record<string, unknown> | null>(null);

  const [ticketMedio, setTicketMedio] = useState<number>(0);
  const [conversaoAgendamento, setConversaoAgendamento] = useState<number>(0);
  const [custoHoraHumana, setCustoHoraHumana] = useState<number>(0);
  const [custoCriacaoPost, setCustoCriacaoPost] = useState<number>(0);
  const [weeklyReportEnabled, setWeeklyReportEnabled] = useState<boolean>(false);

  const [cancellingSubscription, setCancellingSubscription] = useState(false);
  const [cancelPolicy, setCancelPolicy] = useState<{
    mode?: string;
    withinWithdrawalWindow?: boolean;
    summary?: string;
    accessUntil?: string;
    dataRetentionUntil?: string;
    currentCancellation?: { status?: string; requestedAt?: string; accessUntil?: string } | null;
  } | null>(null);
  const [cancelResult, setCancelResult] = useState<{
    success?: boolean;
    mode?: string;
    message?: string;
    accessUntil?: string;
    dataRetentionUntil?: string;
    refundStatus?: string;
    error?: string;
  } | null>(null);

  const loadClientsAndSelectActive = useCallback(async (profile: { client_id: string | null; role: string }) => {
    try {
      if (!profile.client_id || (clientId && clientId !== profile.client_id)) return;
      const { data: active, error: clientsErr } = await supabase.from('clients').select(SAFE_CLIENT_SELECT).eq('id', profile.client_id).single();
      if (clientsErr) throw clientsErr;
      const clientsList = active ? [active as Client] : [];
      setClients(clientsList);

      if (active) {
        const ownedClient = active as Client;
        setClient(ownedClient);
        
        setName(ownedClient.name);
        setDescription(ownedClient.brand_description || '');
        setCalendarId(ownedClient.google_calendar_id || '');
        setExternalLpUrl(ownedClient.external_lp_url || '');
        setHasWhatsappBot(ownedClient.has_whatsapp_bot ?? false);

        const params = ownedClient.financial_params || {};
        setTicketMedio(params.ticket_medio ?? 0);
        setConversaoAgendamento(params.conversao_agendamento ?? 0);
        setCustoHoraHumana(params.custo_hora_humana ?? 0);
        setCustoCriacaoPost(params.custo_criacao_post ?? 0);
        setWeeklyReportEnabled(ownedClient.weekly_report_enabled ?? false);
        setBrandIdentity((ownedClient.brand_identity as Record<string, unknown>) || null);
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

      if (auth.profile.client_id && !clientId) {
          router.replace(`/dashboard/settings?clientId=${auth.profile.client_id}`);
          return;
      }

      await loadClientsAndSelectActive(auth.profile);
      if (auth.profile.client_id) {
        try {
          const cancelRes = await authenticatedFetch(`/api/subscription/cancel?clientId=${encodeURIComponent(auth.profile.client_id)}`);
          if (cancelRes.ok) {
            const cancelJson = await cancelRes.json();
            if (cancelJson.policy) {
              setCancelPolicy({
                ...cancelJson.policy,
                currentCancellation: cancelJson.currentCancellation ?? null,
              });
            }
          }
        } catch {
          // Policy preview unavailable; button still executes server-side validation
        }
      }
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
        })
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
      });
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
      const res = await authenticatedFetch('/api/brand/grill-me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: client.id, brandDescription: description })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao gerar inteligência de marca.');
      
      setBrandIdentity(data.brand_identity);
      alert('Candidato de identidade gerado e enviado para revisão humana. Ele ainda não está ativo.');
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Erro ao rodar Auto-Grill-Me.');
    } finally {
      setRunningAutoGrill(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!client || cancellingSubscription) return;
    setCancellingSubscription(true);
    setCancelResult(null);
    try {
      const res = await authenticatedFetch('/api/subscription/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: client.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCancelResult({ error: data.error || 'Não foi possível cancelar a assinatura.' });
        return;
      }
      setCancelResult({
        success: true,
        mode: data.mode,
        message: data.message,
        accessUntil: data.accessUntil,
        dataRetentionUntil: data.dataRetentionUntil,
        refundStatus: data.refundStatus,
      });
      if (data.activeTier) {
        setClient((prev) => (prev ? { ...prev, active_tier: data.activeTier } : prev));
      }
      setCancelPolicy((prev) => ({
        ...(prev || {}),
        currentCancellation: {
          status: data.mode === 'cdc_art49_withdrawal' ? 'cancelled_cdc_art49' : 'scheduled_cancel',
          requestedAt: new Date().toISOString(),
          accessUntil: data.accessUntil,
        },
      }));
    } catch {
      setCancelResult({ error: 'Erro de comunicação ao cancelar assinatura.' });
    } finally {
      setCancellingSubscription(false);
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
          <button
            type="button"
            onClick={handleUpdateSettings}
            disabled={saving}
            className="btn-primary min-h-[44px] px-6 py-3 rounded-xl text-xs font-bold font-syne flex items-center gap-2 shadow-xl"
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
              <label htmlFor="company-name" className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Nome da Empresa</label>
              <input
                id="company-name"
                name="name"
                type="text"
                autoComplete="organization"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="brand-description" className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Descrição da Marca / Tom de Voz</label>
              <textarea
                id="brand-description"
                name="brand_description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="external-lp-url" className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">URL da Landing Page Externa (Opcional)</label>
              <input
                id="external-lp-url"
                name="external_lp_url"
                type="url"
                autoComplete="url"
                placeholder="https://sua-empresa.com.br/lp"
                value={externalLpUrl}
                readOnly
                className="w-full px-4 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 placeholder:text-zinc-400 text-xs"
              />
              <span className="text-[10px] text-zinc-500 font-mono mt-1 block">Somente leitura; alteração exige validação server-side da URL.</span>
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/5">
              <div>
                <span className="text-xs font-bold font-syne text-zinc-900 dark:text-white block">Bot de Atendimento Automatizado no WhatsApp</span>
                <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 block">Desative para clientes com atendimento 100% humano no WhatsApp.</span>
              </div>
              <input
                id="whatsapp-bot-enabled"
                name="has_whatsapp_bot"
                type="checkbox"
                checked={hasWhatsappBot}
                readOnly
                disabled
                className="w-5 h-5 rounded bg-white dark:bg-zinc-900 border-zinc-300 dark:border-white/10 text-emerald-500 disabled:opacity-60"
              />
            </div>
            <button
              type="button"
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
            <TrendingUp className="w-4 h-4 text-emerald-500" /> Premissas financeiras informadas pelo operador
          </h3>
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            Estes valores são premissas manuais, não métricas observadas. Relatórios financeiros permanecem bloqueados até existirem fórmula, proveniência e catálogo aprovados.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ticket-medio" className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Ticket Médio (R$)</label>
              <input
                id="ticket-medio"
                name="ticket_medio"
                type="number"
                min="0"
                inputMode="decimal"
                value={ticketMedio}
                onChange={(e) => setTicketMedio(Number(e.target.value))}
                className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="conversao-agendamento" className="text-[11px] font-mono text-zinc-700 dark:text-zinc-400 uppercase block mb-1.5 font-bold">Conversão Agendamento (%)</label>
              <input
                id="conversao-agendamento"
                name="conversao_agendamento"
                type="number"
                min="0"
                max="100"
                step="0.1"
                inputMode="decimal"
                value={conversaoAgendamento}
                onChange={(e) => setConversaoAgendamento(Number(e.target.value))}
                className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <div data-testid="subscription-cancel-section" className="p-6 border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/80 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-base font-bold font-syne text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-500" /> Assinatura &amp; Gateway Mercado Pago
            </h3>
            <span className="text-xs font-mono font-extrabold uppercase px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 w-fit">
              Plano atual: {client.active_tier}
            </span>
          </div>

          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Assinatura em BRL processada exclusivamente pelo Mercado Pago, sem fidelidade e sem multa rescisória. Dentro de 7 dias da contratação (CDC Art. 49), o cancelamento solicita reembolso integral; após 7 dias, a renovação é encerrada mantendo o acesso até o fim do ciclo. Dados operacionais e registros fiscais são preservados por 30 dias.
          </p>

          {cancelPolicy?.summary && (
            <p className="text-xs font-mono text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3">
              {cancelPolicy.summary}
            </p>
          )}

          {cancelPolicy?.currentCancellation?.status && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 font-mono">
              Status de cancelamento registrado: <strong>{cancelPolicy.currentCancellation.status}</strong>
              {cancelPolicy.currentCancellation.accessUntil
                ? ` • Acesso até ${new Date(cancelPolicy.currentCancellation.accessUntil).toLocaleDateString('pt-BR')}`
                : ''}
            </div>
          )}

          {cancelResult && (
            <div
              data-testid="cancel-subscription-result"
              role={cancelResult.error ? 'alert' : 'status'}
              className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                cancelResult.error
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              <p className="font-bold">{cancelResult.error || cancelResult.message}</p>
              {!cancelResult.error && (
                <p className="font-mono text-[11px]">
                  Multa: R$ 0,00 • Retenção de dados/fiscais até{' '}
                  {cancelResult.dataRetentionUntil ? new Date(cancelResult.dataRetentionUntil).toLocaleDateString('pt-BR') : '30 dias'}
                  {cancelResult.refundStatus ? ` • Reembolso: ${cancelResult.refundStatus}` : ''}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={`/checkout?plan=${encodeURIComponent(client.active_tier === 'pending' ? 'intermediate' : client.active_tier)}`}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold font-syne inline-flex items-center gap-2 transition-colors"
            >
              <CreditCard className="w-4 h-4" /> Gerenciar / Alterar Plano
            </Link>

            <button
              type="button"
              data-testid="cancel-subscription-btn"
              onClick={handleCancelSubscription}
              disabled={cancellingSubscription}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-bold font-syne inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              {cancellingSubscription ? <RotateCw className="w-4 h-4 animate-spin" /> : <ShieldAlert className="w-4 h-4" />}
              {cancellingSubscription ? 'Cancelando...' : 'Cancelar assinatura (1 clique)'}
            </button>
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
