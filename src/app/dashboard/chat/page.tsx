'use client';

import React, { useState, useEffect, Suspense, useCallback, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { checkAuthSession } from '@/lib/auth';
import { 
  Search, User, MessageCircle, AlertCircle, Calendar, 
  RefreshCw, CheckCircle2, AlertTriangle, Shield, ArrowLeft, 
  UserCheck, Cpu, Sparkles
} from 'lucide-react';
import NeuralBrainVisualizer from '@/components/NeuralBrainVisualizer';

interface Client {
  id: string;
  name: string;
  slug: string;
}

interface ChatSession {
  id: string;
  client_id: string;
  lead_phone: string;
  history: Array<{ role: 'user' | 'model'; text: string }>;
  state: {
    status: 'qualifying' | 'scheduling' | 'confirming' | 'completed' | 'escalated' | 'opted_out';
    leadName?: string;
    leadPhone?: string;
    reason?: string;
    selectedSlot?: string;
    [key: string]: unknown;
  };
  score_label?: 'frio' | 'morno' | 'quente' | null;
  lead_profile_summary?: Record<string, unknown> | null;
  opted_out?: boolean;
  last_interaction_by: string;
  last_message_at: string;
  updated_at: string;
}

interface CalendarEvent {
  id: string;
  lead_name: string;
  lead_phone: string;
  start_time: string;
  end_time: string;
  google_event_id: string | null;
  status: string;
}

function ChatContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadChatData = useCallback(async (id: string) => {
    try {
      const { data: sessionData, error: sessionErr } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('client_id', id)
        .order('last_message_at', { ascending: false });

      if (sessionErr) throw sessionErr;
      setSessions((sessionData || []) as ChatSession[]);

      const { data: eventData, error: eventErr } = await supabase
        .from('calendar_events')
        .select('*')
        .eq('client_id', id)
        .order('start_time', { ascending: false });

      if (eventErr) throw eventErr;
      setCalendarEvents((eventData || []) as CalendarEvent[]);
    } catch (err) {
      console.error('Error loading chat session data:', err);
    }
  }, []);

  const handleRefresh = async () => {
    if (!client) return;
    setRefreshing(true);
    await loadChatData(client.id);
    setRefreshing(false);
  };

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
        await loadChatData(active.id);
      }
    } catch (err) {
      console.error('Error loading clients in Chat History:', err);
    } finally {
      setLoading(false);
    }
  }, [clientId, loadChatData]);

  useEffect(() => {
    const initChat = async () => {
      setLoading(true);
      const auth = await checkAuthSession(router);
      if (!auth) return;

      if (auth.profile.role === 'user' && auth.profile.client_id) {
        if (clientId !== auth.profile.client_id) {
          router.replace(`/dashboard/chat?clientId=${auth.profile.client_id}`);
          return;
        }
      }

      await loadClientsAndSelectActive(auth.profile);
    };

    initChat();
  }, [clientId, router, loadClientsAndSelectActive]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [selectedSessionId, sessions]);

  const activeSession = sessions.find(s => s.id === selectedSessionId);
  const activeBooking = activeSession 
    ? calendarEvents.find(e => e.lead_phone === activeSession.lead_phone && e.status === 'scheduled')
    : null;

  const handleUpdateStatus = async (newStatus: 'qualifying' | 'escalated') => {
    if (!activeSession) return;
    setUpdatingStatus(true);
    try {
      const updatedState = {
        ...activeSession.state,
        status: newStatus
      };

      const { error } = await supabase
        .from('chat_sessions')
        .update({
          state: updatedState,
          updated_at: new Date().toISOString()
        })
        .eq('id', activeSession.id);

      if (error) throw error;
      
      setSessions(prev => prev.map(s => s.id === activeSession.id ? { ...s, state: updatedState } : s));
    } catch (err) {
      console.error('Error updating session status:', err);
      alert('Erro ao atualizar status do bot.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const filteredSessions = sessions.filter(s => {
    const name = s.state.leadName?.toLowerCase() || '';
    const phone = s.lead_phone || '';
    const query = searchQuery.toLowerCase();
    return name.includes(query) || phone.includes(query);
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400 gap-3">
        <RefreshCw className="animate-spin text-emerald-400" size={24} />
        <span className="font-mono text-xs uppercase tracking-wider">Carregando Workspace Neural...</span>
      </div>
    );
  }

  if (!client) return null;

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-7xl mx-auto text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Top Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl font-extrabold font-syne text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            Workspace Neural & Chat WhatsApp
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Native Engine
            </span>
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Histórico completo e intervenção humana no bot do WhatsApp</p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="btn-primary px-4 py-2 rounded-xl text-xs font-bold font-syne flex items-center gap-2 self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Sincronizar
        </button>
      </div>

      {/* Embedded Live Neural Brain Visualizer */}
      <NeuralBrainVisualizer />

      {/* Main Split Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[600px]">
        {/* Sessions List Column */}
        <div className={`lg:col-span-5 p-4 rounded-2xl flex flex-col bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm ${mobileView === 'chat' ? 'hidden lg:flex' : 'flex'}`}>
          <div className="relative mb-4">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nome ou número..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredSessions.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 text-center py-8">Nenhuma sessão encontrada.</p>
            ) : (
              filteredSessions.map((s) => {
                const isSelected = selectedSessionId === s.id;
                const isEscalated = s.state.status === 'escalated';
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelectedSessionId(s.id);
                      setMobileView('chat');
                    }}
                    className={`w-full p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-zinc-900 dark:text-white'
                        : 'bg-zinc-50 dark:bg-zinc-900/40 border-zinc-200/80 dark:border-white/5 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold font-syne text-zinc-900 dark:text-zinc-100">
                        {s.state.leadName || s.lead_phone}
                      </span>
                      {isEscalated && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-500/30">
                          Assumido
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">{s.lead_phone}</p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Chat Detail View */}
        <div className={`lg:col-span-7 p-6 rounded-2xl flex flex-col justify-between bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm ${mobileView === 'list' ? 'hidden lg:flex' : 'flex'}`}>
          {activeSession ? (
            <>
              {/* Active Chat Header */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setMobileView('list')}
                    className="lg:hidden p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h3 className="text-sm font-bold font-syne text-zinc-900 dark:text-zinc-100">
                      {activeSession.state.leadName || activeSession.lead_phone}
                    </h3>
                    <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">{activeSession.lead_phone}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeSession.state.status === 'escalated' ? (
                    <button
                      onClick={() => handleUpdateStatus('qualifying')}
                      disabled={updatingStatus}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs font-mono font-bold"
                    >
                      Reativar Bot IA
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUpdateStatus('escalated')}
                      disabled={updatingStatus}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-mono font-bold"
                    >
                      Pausar Bot (Pausar IA)
                    </button>
                  )}
                </div>
              </div>

              {/* Chat Message History */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 mb-4">
                {(activeSession.history || []).map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl max-w-[80%] text-xs ${
                      msg.role === 'user'
                        ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700/50 ml-auto'
                        : 'bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-500/20 dark:border-emerald-500/30 text-emerald-950 dark:text-emerald-200'
                    }`}
                  >
                    <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 block mb-1">
                      {msg.role === 'user' ? 'Lead' : 'Zelo IA Engine'}
                    </span>
                    {msg.text}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 dark:text-zinc-400 text-xs font-mono">
              <MessageCircle className="w-10 h-10 mb-2 opacity-40 text-emerald-500" />
              Selecione uma conversa ao lado para visualizar a telemetria do WhatsApp.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={
      <div className="p-10 text-center text-zinc-400 font-mono text-xs">Carregando Chat...</div>
    }>
      <ChatContent />
    </Suspense>
  );
}
