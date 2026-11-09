'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Calendar,
  Bot,
  Plus,
  MessageSquare,
  ChevronRight,
  AlertTriangle,
  BookOpen,
  PieChart,
} from 'lucide-react';
import { supabaseBrowser as supabase } from '@/lib/supabase-browser';
import { authenticatedFetch } from '@/lib/auth';
import ThemeToggle from '@/components/ThemeToggle';
import { getDictionary, SupportedLocale } from '@/lib/i18n';
import type { ChatSession, Client } from '@/types/database.types';
import { SAFE_CLIENT_SELECT } from '@/lib/client-safe-fields';

interface DashboardStats {
  learnedFaqsCount: number;
  totalObjectionsExtracted: number;
  topLostReasons: Array<{ category: string; label: string; count: number; percentage: number }>;
}

function sessionState(session: ChatSession): Record<string, unknown> {
  return session.state && typeof session.state === 'object' && !Array.isArray(session.state)
    ? session.state as Record<string, unknown>
    : {};
}

function isMissingTableError(error: unknown, tableName: string): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: unknown; message?: unknown };
  return candidate.code === 'PGRST205'
    && typeof candidate.message === 'string'
    && candidate.message.includes(`public.${tableName}`);
}

function safeErrorCode(error: unknown): string {
  if (!error || typeof error !== 'object') return 'unknown';
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : 'unknown';
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const clientIdParam = searchParams.get('clientId');

  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState<Client | null>(null);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  // Modal para agendamento manual rápido
  const [showManualSchedForm, setShowManualSchedForm] = useState(false);
  const [schedName, setSchedName] = useState('');
  const [schedPhone, setSchedPhone] = useState('');
  const [schedStartTime, setSchedStartTime] = useState('');
  const [schedLoading, setSchedLoading] = useState(false);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [locale, setLocale] = useState<SupportedLocale>('pt-BR');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('zelo_locale') as SupportedLocale | null;
      if (stored) {
        Promise.resolve().then(() => setLocale(stored));
      }

      const handleStorage = () => {
        const updated = localStorage.getItem('zelo_locale') as SupportedLocale | null;
        if (updated) {
          Promise.resolve().then(() => setLocale(updated));
        }
      };
      window.addEventListener('storage', handleStorage);
      return () => window.removeEventListener('storage', handleStorage);
    }
  }, []);

  const dict = getDictionary(locale);

  const loadDashboardData = async (cid: string) => {
    try {
      setDataError(null);
      let observedDataWarning: string | null = null;
      const { data: sessions, error: sessionsError } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('client_id', cid)
        .order('updated_at', { ascending: false })
        .limit(10);

      if (sessionsError) {
        if (isMissingTableError(sessionsError, 'chat_sessions')) {
          observedDataWarning = 'Atendimentos não estão disponíveis no schema mínimo deste sandbox.';
        } else {
          throw sessionsError;
        }
      }
      setChatSessions((sessions || []) as ChatSession[]);

      const res = await authenticatedFetch(`/api/dashboard/stats?clientId=${cid}`);
      if (!res.ok) throw new Error(`Métricas auxiliares indisponíveis (${res.status}).`);
      const statsData = await res.json() as DashboardStats;
      setStats(statsData);
      if (observedDataWarning) setDataError(observedDataWarning);
    } catch (err) {
      console.error('Erro ao carregar dados do dashboard:', { code: safeErrorCode(err) });
      setStats(null);
      setDataError('Dados observados indisponíveis neste sandbox.');
    }
  };

  useEffect(() => {
    const initDashboard = async () => {
      setLoading(true);
      try {
        setDataError(null);
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session?.user?.id) throw new Error('Sessão autenticada não encontrada.');

        const { data: profile, error: profileError } = await supabase
          .from('user_profiles')
          .select('client_id')
          .eq('id', session.user.id)
          .single();
        const ownedClientId = profile?.client_id as string | null | undefined;
        if (profileError || !ownedClientId) throw new Error('Tenant da sessão não encontrado.');
        if (clientIdParam && clientIdParam !== ownedClientId) throw new Error('Cliente não encontrado.');

        const { data: fetchedClient, error: clientError } = await supabase
          .from('clients')
          .select(SAFE_CLIENT_SELECT)
          .eq('id', ownedClientId)
          .single();
        if (clientError || !fetchedClient) throw new Error('Cliente não encontrado.');

        setClient(fetchedClient as Client);
        await loadDashboardData(ownedClientId);
      } catch (err) {
        console.error('Erro ao inicializar dashboard:', err);
        setClient(null);
        setDataError(err instanceof Error ? err.message : 'Dashboard indisponível.');
      } finally {
        setLoading(false);
      }
    };

    initDashboard();
  }, [clientIdParam]);

  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !schedName || !schedPhone || !schedStartTime) return;

    setSchedLoading(true);
    let success = false;
    let errorMsg = '';
    let successMsg = 'Agendamento registrado com sucesso!';

    try {
      const res = await fetch('/api/calendar/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: client.id,
          lead_name: schedName,
          lead_phone: schedPhone,
          start_time: schedStartTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao agendar reunião.');
      if (data.status === 'simulated') {
        successMsg = 'Solicitação simulada localmente; nenhum evento externo foi criado.';
      } else if (data.status !== 'scheduled') {
        successMsg = 'Solicitação aceita para revisão; confirme o estado antes de considerar o evento agendado.';
      }
      success = true;
    } catch (err) {
      console.error(err);
      errorMsg = err instanceof Error ? err.message : 'Erro ao agendar.';
    } finally {
      setSchedLoading(false);
    }

    if (success) {
      alert(successMsg);
      setSchedName('');
      setSchedPhone('');
      setSchedStartTime('');
      setShowManualSchedForm(false);
      await loadDashboardData(client.id);
    } else {
      alert(errorMsg);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-zinc-950 flex items-center justify-center text-zinc-500 font-mono text-xs gap-3">
        <Bot className="w-5 h-5 text-emerald-500 animate-spin" />
        Carregando Cockpit de Operações Zelo...
      </div>
    );
  }

  if (!client) {
    return (
      <div className="p-8 text-center text-zinc-500 font-mono text-xs">
        {dataError || 'Nenhuma empresa selecionada.'}
      </div>
    );
  }

  const observedStatuses = chatSessions.map((session) => String(sessionState(session).status || 'qualifying'));
  const qualifiedCount = observedStatuses.filter((status) => ['qualified', 'scheduling', 'confirming', 'scheduled', 'completed'].includes(status)).length;
  const scheduledCount = observedStatuses.filter((status) => ['scheduled', 'completed'].includes(status)).length;
  const qualificationRate = chatSessions.length > 0 ? Math.round((qualifiedCount / chatSessions.length) * 100) : null;
  const recentAttendances = chatSessions.map((session) => {
    const state = sessionState(session);
    const status = String(state.status || 'qualifying');
    const statusLabels: Record<string, string> = {
      new: 'Novo',
      qualifying: dict.chat.statusQualifying || 'Qualificando',
      qualified: 'Qualificado',
      scheduling: dict.chat.statusScheduling || 'Agendando',
      confirming: dict.chat.statusConfirming || 'Confirmando',
      scheduled: 'Agendado',
      completed: dict.chat.statusCompleted || 'Concluído',
      escalated: dict.chat.statusEscalated || 'Escalado',
      opted_out: 'Opt-out',
      simulated: 'Simulado',
      manual_review: 'Revisão manual',
    };
    const timestamp = session.updated_at || session.last_message_at;
    return {
      id: session.id,
      leadName: typeof state.leadName === 'string' ? state.leadName : 'Lead sem nome',
      leadPhone: session.lead_phone,
      channel: session.channel === 'instagram' ? 'Instagram' : 'WhatsApp',
      status,
      stage: statusLabels[status] || status,
      dateTime: timestamp ? new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(timestamp)) : 'Sem data',
    };
  });

  return (
    <div className="w-full min-w-0 overflow-x-hidden p-6 md:p-8 space-y-6 max-w-7xl mx-auto text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-950 min-h-screen transition-colors duration-300 font-sans">
      {/* 2. HEADER SUPERIOR DO PAINEL */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
            {dict.dashboard.overview}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-sans mt-0.5">
            Dados observados nas sessões deste tenant; integrações externas são indicadas separadamente.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <ThemeToggle />

          <button
            onClick={() => setShowManualSchedForm(!showManualSchedForm)}
            className="px-4 py-2 text-xs font-bold font-display bg-emerald-500 text-white hover:bg-emerald-600 rounded-md transition-all shadow-sm flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 text-white" /> {dict.dashboard.newAppointment}
          </button>
        </div>
      </div>

      {dataError && (
        <div className="p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
          Parte dos dados está indisponível: {dataError}
        </div>
      )}

      {/* Cold-Start Onboarding Guardrail Banner */}
      {(!client.brand_description || client.brand_description.trim() === '') && (
        <div className="p-4 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <h4 className="text-xs font-bold font-display text-zinc-900 dark:text-zinc-100">Onboarding da Marca Pendente</h4>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 font-sans">
                Cadastre identidade, tom de voz e FAQs revisadas antes de habilitar respostas assistidas.
              </p>
            </div>
          </div>
          <Link
            href={`/dashboard/onboarding?clientId=${client.id}`}
            className="px-4 py-2 rounded-md bg-emerald-500 text-white text-xs font-bold font-display hover:bg-emerald-600 transition-all shadow-sm whitespace-nowrap text-center"
          >
            Configurar assistente
          </Link>
        </div>
      )}

      {/* Observed metrics only: never fill unavailable values with demo numbers. */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-md space-y-2 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-bold">
              Receita conciliada
            </span>
            <div className="p-1.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100">—</p>
          <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">Sem fonte financeira conciliada.</p>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-md space-y-2 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-bold">
              {dict.dashboard.qualifiedLeads}
            </span>
          </div>
          <p className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100">{qualifiedCount}</p>
          <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
            {qualificationRate === null ? 'Nenhuma sessão observada.' : `${qualificationRate}% de ${chatSessions.length} sessões carregadas.`}
          </p>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-md space-y-2 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-bold">
              {dict.dashboard.completedAppointments}
            </span>
            <div className="p-1.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-emerald-500">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100">{scheduledCount}</p>
          <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">Sessões com status agendado ou concluído.</p>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-md space-y-2 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-bold">
              {dict.dashboard.botStatus}
            </span>
            <div className="p-1.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <Bot className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-400 shrink-0" />
            <p className="text-base font-bold font-display text-zinc-900 dark:text-zinc-100">Não verificado</p>
          </div>
          <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">Este painel não executa health-check do provedor.</p>
        </div>
      </div>

      {/* Manual Appointment Form Modal */}
      {showManualSchedForm && (
        <div className="p-5 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold font-display text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-500" /> {dict.dashboard.newAppointment}
          </h3>
          <form onSubmit={handleAddAppointment} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label htmlFor="manual-schedule-name" className="sr-only">Nome do lead</label>
            <input
              id="manual-schedule-name"
              name="lead_name"
              type="text"
              required
              placeholder="Nome do Lead"
              value={schedName}
              onChange={(e) => setSchedName(e.target.value)}
              className="px-3 py-2 rounded-md bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs font-sans focus:outline-none focus:border-emerald-500"
            />
            <label htmlFor="manual-schedule-phone" className="sr-only">WhatsApp do lead</label>
            <input
              id="manual-schedule-phone"
              name="lead_phone"
              type="tel"
              required
              placeholder="WhatsApp do Lead"
              value={schedPhone}
              onChange={(e) => setSchedPhone(e.target.value)}
              className="px-3 py-2 rounded-md bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs font-mono focus:outline-none focus:border-emerald-500"
            />
            <label htmlFor="manual-schedule-start" className="sr-only">Data e hora do agendamento</label>
            <input
              id="manual-schedule-start"
              name="start_time"
              type="datetime-local"
              required
              value={schedStartTime}
              onChange={(e) => setSchedStartTime(e.target.value)}
              className="px-3 py-2 rounded-md bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs font-mono focus:outline-none focus:border-emerald-500"
            />
            <div className="sm:col-span-3 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowManualSchedForm(false)}
                className="min-h-[44px] px-3 py-2 rounded-md text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={schedLoading}
                className="min-h-[44px] px-4 py-2 rounded-md text-xs font-bold font-display bg-emerald-500 text-white hover:bg-emerald-600 transition-colors cursor-pointer"
              >
                {schedLoading ? 'Salvando...' : 'Confirmar Agendamento'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tenant-scoped knowledge and objection observations. */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-md space-y-3 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-xs font-bold font-display text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-500" /> {dict.dashboard.knowledgeLockin}
              </span>
              <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-300 font-bold bg-zinc-200 dark:bg-zinc-800 px-2 py-0.5 rounded">
                Base revisável
              </span>
            </div>
            <div className="pt-4 space-y-1">
              <p className="text-3xl font-bold font-mono text-zinc-900 dark:text-zinc-100">
                {stats?.learnedFaqsCount ?? '—'} <span className="text-sm font-sans font-normal text-zinc-500">itens de FAQ</span>
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 font-sans">
                Itens atualmente presentes na base deste tenant; propostas de IA exigem revisão.
              </p>
            </div>
          </div>
          <Link
            href={`/dashboard/faq?clientId=${client.id}`}
            className="pt-2 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-bold"
          >
            {dict.dashboard.manageFaqs}
          </Link>
        </div>

        <div className="lg:col-span-2 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-md space-y-3 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
            <h3 className="text-xs font-bold font-display text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-500" /> {dict.dashboard.objectionMining}
            </h3>
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
              {dict.dashboard.totalAnalyzed}: <strong className="text-zinc-900 dark:text-zinc-100">{stats?.totalObjectionsExtracted ?? '—'}</strong>
            </span>
          </div>

          <div className="space-y-2.5 pt-1">
            {stats && stats.totalObjectionsExtracted > 0 ? stats.topLostReasons.filter((item) => item.count > 0).map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-sans">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">{item.label}</span>
                  <span className="font-mono text-zinc-500 dark:text-zinc-400">{item.count} leads ({item.percentage}%)</span>
                </div>
                <div className="w-full bg-zinc-200 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            )) : (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 py-4">
                Nenhuma objeção observada ou métrica auxiliar indisponível.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 4. TABELA DE ATENDIMENTOS RECENTES */}
      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md space-y-4 p-5 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h3 className="text-base font-bold font-display text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-500" /> {dict.dashboard.recentAttendances}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-sans">
              Últimas sessões registradas para este tenant; o status descreve o dado persistido.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 px-2.5 py-1 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-bold">
              Sessões carregadas: <strong className="text-zinc-900 dark:text-zinc-100">{chatSessions.length}</strong>
            </span>
          </div>
        </div>

        {/* Tabela de Atendimentos */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider bg-white dark:bg-zinc-950">
                <th className="py-3 px-4 font-bold">{dict.dashboard.lead}</th>
                <th className="py-3 px-4 font-bold">{dict.dashboard.channel}</th>
                <th className="py-3 px-4 font-bold">{dict.dashboard.qualificationStage}</th>
                <th className="py-3 px-4 font-bold">{dict.dashboard.dateTime}</th>
                <th className="py-3 px-4 font-bold text-right">{dict.dashboard.action}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
              {recentAttendances.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-zinc-500 dark:text-zinc-400">
                    Nenhuma sessão observada.
                  </td>
                </tr>
              )}
              {recentAttendances.map((row) => {
                const isAgendado = ['scheduled', 'completed'].includes(row.status);
                const isQualificando = ['new', 'qualifying', 'qualified', 'scheduling', 'confirming'].includes(row.status);
                return (
                  <tr key={row.id} className="hover:bg-white/80 dark:hover:bg-zinc-950/50 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-bold font-display text-zinc-900 dark:text-zinc-100 block">{row.leadName}</span>
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">{row.leadPhone}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-zinc-700 dark:text-zinc-300">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${row.channel.includes('WhatsApp') ? 'bg-emerald-500' : 'bg-pink-500'}`} />
                        {row.channel}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold border ${
                        isAgendado
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          : isQualificando
                          ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                      }`}>
                        {row.stage}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-zinc-500 dark:text-zinc-400">{row.dateTime}</td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/dashboard/chat?clientId=${client.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors text-xs font-mono whitespace-nowrap shrink-0"
                      >
                        <span>{dict.dashboard.viewChat}</span>
                        <ChevronRight className="w-3 h-3 text-zinc-400" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="p-8 text-center text-zinc-500 dark:text-zinc-400 font-mono text-xs">Carregando Painel Zelo...</div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
