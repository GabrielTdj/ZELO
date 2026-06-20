'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { 
  Calendar, MessageSquare, Image, Settings, Sparkles, User, 
  Activity, CheckCircle2, ChevronRight, Phone, Clock, AlertTriangle, Users
} from 'lucide-react';

interface Client {
  id: string;
  name: string;
  slug: string;
  active_tier: string;
  google_calendar_id: string;
  brand_description: string;
}

interface CalendarEvent {
  id: string;
  lead_name: string;
  lead_phone: string;
  start_time: string;
  end_time: string;
  status: string;
}

interface ChatSession {
  id: string;
  lead_phone: string;
  state: {
    status: string;
    leadName?: string;
    reason?: string;
  };
  updated_at: string;
  history: { role: string; text: string }[];
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [appointments, setAppointments] = useState<CalendarEvent[]>([]);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);

  useEffect(() => {
    loadClientsAndSelectActive();
  }, [clientId]);

  const loadClientsAndSelectActive = async () => {
    setLoading(true);
    try {
      // 1. Fetch all clients for the selector
      const { data: allClients, error: clientsErr } = await supabase
        .from('clients')
        .select('*')
        .order('name');
      
      if (clientsErr) throw clientsErr;
      setClients(allClients || []);

      if (allClients && allClients.length > 0) {
        // 2. Decide active client
        let active = allClients[0];
        if (clientId) {
          const found = allClients.find(c => c.id === clientId);
          if (found) active = found;
        }
        setClient(active);

        // 3. Load dashboard data for active client
        await loadDashboardData(active.id);
      }
    } catch (err) {
      console.error('Error loading dashboard clients:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDashboardData = async (id: string) => {
    try {
      // Load appointments
      const { data: events, error: evErr } = await supabase
        .from('calendar_events')
        .select('*')
        .eq('client_id', id)
        .order('start_time', { ascending: false })
        .limit(10);
      
      if (evErr) throw evErr;
      setAppointments(events || []);

      // Load chat sessions
      const { data: sessions, error: sessErr } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('client_id', id)
        .order('updated_at', { ascending: false })
        .limit(10);

      if (sessErr) throw sessErr;
      setChatSessions(sessions || []);
    } catch (err) {
      console.error('Error loading dashboard datasets:', err);
    }
  };

  const handleClientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    router.push(`/dashboard?clientId=${id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b13] flex items-center justify-center text-gray-500 gap-3">
        <Activity className="animate-spin text-indigo-500" size={24} />
        <span>Carregando dados do inquilino...</span>
      </div>
    );
  }

  if (clients.length === 0) {
    return (
      <div className="min-h-screen bg-[#070b13] flex flex-col items-center justify-center text-gray-400 p-6">
        <AlertTriangle size={48} className="text-amber-500 mb-4" />
        <h2 className="text-2xl font-bold mb-2">Nenhum inquilino disponível</h2>
        <p className="mb-6 max-w-sm text-center">Por favor, acesse o portal administrativo para criar seu primeiro cliente.</p>
        <Link href="/admin" className="btn btn-primary rounded-full px-6">
          Ir para Admin Portal
        </Link>
      </div>
    );
  }

  const activeClient = client!;

  return (
    <div className="min-h-screen bg-[#070b13] flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-slate-950/80 border-r border-white/5 p-6 flex flex-col justify-between z-10">
        <div>
          {/* Logo & Brand Selector */}
          <div className="mb-8 pb-6 border-b border-white/5">
            <label className="form-label mb-2 block">Selecionar Cliente</label>
            <select
              value={activeClient.id}
              onChange={handleClientChange}
              className="form-select bg-slate-900 border-white/10 text-xs py-2"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Nav Links */}
          <nav className="flex flex-col gap-1.5">
            <Link 
              href={`/dashboard?clientId=${activeClient.id}`} 
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-semibold"
            >
              <Activity size={18} /> Visão Geral
            </Link>
            <Link 
              href={`/dashboard/posts?clientId=${activeClient.id}`} 
              className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-all text-sm"
            >
              <Image size={18} /> Geração de Posts
            </Link>
            <Link 
              href={`/dashboard/settings?clientId=${activeClient.id}`} 
              className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-all text-sm"
            >
              <Settings size={18} /> Configurações
            </Link>
          </nav>
        </div>

        {/* User profile / Footer */}
        <div className="pt-6 border-t border-white/5 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <User size={14} />
            <span>PME Dashboard</span>
          </div>
          <Link href="/admin" className="hover:text-indigo-400 font-semibold">
            Admin
          </Link>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-grow p-6 md:p-10 z-10 overflow-y-auto max-w-6xl">
        {/* Welcome Banner */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{activeClient.name}</h1>
            <p className="text-gray-400 text-sm">Dashboard de Automação de Marketing e Conversão.</p>
          </div>
          <a 
            href={`/lp/${activeClient.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary text-xs rounded-full px-5 py-2 flex items-center gap-2"
          >
            Ver Landing Page <ChevronRight size={14} />
          </a>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
          <div className="glass-panel p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Calendar size={22} />
            </div>
            <div>
              <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Agendamentos</span>
              <h3 className="text-2xl font-black">{appointments.length}</h3>
            </div>
          </div>
          <div className="glass-panel p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <MessageSquare size={22} />
            </div>
            <div>
              <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Leads via WhatsApp</span>
              <h3 className="text-2xl font-black">{chatSessions.length}</h3>
            </div>
          </div>
          <div className="glass-panel p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Integração Agenda</span>
              <h3 className="text-xs font-semibold text-emerald-400 mt-1">Conectada</h3>
            </div>
          </div>
        </div>

        {/* Main Panel Content (Grid) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Column 1: Appointments List */}
          <div className="glass-panel">
            <div className="p-5 border-b border-white/5 flex items-center gap-2">
              <Calendar size={16} className="text-indigo-400" />
              <h3 className="font-bold text-sm text-gray-300">Próximos Agendamentos</h3>
            </div>

            {appointments.length === 0 ? (
              <div className="p-12 text-center text-gray-500 text-sm">
                Nenhum agendamento realizado até o momento.
              </div>
            ) : (
              <div className="flex flex-col">
                {appointments.map((app) => (
                  <div 
                    key={app.id}
                    className="p-5 border-b border-white/5 last:border-b-0 flex justify-between items-center hover:bg-white/5 transition-colors"
                  >
                    <div>
                      <h4 className="font-bold text-sm text-gray-200">{app.lead_name}</h4>
                      <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                        <span className="flex items-center gap-1"><Phone size={12} /> {app.lead_phone}</span>
                        <span className="flex items-center gap-1"><Clock size={12} /> {new Date(app.start_time).toLocaleDateString('pt-BR')} às {new Date(app.start_time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                    <span className="badge badge-success text-[10px]">Confirmado</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Column 2: Live Chat Monitoring */}
          <div className="glass-panel flex flex-col">
            <div className="p-5 border-b border-white/5 flex items-center gap-2">
              <MessageSquare size={16} className="text-sky-400" />
              <h3 className="font-bold text-sm text-gray-300">Monitoramento de Chats (WhatsApp)</h3>
            </div>

            {chatSessions.length === 0 ? (
              <div className="p-12 text-center text-gray-500 text-sm flex-grow">
                Nenhuma conversa iniciada. Envie uma mensagem pelo WhatsApp ou simule um contato.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-5 flex-grow min-h-[300px]">
                {/* Leads List */}
                <div className="md:col-span-2 border-r border-white/5 overflow-y-auto max-h-[350px]">
                  {chatSessions.map((sess) => (
                    <button
                      key={sess.id}
                      onClick={() => setActiveSession(sess)}
                      className={`w-full text-left p-3.5 border-b border-white/5 hover:bg-white/5 flex flex-col gap-1 transition-colors ${activeSession?.id === sess.id ? 'bg-white/5 border-r-2 border-r-indigo-500' : ''}`}
                    >
                      <span className="font-bold text-xs text-gray-200">{sess.state?.leadName || 'Contato'}</span>
                      <span className="text-[10px] text-gray-500 font-mono">{sess.lead_phone}</span>
                      <span className={`badge py-0.5 px-1.5 text-[9px] self-start mt-1 ${sess.state?.status === 'completed' ? 'badge-success' : sess.state?.status === 'escalated' ? 'badge-danger' : 'badge-info'}`}>
                        {sess.state?.status}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Conversation Log View */}
                <div className="md:col-span-3 p-4 flex flex-col justify-between bg-black/10 max-h-[350px]">
                  {activeSession ? (
                    <div className="flex flex-col h-full justify-between">
                      <div className="overflow-y-auto flex flex-col gap-3 pr-2 mb-4 max-h-[250px]">
                        {activeSession.history && activeSession.history.length > 0 ? (
                          activeSession.history.map((msg, idx) => (
                            <div 
                              key={idx}
                              className={`max-w-[85%] rounded-xl p-2.5 text-xs ${msg.role === 'user' ? 'bg-indigo-600 self-end text-white' : 'bg-slate-800 self-start text-gray-200'}`}
                            >
                              <p className="font-semibold text-[10px] mb-0.5 opacity-50">{msg.role === 'user' ? 'Lead' : 'Bot'}</p>
                              <p>{msg.text}</p>
                            </div>
                          ))
                        ) : (
                          <p className="text-center text-xs text-gray-500 mt-10">Histórico de conversa vazio.</p>
                        )}
                      </div>
                      <div className="text-[10px] text-gray-500 border-t border-white/5 pt-2 flex items-center gap-1.5">
                        <Clock size={10} /> Atualizado: {new Date(activeSession.updated_at).toLocaleTimeString('pt-BR')}
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center text-center text-xs text-gray-500">
                      Selecione um lead ao lado para visualizar a conversa do bot de IA em tempo real.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#070b13] flex items-center justify-center text-gray-500">
        Carregando...
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
