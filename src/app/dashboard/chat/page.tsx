'use client';

import React, { useState, useEffect, Suspense, useCallback, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabaseBrowser as supabase, isMockMode } from '@/lib/supabase-browser';
import { authenticatedFetch, checkAuthSession } from '@/lib/auth';
import { SAFE_CLIENT_SELECT } from '@/lib/client-safe-fields';
import { 
  Search, MessageCircle, RefreshCw, ArrowLeft, Radio, Send
} from 'lucide-react';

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

function ChatContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [liveStreamActive, setLiveStreamActive] = useState(false);
  const [simPhone, setSimPhone] = useState('5511999998888');
  const [simText, setSimText] = useState('');
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<string | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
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

  useEffect(() => {
    if (!liveStreamActive || !client) return;
    const controller = new AbortController();
    streamAbortRef.current = controller;

    void (async () => {
      try {
        const res = await authenticatedFetch(`/api/chat/stream?clientId=${encodeURIComponent(client.id)}`, {
          signal: controller.signal,
        });
        if (!res.ok || !res.body) return;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (!controller.signal.aborted) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() || '';
          for (const frame of frames) {
            const line = frame.split('\n').find((l) => l.startsWith('data: '));
            if (!line) continue;
            try {
              const parsed = JSON.parse(line.slice(6)) as ChatSession[];
              if (Array.isArray(parsed)) setSessions(parsed);
            } catch {
              // ignore partial frame
            }
          }
        }
      } catch {
        // aborted or disconnected
      }
    })();

    return () => {
      controller.abort();
      streamAbortRef.current = null;
    };
  }, [liveStreamActive, client]);

  const handleSimulateMessage = async (action?: 'reset') => {
    if (!client || simLoading) return;
    if (action !== 'reset' && !simText.trim()) return;
    setSimLoading(true);
    setSimResult(null);
    try {
      const res = await authenticatedFetch('/api/whatsapp/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id,
          leadPhone: simPhone.trim(),
          messageText: action === 'reset' ? undefined : simText.trim(),
          action,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSimResult(json.error || 'Falha ao simular mensagem.');
        return;
      }
      setSimText('');
      setSimResult(action === 'reset' ? 'Sessão de teste reiniciada.' : 'Mensagem simulada registrada.');
      await loadChatData(client.id);
    } catch {
      setSimResult('Erro de rede ao acionar simulador.');
    } finally {
      setSimLoading(false);
    }
  };

  const loadClientsAndSelectActive = useCallback(async (profile: { client_id: string | null; role: string }) => {
    try {
      if (!profile.client_id || (clientId && clientId !== profile.client_id)) return;
      const { data: active, error: clientsErr } = await supabase.from('clients').select(SAFE_CLIENT_SELECT).eq('id', profile.client_id).single();
      if (clientsErr) throw clientsErr;
      if (!active) return;
      setClient(active as Client);
      await loadChatData(profile.client_id);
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

      if (auth.profile.client_id && !clientId) {
          router.replace(`/dashboard/chat?clientId=${auth.profile.client_id}`);
          return;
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

  const handleUpdateStatus = async (newStatus: 'qualifying' | 'escalated') => {
    if (!activeSession || !client) return;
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
        .eq('id', activeSession.id)
        .eq('client_id', client.id);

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
        <span className="font-mono text-xs uppercase tracking-wider">Carregando histórico...</span>
      </div>
    );
  }

  if (!client) return null;

  return (
    <div className="w-full min-w-0 overflow-x-hidden p-6 md:p-10 space-y-6 max-w-7xl mx-auto text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Top Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl font-extrabold font-syne text-zinc-900 dark:text-zinc-100 flex flex-wrap items-center gap-2">
            Histórico & Chat WhatsApp
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Dados do tenant
            </span>
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Sessões persistidas e controle de intervenção humana.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setLiveStreamActive((prev) => !prev)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 border cursor-pointer ${
              liveStreamActive
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
            data-testid="toggle-chat-sse-btn"
          >
            <Radio className={`w-4 h-4 ${liveStreamActive ? 'animate-pulse text-emerald-500' : ''}`} />
            {liveStreamActive ? 'Stream SSE ativo' : 'Ativar Stream SSE'}
          </button>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-primary min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold font-syne flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Sincronizar
          </button>
        </div>
      </div>

      {/* Main Split Pane Workspace */}
      <div className="w-full min-w-0 max-w-full grid grid-cols-1 lg:grid-cols-12 gap-6 h-[600px]">
        {/* Sessions List Column */}
        <div className={`min-w-0 lg:col-span-5 p-4 rounded-2xl flex flex-col bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm ${mobileView === 'chat' ? 'hidden lg:flex' : 'flex'}`}>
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
        <div className={`min-w-0 lg:col-span-7 p-6 rounded-2xl flex flex-col justify-between bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm ${mobileView === 'list' ? 'hidden lg:flex' : 'flex'}`}>
          {activeSession ? (
            <>
              {/* Active Chat Header */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    className="lg:hidden min-h-[44px] min-w-[44px] p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 inline-flex items-center justify-center"
                    aria-label="Voltar para a lista de conversas"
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
                      type="button"
                      onClick={() => handleUpdateStatus('qualifying')}
                      disabled={updatingStatus}
                      className="min-h-[44px] px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs font-mono font-bold"
                    >
                      Reativar Bot IA
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus('escalated')}
                      disabled={updatingStatus}
                      className="min-h-[44px] px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-mono font-bold"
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

      {isMockMode && (
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-3" data-testid="whatsapp-local-simulator">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold font-syne">Simulador Local de WhatsApp (Somente Ambiente de Teste)</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Exercita o fluxo local sem enviar mensagens reais.</p>
            </div>
            <button
              type="button"
              onClick={() => handleSimulateMessage('reset')}
              disabled={simLoading}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-mono cursor-pointer"
            >
              Reiniciar Sessão
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={simPhone}
              onChange={(e) => setSimPhone(e.target.value)}
              placeholder="5511999998888"
              aria-label="Telefone simulado"
              className="sm:w-48 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono"
            />
            <input
              type="text"
              value={simText}
              onChange={(e) => setSimText(e.target.value)}
              placeholder="Mensagem simulada do lead..."
              aria-label="Mensagem simulada"
              className="flex-1 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs"
            />
            <button
              type="button"
              onClick={() => handleSimulateMessage()}
              disabled={simLoading || !simText.trim()}
              className="btn-primary min-h-[44px] px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Simular
            </button>
          </div>
          {simResult && <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">{simResult}</p>}
        </div>
      )}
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
