'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabaseBrowser as supabase } from '@/lib/supabase-browser';
import { checkAuthSession } from '@/lib/auth';
import { ChatSession, ChatSessionState } from '@/types/database.types';
import { SAFE_CLIENT_SELECT } from '@/lib/client-safe-fields';
import {
  TrendingUp,
  MessageCircle,
  CalendarCheck,
  Clock,
  UserCheck,
  UserX,
  Filter,
  RefreshCw,
  Zap,
  BarChart3,
  Download,
} from 'lucide-react';

function InstagramIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
    </svg>
  );
}

interface ChannelMetrics {
  channel: 'whatsapp' | 'instagram';
  total: number;
  qualifying: number;
  scheduled: number;
  escalated: number;
  opted_out: number;
  scheduledRate: number;
  avgQualTimeMinutes: number;
}

interface PeriodOption {
  label: string;
  value: '7d' | '30d' | '90d';
  days: number;
}

const PERIODS: PeriodOption[] = [
  { label: 'Últimos 7 dias', value: '7d', days: 7 },
  { label: 'Últimos 30 dias', value: '30d', days: 30 },
  { label: 'Últimos 90 dias', value: '90d', days: 90 },
];

function AnalyticsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('30d');
  const [loading, setLoading] = useState(true);
  const [isUsingMock, setIsUsingMock] = useState(false);
  const [weeklyReport, setWeeklyReport] = useState<{
    periodDays: number;
    generatedAt: string;
    observed: {
      newAppointments: number;
      chatsEngaged: number;
      postsCreated: number;
      recoveredSessions: number;
    };
    operatorEstimate: {
      ticketMedio: number | null;
      estimatedPipelineValue: number | null;
      disclaimer: string;
    };
  } | null>(null);

  const [metrics, setMetrics] = useState<{
    whatsapp: ChannelMetrics;
    instagram: ChannelMetrics;
    combined: {
      total: number;
      scheduled: number;
      qualifying: number;
      escalated: number;
      opted_out: number;
      scheduledRate: number;
      avgQualTimeMinutes: number;
    };
  }>({
    whatsapp: { channel: 'whatsapp', total: 0, qualifying: 0, scheduled: 0, escalated: 0, opted_out: 0, scheduledRate: 0, avgQualTimeMinutes: 0 },
    instagram: { channel: 'instagram', total: 0, qualifying: 0, scheduled: 0, escalated: 0, opted_out: 0, scheduledRate: 0, avgQualTimeMinutes: 0 },
    combined: { total: 0, scheduled: 0, qualifying: 0, escalated: 0, opted_out: 0, scheduledRate: 0, avgQualTimeMinutes: 0 },
  });

  const showUnavailableData = useCallback(() => {
    setMetrics({
      whatsapp: { channel: 'whatsapp', total: 0, qualifying: 0, scheduled: 0, escalated: 0, opted_out: 0, scheduledRate: 0, avgQualTimeMinutes: 0 },
      instagram: { channel: 'instagram', total: 0, qualifying: 0, scheduled: 0, escalated: 0, opted_out: 0, scheduledRate: 0, avgQualTimeMinutes: 0 },
      combined: { total: 0, scheduled: 0, qualifying: 0, escalated: 0, opted_out: 0, scheduledRate: 0, avgQualTimeMinutes: 0 },
    });
    setIsUsingMock(true);
  }, []);

  const loadAnalyticsData = useCallback(async () => {
    setLoading(true);

    const auth = await checkAuthSession(router);
    if (!auth) return;

    const activeClientId = auth.profile.client_id;
    if (!activeClientId || (clientId && clientId !== activeClientId)) {
      showUnavailableData();
      setLoading(false);
      return;
    }
    if (!clientId) {
      router.replace(`/dashboard/analytics?clientId=${activeClientId}`);
      return;
    }

    try {
      const selectedPeriodObj = PERIODS.find((p: PeriodOption) => p.value === period) || PERIODS[1];
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - selectedPeriodObj.days);

      let query = supabase
        .from('chat_sessions')
        .select('*')
        .gte('created_at', cutoffDate.toISOString());

      if (activeClientId) {
        query = query.eq('client_id', activeClientId);
      }

      const { data: sessions, error } = await query;

      if (error) throw error;

      // Observed 7-day weekly summary (client-side download replaces paid SMTP cron emails)
      const sevenDaysCutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const [calRes, postsRes, weeklySessionsRes, clientRes] = await Promise.all([
        supabase.from('calendar_events').select('id, status, created_at').eq('client_id', activeClientId).gte('created_at', sevenDaysCutoff),
        supabase.from('instagram_posts').select('id, created_at').eq('client_id', activeClientId).gte('created_at', sevenDaysCutoff),
        supabase.from('chat_sessions').select('id, state, followup_status, winback_status, last_message_at').eq('client_id', activeClientId).gte('last_message_at', sevenDaysCutoff),
        supabase.from('clients').select(SAFE_CLIENT_SELECT).eq('id', activeClientId).maybeSingle(),
      ]);

      const weeklySessions = (weeklySessionsRes.data || []) as Array<{
        id: string;
        state?: { status?: string; followup_sent?: boolean; winback_status?: string };
        followup_status?: string;
        winback_status?: string;
      }>;
      const recoveredCount = weeklySessions.filter(
        (ws) =>
          (ws.followup_status === 'followup_sent' || ws.winback_status === 'winback_sent') &&
          ws.state?.status === 'scheduled',
      ).length;
      const finParams = (clientRes.data?.financial_params || {}) as { ticket_medio?: number; currency_symbol?: string };
      const ticketMedio = typeof finParams.ticket_medio === 'number' && finParams.ticket_medio > 0 ? finParams.ticket_medio : null;
      const newAppointmentsCount = (calRes.data || []).length;

      setWeeklyReport({
        periodDays: 7,
        generatedAt: new Date().toISOString(),
        observed: {
          newAppointments: newAppointmentsCount,
          chatsEngaged: weeklySessions.length,
          postsCreated: (postsRes.data || []).length,
          recoveredSessions: recoveredCount,
        },
        operatorEstimate: {
          ticketMedio,
          estimatedPipelineValue: ticketMedio !== null ? Number((ticketMedio * newAppointmentsCount).toFixed(2)) : null,
          disclaimer: 'Estimativa declarada pelo operador (ticket_medio × agendamentos observados); não representa receita líquida verificada.',
        },
      });

      setIsUsingMock(false);

      let waTotal = 0, waQualifying = 0, waScheduled = 0, waEscalated = 0, waOptedOut = 0;
      let igTotal = 0, igQualifying = 0, igScheduled = 0, igEscalated = 0, igOptedOut = 0;

      let waQualDurationSum = 0;
      let waQualCount = 0;
      let igQualDurationSum = 0;
      let igQualCount = 0;

      (sessions as ChatSession[]).forEach((s: ChatSession) => {
        const chan = (s.channel || 'whatsapp').toLowerCase();
        const stateObj = (typeof s.state === 'object' && s.state !== null ? s.state : {}) as ChatSessionState;
        const status = s.opted_out ? 'opted_out' : ((stateObj.status as string) || 'qualifying').toLowerCase();

        // Calculate qual duration if timestamps are present
        if (s.created_at && s.updated_at) {
          const start = new Date(s.created_at).getTime();
          const end = new Date(s.updated_at).getTime();
          const diffMinutes = Math.max(0.5, (end - start) / (1000 * 60));
          if (chan === 'whatsapp') {
            waQualDurationSum += diffMinutes;
            waQualCount++;
          } else {
            igQualDurationSum += diffMinutes;
            igQualCount++;
          }
        }

        if (chan === 'whatsapp') {
          waTotal++;
          if (status === 'scheduled') waScheduled++;
          else if (status === 'escalated') waEscalated++;
          else if (status === 'opted_out') waOptedOut++;
          else waQualifying++;
        } else if (chan === 'instagram') {
          igTotal++;
          if (status === 'scheduled') igScheduled++;
          else if (status === 'escalated') igEscalated++;
          else if (status === 'opted_out') igOptedOut++;
          else igQualifying++;
        }
      });

      const waRate = waTotal > 0 ? Number(((waScheduled / waTotal) * 100).toFixed(1)) : 0;
      const igRate = igTotal > 0 ? Number(((igScheduled / igTotal) * 100).toFixed(1)) : 0;

      const waAvgTime = waQualCount > 0 ? Number((waQualDurationSum / waQualCount).toFixed(1)) : 0;
      const igAvgTime = igQualCount > 0 ? Number((igQualDurationSum / igQualCount).toFixed(1)) : 0;

      const totalCombined = waTotal + igTotal;
      const totalScheduled = waScheduled + igScheduled;
      const totalQualifying = waQualifying + igQualifying;
      const totalEscalated = waEscalated + igEscalated;
      const totalOptedOut = waOptedOut + igOptedOut;

      const combRate = totalCombined > 0 ? Number(((totalScheduled / totalCombined) * 100).toFixed(1)) : 0;
      const combAvgTime = (waQualCount + igQualCount) > 0
        ? Number(((waQualDurationSum + igQualDurationSum) / (waQualCount + igQualCount)).toFixed(1))
        : 0;

      setMetrics({
        whatsapp: {
          channel: 'whatsapp',
          total: waTotal,
          qualifying: waQualifying,
          scheduled: waScheduled,
          escalated: waEscalated,
          opted_out: waOptedOut,
          scheduledRate: waRate,
          avgQualTimeMinutes: waAvgTime,
        },
        instagram: {
          channel: 'instagram',
          total: igTotal,
          qualifying: igQualifying,
          scheduled: igScheduled,
          escalated: igEscalated,
          opted_out: igOptedOut,
          scheduledRate: igRate,
          avgQualTimeMinutes: igAvgTime,
        },
        combined: {
          total: totalCombined,
          scheduled: totalScheduled,
          qualifying: totalQualifying,
          escalated: totalEscalated,
          opted_out: totalOptedOut,
          scheduledRate: combRate,
          avgQualTimeMinutes: combAvgTime,
        },
      });
    } catch (err) {
      console.error('Erro ao carregar dados de analytics:', err);
      showUnavailableData();
    } finally {
      setLoading(false);
    }
  }, [clientId, period, router, showUnavailableData]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadAnalyticsData();
    });
  }, [loadAnalyticsData]);

  const downloadWeeklyReport = (format: 'csv' | 'json') => {
    if (!weeklyReport) return;
    const dateStamp = weeklyReport.generatedAt.slice(0, 10);
    if (format === 'json') {
      const blob = new Blob([JSON.stringify(weeklyReport, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zelo-relatorio-semanal-${dateStamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const rows = [
      ['categoria', 'metrica', 'valor', 'observacao'],
      ['observado_7d', 'agendamentos_criados', String(weeklyReport.observed.newAppointments), 'Contagem calendar_events'],
      ['observado_7d', 'chats_engajados', String(weeklyReport.observed.chatsEngaged), 'Contagem chat_sessions ativas'],
      ['observado_7d', 'posts_criados', String(weeklyReport.observed.postsCreated), 'Contagem instagram_posts'],
      ['observado_7d', 'sessoes_recuperadas', String(weeklyReport.observed.recoveredSessions), 'Follow-up/Winback com agendamento'],
      ['estimativa_operador', 'ticket_medio_informado', String(weeklyReport.operatorEstimate.ticketMedio ?? 'nao_informado'), weeklyReport.operatorEstimate.disclaimer],
      ['estimativa_operador', 'valor_estimado_pipeline', String(weeklyReport.operatorEstimate.estimatedPipelineValue ?? 'nao_calculado'), weeklyReport.operatorEstimate.disclaimer],
    ];
    const csv = rows.map((cols) => cols.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zelo-relatorio-semanal-${dateStamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 md:p-8 w-full max-w-full xl:max-w-7xl mx-auto space-y-8 text-zinc-900 dark:text-zinc-100 font-sans min-w-0 overflow-x-clip">
      {/* Header & Period Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 dark:border-white/10 pb-6 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
              Métricas & Performance
            </span>
            {isUsingMock && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                Dados indisponíveis — sem fallback
              </span>
            )}
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-syne tracking-tight text-zinc-900 dark:text-white break-words">
            Funil Comparativo de Canais
          </h1>
          <p className="text-xs md:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Contagens derivadas das sessões do tenant no período selecionado; nenhum benchmark é inventado quando a consulta falha.
          </p>
        </div>

        {/* Period Selector Tabs */}
        <div className="grid grid-cols-2 sm:flex items-center gap-2 bg-zinc-100 dark:bg-zinc-900/80 p-1.5 rounded-2xl border border-zinc-200 dark:border-white/10 self-start md:self-auto shadow-sm w-full md:w-auto min-w-0">
          <Filter className="w-4 h-4 text-zinc-400 ml-2 mr-1 hidden sm:inline-block" />
          {PERIODS.map((p: PeriodOption) => {
            const isActive = period === p.value;
            return (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className={`px-2 sm:px-3.5 py-2 min-h-[36px] min-w-0 rounded-xl text-xs font-bold font-syne cursor-pointer transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/5'
                }`}
              >
                {p.label}
              </button>
            );
          })}

          <button
            onClick={loadAnalyticsData}
            disabled={loading}
            className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/5 transition-all border-l border-zinc-200 dark:border-white/10 ml-1 cursor-pointer"
            title="Atualizar dados"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 min-w-0">
        {/* KPI 1: observed scheduled status rate */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm relative overflow-hidden group hover:border-emerald-500/40 transition-all duration-300">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Sessões agendadas</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-syne text-zinc-900 dark:text-white">{metrics.combined.scheduledRate}%</span>
            <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5">
              <TrendingUp className="w-3.5 h-3.5" /> Status observado
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-2">
            {metrics.combined.scheduled} de {metrics.combined.total} sessões com status agendado; autoria não inferida.
          </p>
        </div>

        {/* KPI 2: Tempo Médio de Qualificação */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm relative overflow-hidden group hover:border-cyan-500/40 transition-all duration-300">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Tempo Médio Qualificação</span>
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-syne text-zinc-900 dark:text-white">{metrics.combined.avgQualTimeMinutes} min</span>
            <span className="text-xs font-mono font-bold text-cyan-700 dark:text-cyan-400 flex items-center gap-0.5">
              <Zap className="w-3.5 h-3.5" /> Dado observado
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-2">
            Diferença entre criação e última atualização da sessão; não representa SLA de provedor.
          </p>
        </div>

        {/* KPI 3: Transbordo Humano */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm relative overflow-hidden group hover:border-amber-500/40 transition-all duration-300">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Transbordo Humano</span>
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-syne text-zinc-900 dark:text-white">
              {metrics.combined.total > 0 ? ((metrics.combined.escalated / metrics.combined.total) * 100).toFixed(1) : 0}%
            </span>
            <span className="text-xs font-mono text-amber-700 dark:text-amber-400">
              {metrics.combined.escalated} chamados
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-2">
            Contagem e proporção observadas no período selecionado.
          </p>
        </div>

        {/* KPI 4: Taxa de Opt-out (LGPD) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm relative overflow-hidden group hover:border-rose-500/40 transition-all duration-300">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Taxa de Opt-out</span>
            <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400">
              <UserX className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-syne text-zinc-900 dark:text-white">
              {metrics.combined.total > 0 ? ((metrics.combined.opted_out / metrics.combined.total) * 100).toFixed(1) : 0}%
            </span>
            <span className="text-xs font-mono text-rose-700 dark:text-rose-400">
              {metrics.combined.opted_out} cancelamentos
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-2">
            Interceptado sem consumo de tokens
          </p>
        </div>
      </div>

      {/* Comparative Channel Breakdown Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 min-w-0">
        {/* WhatsApp Channel Funnel Card */}
        <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-emerald-500/20 shadow-sm relative overflow-hidden min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-200 dark:border-white/10 min-w-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-lg shadow-emerald-500/10">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold font-syne text-zinc-900 dark:text-white">WhatsApp Funnel</h2>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">Sessões no canal WhatsApp</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-extrabold font-syne text-emerald-700 dark:text-emerald-400">{metrics.whatsapp.scheduledRate}%</span>
              <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 block uppercase">Status agendado</span>
            </div>
          </div>

          <div className="space-y-4">
            {/* Stage 1: Total Atendidos */}
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-white/5 space-y-2">
              <div className="flex items-center justify-between text-xs font-syne font-bold text-zinc-900 dark:text-white">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  1. Total de Leads Iniciados
                </span>
                <span className="font-mono text-zinc-700 dark:text-zinc-300">{metrics.whatsapp.total} leads</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: metrics.whatsapp.total > 0 ? '100%' : '0%' }} />
              </div>
            </div>

            {/* Stage 2: Reunião Agendada */}
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-emerald-500/30 space-y-2">
              <div className="flex items-center justify-between text-xs font-syne font-bold text-zinc-900 dark:text-white">
                <span className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                  <CalendarCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  2. Agendamentos Concluídos
                </span>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">{metrics.whatsapp.scheduled}</span>
                  <span className="text-[10px] text-zinc-500">
                    ({metrics.whatsapp.total > 0 ? ((metrics.whatsapp.scheduled / metrics.whatsapp.total) * 100).toFixed(1) : 0}%)
                  </span>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                  style={{ width: `${metrics.whatsapp.total > 0 ? (metrics.whatsapp.scheduled / metrics.whatsapp.total) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* Stage 3: Em Qualificação */}
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-white/5 space-y-2">
              <div className="flex items-center justify-between text-xs font-syne font-bold text-zinc-800 dark:text-zinc-300">
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  3. Em Qualificação Ativa
                </span>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-zinc-700 dark:text-zinc-200">{metrics.whatsapp.qualifying}</span>
                  <span className="text-[10px] text-zinc-500">
                    ({metrics.whatsapp.total > 0 ? ((metrics.whatsapp.qualifying / metrics.whatsapp.total) * 100).toFixed(1) : 0}%)
                  </span>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-cyan-500/70 rounded-full"
                  style={{ width: `${metrics.whatsapp.total > 0 ? (metrics.whatsapp.qualifying / metrics.whatsapp.total) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* Stage 4: Transbordo & Opt-Out */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-amber-500/30 text-xs">
                <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 font-bold block mb-1">Transbordo Humano</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white text-sm">{metrics.whatsapp.escalated}</span>
                <span className="text-[10px] text-zinc-500 ml-1">
                  ({metrics.whatsapp.total > 0 ? ((metrics.whatsapp.escalated / metrics.whatsapp.total) * 100).toFixed(1) : 0}%)
                </span>
              </div>
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-rose-500/30 text-xs">
                <span className="text-[10px] font-mono text-rose-700 dark:text-rose-400 font-bold block mb-1">Opt-out / Saída</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white text-sm">{metrics.whatsapp.opted_out}</span>
                <span className="text-[10px] text-zinc-500 ml-1">
                  ({metrics.whatsapp.total > 0 ? ((metrics.whatsapp.opted_out / metrics.whatsapp.total) * 100).toFixed(1) : 0}%)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Instagram Channel Funnel Card */}
        <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-violet-500/20 shadow-sm relative overflow-hidden min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-200 dark:border-white/10 min-w-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-600 dark:text-violet-400 shadow-lg shadow-violet-500/10">
                <InstagramIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold font-syne text-zinc-900 dark:text-white">Instagram Funnel</h2>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">Sessões no canal Instagram</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-extrabold font-syne text-violet-700 dark:text-violet-400">{metrics.instagram.scheduledRate}%</span>
              <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 block uppercase">Status agendado</span>
            </div>
          </div>

          <div className="space-y-4">
            {/* Stage 1: Total Atendidos */}
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-white/5 space-y-2">
              <div className="flex items-center justify-between text-xs font-syne font-bold text-zinc-900 dark:text-white">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-violet-500" />
                  1. Total de Directs / DM
                </span>
                <span className="font-mono text-zinc-700 dark:text-zinc-300">{metrics.instagram.total} leads</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div className="h-full bg-violet-500 rounded-full" style={{ width: metrics.instagram.total > 0 ? '100%' : '0%' }} />
              </div>
            </div>

            {/* Stage 2: Reunião Agendada */}
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-violet-500/30 space-y-2">
              <div className="flex items-center justify-between text-xs font-syne font-bold text-zinc-900 dark:text-white">
                <span className="flex items-center gap-2 text-violet-700 dark:text-violet-300">
                  <CalendarCheck className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  2. Agendamentos Concluídos
                </span>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-violet-700 dark:text-violet-400 font-bold">{metrics.instagram.scheduled}</span>
                  <span className="text-[10px] text-zinc-500">
                    ({metrics.instagram.total > 0 ? ((metrics.instagram.scheduled / metrics.instagram.total) * 100).toFixed(1) : 0}%)
                  </span>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-400 rounded-full transition-all duration-500"
                  style={{ width: `${metrics.instagram.total > 0 ? (metrics.instagram.scheduled / metrics.instagram.total) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* Stage 3: Em Qualificação */}
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-white/5 space-y-2">
              <div className="flex items-center justify-between text-xs font-syne font-bold text-zinc-800 dark:text-zinc-300">
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                  3. Em Qualificação Ativa
                </span>
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-zinc-700 dark:text-zinc-200">{metrics.instagram.qualifying}</span>
                  <span className="text-[10px] text-zinc-500">
                    ({metrics.instagram.total > 0 ? ((metrics.instagram.qualifying / metrics.instagram.total) * 100).toFixed(1) : 0}%)
                  </span>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-pink-500/70 rounded-full"
                  style={{ width: `${metrics.instagram.total > 0 ? (metrics.instagram.qualifying / metrics.instagram.total) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* Stage 4: Transbordo & Opt-Out */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-amber-500/30 text-xs">
                <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 font-bold block mb-1">Transbordo Humano</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white text-sm">{metrics.instagram.escalated}</span>
                <span className="text-[10px] text-zinc-500 ml-1">
                  ({metrics.instagram.total > 0 ? ((metrics.instagram.escalated / metrics.instagram.total) * 100).toFixed(1) : 0}%)
                </span>
              </div>
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-rose-500/30 text-xs">
                <span className="text-[10px] font-mono text-rose-700 dark:text-rose-400 font-bold block mb-1">Opt-out / Saída</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-white text-sm">{metrics.instagram.opted_out}</span>
                <span className="text-[10px] text-zinc-500 ml-1">
                  ({metrics.instagram.total > 0 ? ((metrics.instagram.opted_out / metrics.instagram.total) * 100).toFixed(1) : 0}%)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Volume Comparison Chart Block */}
      <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm min-w-0 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h3 className="text-xl font-bold font-syne text-zinc-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Comparativo de Volume de Leads por Canal
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
              Proporção observada de sessões por canal no período selecionado
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-syne">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-zinc-700 dark:text-zinc-300 font-medium">WhatsApp ({metrics.combined.total > 0 ? ((metrics.whatsapp.total / metrics.combined.total) * 100).toFixed(0) : 0}%)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-violet-500" />
              <span className="text-zinc-700 dark:text-zinc-300 font-medium">Instagram ({metrics.combined.total > 0 ? ((metrics.instagram.total / metrics.combined.total) * 100).toFixed(0) : 0}%)</span>
            </div>
          </div>
        </div>

        {/* Visual Progress Ratio Bar */}
        <div className="space-y-6">
          <div className="w-full h-6 rounded-2xl bg-zinc-100 dark:bg-zinc-950 p-1 border border-zinc-200 dark:border-white/10 flex overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-l-xl transition-all duration-700 flex items-center justify-center text-[10px] font-mono font-bold text-white"
              style={{ width: `${metrics.combined.total > 0 ? (metrics.whatsapp.total / metrics.combined.total) * 100 : 0}%` }}
            >
              {metrics.combined.total > 0 ? `WhatsApp (${metrics.whatsapp.total})` : null}
            </div>
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 rounded-r-xl transition-all duration-700 flex items-center justify-center text-[10px] font-mono font-bold text-white"
              style={{ width: `${metrics.combined.total > 0 ? (metrics.instagram.total / metrics.combined.total) * 100 : 0}%` }}
            >
              {metrics.combined.total > 0 ? `Instagram (${metrics.instagram.total})` : null}
            </div>
          </div>

          {/* Detailed Metric Table Comparison */}
          <div className="overflow-x-auto max-w-full">
            <table className="w-full min-w-[640px] text-left text-xs font-sans border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 font-mono text-[10px] uppercase">
                  <th className="py-3 px-4">Métrica</th>
                  <th className="py-3 px-4 text-emerald-700 dark:text-emerald-400">WhatsApp</th>
                  <th className="py-3 px-4 text-violet-700 dark:text-violet-400">Instagram Direct</th>
                  <th className="py-3 px-4 text-zinc-900 dark:text-white">Total Consolidado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-white/5 font-syne">
                {[
                  { name: 'Leads Totais Recebidos', wa: metrics.whatsapp.total, ig: metrics.instagram.total, comb: metrics.combined.total },
                  { name: 'Sessões com status agendado', wa: metrics.whatsapp.scheduled, ig: metrics.instagram.scheduled, comb: metrics.combined.scheduled },
                  { name: 'Em Qualificação Ativa', wa: metrics.whatsapp.qualifying, ig: metrics.instagram.qualifying, comb: metrics.combined.qualifying },
                  { name: 'Transbordos para Atendente', wa: metrics.whatsapp.escalated, ig: metrics.instagram.escalated, comb: metrics.combined.escalated },
                  { name: 'Opt-outs Solicitados', wa: metrics.whatsapp.opted_out, ig: metrics.instagram.opted_out, comb: metrics.combined.opted_out },
                  { name: 'Taxa de status agendado', wa: `${metrics.whatsapp.scheduledRate}%`, ig: `${metrics.instagram.scheduledRate}%`, comb: `${metrics.combined.scheduledRate}%` },
                  { name: 'Tempo Médio de Qualificação', wa: `${metrics.whatsapp.avgQualTimeMinutes} min`, ig: `${metrics.instagram.avgQualTimeMinutes} min`, comb: `${metrics.combined.avgQualTimeMinutes} min` },
                ].map((row: { name: string; wa: string | number; ig: string | number; comb: string | number }, idx: number) => (
                  <tr key={idx} className="hover:bg-zinc-50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-4 font-bold text-zinc-700 dark:text-zinc-300">{row.name}</td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700 dark:text-emerald-300">{row.wa}</td>
                    <td className="py-3 px-4 font-mono font-bold text-violet-700 dark:text-violet-300">{row.ig}</td>
                    <td className="py-3 px-4 font-mono font-extrabold text-zinc-900 dark:text-white">{row.comb}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Weekly Report & Browser Export (Zero-SMTP) */}
      {weeklyReport && (
        <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm space-y-4" data-testid="weekly-report-panel">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold font-syne text-zinc-900 dark:text-white">
                Relatório Semanal Observado (Últimos 7 dias)
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Exportação direta no navegador (CSV / JSON), separando dados observados de estimativa do operador.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadWeeklyReport('csv')}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-bold flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                data-testid="export-weekly-csv-btn"
              >
                <Download className="w-4 h-4" /> Baixar CSV
              </button>
              <button
                type="button"
                onClick={() => downloadWeeklyReport('json')}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-bold flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                data-testid="export-weekly-json-btn"
              >
                <Download className="w-4 h-4" /> Baixar JSON
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <div className="text-zinc-500">Agendamentos (7d)</div>
              <div className="text-lg font-bold mt-1">{weeklyReport.observed.newAppointments}</div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <div className="text-zinc-500">Chats engajados (7d)</div>
              <div className="text-lg font-bold mt-1">{weeklyReport.observed.chatsEngaged}</div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <div className="text-zinc-500">Posts criados (7d)</div>
              <div className="text-lg font-bold mt-1">{weeklyReport.observed.postsCreated}</div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <div className="text-zinc-500">Recuperados (7d)</div>
              <div className="text-lg font-bold mt-1">{weeklyReport.observed.recoveredSessions}</div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-xs font-mono text-zinc-700 dark:text-zinc-300">
            <span className="font-bold text-amber-700 dark:text-amber-300">Estimativa do Operador (não auditada): </span>
            {weeklyReport.operatorEstimate.estimatedPipelineValue !== null
              ? `R$ ${weeklyReport.operatorEstimate.estimatedPipelineValue.toLocaleString('pt-BR')} (base: ticket médio informado R$ ${weeklyReport.operatorEstimate.ticketMedio?.toLocaleString('pt-BR')}). `
              : 'Ticket médio não informado pelo operador; projeção financeira não calculada. '}
            {weeklyReport.operatorEstimate.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center text-zinc-400 gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
          <span className="text-xs uppercase tracking-wider font-mono font-bold text-zinc-400">
            Carregando Funil Comparativo de Canais...
          </span>
        </div>
      }
    >
      <AnalyticsContent />
    </Suspense>
  );
}
