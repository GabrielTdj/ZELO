'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabaseBrowser as supabase } from '@/lib/supabase-browser';
import { checkAuthSession, authenticatedFetch } from '@/lib/auth';
import { SAFE_CLIENT_SELECT } from '@/lib/client-safe-fields';
import Link from 'next/link';
import {
  Users,
  Search,
  RefreshCw,
  MessageSquare,
  PhoneCall,
  Sparkles,
  TrendingUp,
  AlertCircle,
  Clock,
  Filter,
  DollarSign,
  Tag,
  UserX,
} from 'lucide-react';

interface Client {
  id: string;
  name: string;
  slug: string;
  currency_symbol?: string;
  financial_params?: {
    ticket_medio?: number;
    [key: string]: unknown;
  };
}

export type LeadStatus = 'new' | 'qualifying' | 'qualified' | 'scheduled' | 'escalated';

export interface ChatSession {
  id: string;
  client_id: string;
  lead_phone: string;
  channel: 'whatsapp' | 'instagram';
  history: Array<{ role: 'user' | 'model'; text: string }>;
  state: {
    status?: LeadStatus | string;
    leadName?: string;
    lead_name?: string;
    estimatedValue?: number;
    estimated_value?: number;
    reason?: string;
    [key: string]: unknown;
  };
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  score_label?: 'frio' | 'morno' | 'quente' | null;
  lead_profile_summary?: Record<string, unknown> | null;
  opted_out?: boolean;
  last_interaction_by?: string;
  last_message_at: string;
  updated_at: string;
}

const KANBAN_COLUMNS: Array<{
  id: LeadStatus;
  title: string;
  icon: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
}> = [
  {
    id: 'new',
    title: 'Novos Leads',
    icon: '📥',
    borderColor: 'border-blue-500/30',
    badgeBg: 'bg-blue-500/10',
    badgeText: 'text-blue-400',
  },
  {
    id: 'qualifying',
    title: 'Em Qualificação',
    icon: '💬',
    borderColor: 'border-amber-500/30',
    badgeBg: 'bg-amber-500/10',
    badgeText: 'text-amber-400',
  },
  {
    id: 'qualified',
    title: 'Qualificados',
    icon: '⭐',
    borderColor: 'border-violet-500/30',
    badgeBg: 'bg-violet-500/10',
    badgeText: 'text-violet-400',
  },
  {
    id: 'scheduled',
    title: 'Agendados',
    icon: '📅',
    borderColor: 'border-emerald-500/30',
    badgeBg: 'bg-emerald-500/10',
    badgeText: 'text-emerald-400',
  },
  {
    id: 'escalated',
    title: 'Atendimento Humano',
    icon: '🚨',
    borderColor: 'border-rose-500/30',
    badgeBg: 'bg-rose-500/10',
    badgeText: 'text-rose-400',
  },
];

function formatPhone(phone: string): string {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 13 && cleaned.startsWith('55')) {
    return `+55 (${cleaned.slice(2, 4)}) ${cleaned.slice(4, 9)}-${cleaned.slice(9)}`;
  }
  if (cleaned.length === 11) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
  }
  return phone;
}

function formatRelativeTime(dateString: string): string {
  if (!dateString) return 'Recente';
  const diffMs = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diffMs / (1000 * 60));
  if (minutes < 1) return 'Agora';
  if (minutes < 60) return `${minutes}m atrás`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h atrás`;
  const days = Math.floor(hours / 24);
  return `${days}d atrás`;
}

function LeadsKanbanContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | 'whatsapp' | 'instagram'>('all');
  
  // Mobile active tab view
  const [mobileTab, setMobileTab] = useState<LeadStatus>('new');
  
  // Drag & drop state
  const [draggedSessionId, setDraggedSessionId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<LeadStatus | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [anonymizingPhone, setAnonymizingPhone] = useState<string | null>(null);
  const [anonymizeNotice, setAnonymizeNotice] = useState<string | null>(null);

  const loadLeadsData = useCallback(async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('client_id', id)
        .order('last_message_at', { ascending: false });

      if (error) throw error;
      setSessions((data || []) as ChatSession[]);
    } catch (err) {
      console.error('Erro ao carregar leads:', err);
    }
  }, []);

  const handleRefresh = async () => {
    if (!client) return;
    setRefreshing(true);
    await loadLeadsData(client.id);
    setRefreshing(false);
  };

  const loadClientsAndSelectActive = useCallback(async (profile: { client_id: string | null; role: string }) => {
    try {
      if (!profile.client_id || (clientId && clientId !== profile.client_id)) return;
      const { data: active, error: clientsErr } = await supabase.from('clients').select(SAFE_CLIENT_SELECT).eq('id', profile.client_id).single();
      if (clientsErr) throw clientsErr;
      if (!active) return;
      setClient(active as Client);
      await loadLeadsData(profile.client_id);
    } catch (err) {
      console.error('Erro ao inicializar clientes no CRM:', err);
    } finally {
      setLoading(false);
    }
  }, [clientId, loadLeadsData]);

  useEffect(() => {
    const initPage = async () => {
      setLoading(true);
      const auth = await checkAuthSession(router);
      if (!auth) return;

      if (auth.profile.client_id && !clientId) {
          router.replace(`/dashboard/leads?clientId=${auth.profile.client_id}`);
          return;
      }

      await loadClientsAndSelectActive(auth.profile);
    };

    initPage();
  }, [clientId, router, loadClientsAndSelectActive]);

  // Handle Drag & Drop move mutation
  const handleMoveLead = async (sessionId: string, newStatus: LeadStatus) => {
    const sessionToMove = sessions.find((s) => s.id === sessionId);
    if (!sessionToMove || !client) return;

    const oldStatus = (sessionToMove.state?.status || 'new') as LeadStatus;
    if (oldStatus === newStatus) return;

    // Optimistic UI Update
    const updatedState = {
      ...sessionToMove.state,
      status: newStatus,
    };

    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, state: updatedState } : s))
    );

    try {
      const { error } = await supabase
        .from('chat_sessions')
        .update({
          state: updatedState,
          updated_at: new Date().toISOString(),
        })
        .eq('id', sessionId)
        .eq('client_id', client.id);

      if (error) throw error;
      setErrorMessage(null);
    } catch (err) {
      console.error('Erro ao atualizar status do lead no banco:', err);
      // Revert Optimistic Update
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, state: sessionToMove.state } : s))
      );
      setErrorMessage('Não foi possível mover o lead. As alterações foram revertidas.');
      setTimeout(() => setErrorMessage(null), 4000);
    }
  };

  const handleAnonymizeLead = async (leadPhone: string) => {
    if (!client || leadPhone.startsWith('ANON_')) return;
    const confirmed = window.confirm(
      `Confirmar anonimização LGPD para ${leadPhone}? O histórico de conversa e nome do lead serão substituídos mantendo registros fiscais obrigatórios.`,
    );
    if (!confirmed) return;

    setAnonymizingPhone(leadPhone);
    setErrorMessage(null);
    setAnonymizeNotice(null);
    try {
      const res = await authenticatedFetch('/api/lead/anonymize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id,
          leadPhone,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMessage(json.error || 'Falha ao anonimizar lead conforme LGPD.');
        return;
      }
      setAnonymizeNotice(
        json.partial
          ? `Anonimização concluída parcialmente (${json.retention_note || 'verifique detalhes'}).`
          : `Lead anonimizado conforme LGPD.${json.retention_note ? ` ${json.retention_note}` : ''}`,
      );
      await loadLeadsData(client.id);
    } catch (err) {
      console.error('Erro ao anonimizar lead:', err);
      setErrorMessage('Erro de rede ao solicitar anonimização LGPD.');
    } finally {
      setAnonymizingPhone(null);
    }
  };

  // Filtered Sessions
  const filteredSessions = sessions.filter((s) => {
    const leadName = (s.state?.leadName || s.state?.lead_name || '').toLowerCase();
    const phone = (s.lead_phone || '').toLowerCase();
    const utm = (s.utm_source || '').toLowerCase();
    const q = searchQuery.toLowerCase();

    const matchesQuery = leadName.includes(q) || phone.includes(q) || utm.includes(q);
    const matchesChannel = channelFilter === 'all' || s.channel === channelFilter;

    return matchesQuery && matchesChannel;
  });

  // Calculate only values explicitly present in persisted session state.
  const currencySymbol = client?.currency_symbol || 'R$';
  const observedValue = (session: ChatSession): number | null => {
    const candidate = session.state?.estimatedValue ?? session.state?.estimated_value;
    return typeof candidate === 'number' && Number.isFinite(candidate) && candidate >= 0 ? candidate : null;
  };

  const totalLeads = filteredSessions.length;
  const sessionsWithValue = filteredSessions.filter((session) => observedValue(session) !== null).length;
  const totalPipelineValue = filteredSessions.reduce((acc, session) => acc + (observedValue(session) ?? 0), 0);

  const scheduledCount = filteredSessions.filter(
    (s) => (s.state?.status || 'new') === 'scheduled'
  ).length;

  const conversionRate =
    totalLeads > 0 ? ((scheduledCount / totalLeads) * 100).toFixed(1) : '0';

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center text-zinc-400 gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <span className="text-xs uppercase tracking-wider font-mono font-bold text-zinc-400">
          Carregando CRM Kanban...
        </span>
      </div>
    );
  }

  if (!client) return null;

  return (
    <div className="w-full min-w-0 overflow-x-hidden p-4 md:p-8 max-w-7xl mx-auto space-y-6 text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Toast Error Alert */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-700 dark:text-rose-200 text-xs font-mono flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Header & Quick Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 dark:border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-500" /> CRM por estágio & Drag-and-Drop
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-syne tracking-tight text-zinc-900 dark:text-white flex items-center gap-3">
            Funil de Vendas CRM Kanban
          </h1>
          <p className="text-xs md:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Gerencie os registros carregados e o transbordo para atendimento humano.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold font-syne flex items-center gap-2 self-start md:self-auto shadow-lg shadow-emerald-500/10"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Atualizar Pipeline
        </button>
      </div>

      {/* KPI Pipeline Telemetry Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase block tracking-wider font-bold">
              Total no Pipeline
            </span>
            <span className="text-2xl font-extrabold font-syne text-zinc-900 dark:text-white mt-1 block">
              {totalLeads} <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">leads</span>
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-500">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase block tracking-wider font-bold">
              Valores registrados, não conciliados
            </span>
            <span className="text-2xl font-extrabold font-syne text-emerald-700 dark:text-emerald-400 mt-1 block">
              {currencySymbol} {totalPipelineValue.toLocaleString('pt-BR')}
              <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400"> ({sessionsWithValue}/{totalLeads} sessões)</span>
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase block tracking-wider font-bold">
              Conversão em Agendamento
            </span>
            <span className="text-2xl font-extrabold font-syne text-violet-700 dark:text-violet-400 mt-1 block">
              {conversionRate}% <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">({scheduledCount} agendados)</span>
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-500">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-3 rounded-2xl bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-white/10 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nome, telefone ou UTM..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white placeholder:text-zinc-400 text-xs focus:outline-none focus:border-emerald-500 font-sans"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1 shrink-0 font-bold">
            <Filter className="w-3 h-3 text-emerald-500" /> Canal:
          </span>
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-white/10 w-full sm:w-auto">
            {(['all', 'whatsapp', 'instagram'] as const).map((chan) => (
              <button
                key={chan}
                onClick={() => setChannelFilter(chan)}
                className={`px-3.5 py-2 min-h-[36px] rounded-lg text-xs font-bold font-syne capitalize transition-all cursor-pointer ${
                  channelFilter === chan
                    ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {chan === 'all' ? 'Todos' : chan}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Tab Navigation (<1024px) */}
      <div className="lg:hidden flex items-center gap-1 overflow-x-auto pb-2 border-b border-zinc-200 dark:border-white/10">
        {KANBAN_COLUMNS.map((col) => {
          const colSessions = filteredSessions.filter(
            (s) => (s.state?.status || 'new') === col.id
          );
          const isActive = mobileTab === col.id;
          return (
            <button
              key={col.id}
              onClick={() => setMobileTab(col.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold font-syne whitespace-nowrap transition-all border ${
                isActive
                  ? `${col.badgeBg} ${col.badgeText} ${col.borderColor}`
                  : 'bg-white dark:bg-zinc-900/40 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-white/5'
              }`}
            >
              <span>{col.icon}</span>
              <span>{col.title}</span>
              <span className="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 text-[10px] font-mono border border-zinc-200 dark:border-white/10">
                {colSessions.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Kanban Board (Desktop 5-Column Grid + Mobile Single-Column View) */}
      {anonymizeNotice && (
        <div
          data-testid="anonymize-notice"
          className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-700 dark:text-emerald-300"
        >
          {anonymizeNotice}
        </div>
      )}
      <div className="w-full min-w-0 max-w-full overflow-x-auto pb-2">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 min-h-[550px] items-start min-w-0">
        {KANBAN_COLUMNS.map((col) => {
          const columnSessions = filteredSessions.filter(
            (s) => (s.state?.status || 'new') === col.id
          );

          const columnValue = columnSessions.reduce((acc, s) => {
            return acc + (observedValue(s) ?? 0);
          }, 0);
          const columnValuesObserved = columnSessions.filter((session) => observedValue(session) !== null).length;

          const isMobileVisible = mobileTab === col.id;
          const isOver = dragOverColumn === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverColumn(col.id);
              }}
              onDragLeave={() => setDragOverColumn(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverColumn(null);
                if (draggedSessionId) {
                  handleMoveLead(draggedSessionId, col.id);
                  setDraggedSessionId(null);
                }
              }}
              className={`min-w-0 p-3.5 rounded-2xl bg-zinc-50/60 dark:bg-zinc-950/80 border transition-all duration-200 flex flex-col h-full min-h-[500px] shadow-sm ${
                isOver
                  ? 'border-emerald-500 bg-emerald-500/5 shadow-lg shadow-emerald-500/10'
                  : col.borderColor
              } ${isMobileVisible ? 'flex' : 'hidden lg:flex'}`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-zinc-200 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-base">{col.icon}</span>
                  <h3 className="text-xs font-bold font-syne text-zinc-900 dark:text-white tracking-wide">
                    {col.title}
                  </h3>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${col.badgeBg} ${col.badgeText} border ${col.borderColor}`}
                >
                  {columnSessions.length}
                </span>
              </div>

              {/* Column Total Subheader */}
              <div className="flex items-center justify-between mb-3 text-[10px] font-mono text-zinc-500 px-1">
                <span>Valores informados ({columnValuesObserved}/{columnSessions.length}):</span>
                <span className="font-bold text-zinc-700 dark:text-zinc-300">
                  {currencySymbol} {columnValue.toLocaleString('pt-BR')}
                </span>
              </div>

              {/* Cards Container */}
              <div className="flex-1 space-y-3 overflow-y-auto max-h-[650px] pr-1">
                {columnSessions.length === 0 ? (
                  <div className="h-32 border-2 border-dashed border-zinc-200 dark:border-white/5 rounded-xl flex items-center justify-center text-center text-zinc-400 dark:text-zinc-600 text-[11px] font-mono p-4 bg-white/40 dark:bg-transparent">
                    Nenhum lead nesta etapa
                  </div>
                ) : (
                  columnSessions.map((session) => {
                    const leadName =
                      session.state?.leadName ||
                      session.state?.lead_name ||
                      formatPhone(session.lead_phone);

                    const initials = leadName
                      .split(' ')
                      .slice(0, 2)
                      .map((n: string) => n[0])
                      .join('')
                      .toUpperCase();

                    const val = observedValue(session);

                    const isBeingDragged = draggedSessionId === session.id;

                    return (
                      <div
                        key={session.id}
                        draggable
                        onDragStart={() => setDraggedSessionId(session.id)}
                        onDragEnd={() => {
                          setDraggedSessionId(null);
                          setDragOverColumn(null);
                        }}
                        className={`p-3.5 rounded-xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-white/10 hover:border-emerald-500/40 shadow-sm hover:shadow-md transition-all duration-200 cursor-grab active:cursor-grabbing group ${
                          isBeingDragged ? 'opacity-40 scale-95 border-emerald-500' : ''
                        }`}
                      >
                        {/* Top Card Row: Avatar, Name & Channel */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/40 flex items-center justify-center text-xs font-bold text-emerald-700 dark:text-emerald-300 font-syne shrink-0">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold font-syne text-zinc-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                {leadName}
                              </h4>
                              <p className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                                {formatPhone(session.lead_phone)}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider shrink-0 border ${
                              session.channel === 'whatsapp'
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                                : 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20'
                            }`}
                          >
                            {session.channel}
                          </span>
                        </div>

                        {/* Attribution Badges */}
                        {(session.utm_source || session.utm_campaign) && (
                          <div className="flex items-center gap-1.5 flex-wrap my-2">
                            {session.utm_source && (
                              <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-white/5 text-[9px] font-mono text-zinc-600 dark:text-zinc-400 flex items-center gap-1">
                                <Tag className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" /> {session.utm_source}
                              </span>
                            )}
                            {session.utm_campaign && (
                              <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-white/5 text-[9px] font-mono text-zinc-600 dark:text-zinc-400 truncate max-w-[120px]">
                                {session.utm_campaign}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Value & Relative Time */}
                        <div className="flex items-center justify-between text-[11px] font-mono pt-2 border-t border-zinc-100 dark:border-white/5 mb-3">
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            {val === null ? 'Valor não informado' : `${currencySymbol} ${val.toLocaleString('pt-BR')}`}
                          </span>
                          <span className="text-[10px] text-zinc-400 dark:text-zinc-500 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-zinc-400 dark:text-zinc-500" />
                            {formatRelativeTime(session.last_message_at)}
                          </span>
                        </div>

                        {/* Quick Action Buttons */}
                        <div className="flex items-center gap-2 pt-1">
                          <Link
                            href={`/dashboard/chat?clientId=${client.id}`}
                            className="flex-1 min-h-[44px] py-1.5 px-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-white/10 text-[10px] font-bold font-syne text-zinc-800 dark:text-zinc-200 flex items-center justify-center gap-1 transition-all"
                            title="Abrir no Inbox"
                          >
                            <MessageSquare className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Inbox
                          </Link>

                          <a
                            href={`https://wa.me/${session.lead_phone.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] min-w-[44px] p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 transition-all inline-flex items-center justify-center"
                            aria-label="Chamar lead no WhatsApp"
                            title="Chamar no WhatsApp"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                          </a>

                          {!session.lead_phone.startsWith('ANON_') && (
                            <button
                              type="button"
                              onClick={() => handleAnonymizeLead(session.lead_phone)}
                              disabled={anonymizingPhone === session.lead_phone}
                              className="min-h-[44px] min-w-[44px] p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-400 transition-all inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
                              aria-label="Anonimizar lead (LGPD)"
                              title="Anonimizar lead (LGPD)"
                              data-testid={`anonymize-lead-${session.id}`}
                            >
                              <UserX className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
}

export default function LeadsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center text-zinc-400 gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
          <span className="text-xs uppercase tracking-wider font-mono font-bold text-zinc-400">
            Carregando CRM Kanban...
          </span>
        </div>
      }
    >
      <LeadsKanbanContent />
    </Suspense>
  );
}
