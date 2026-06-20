'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { 
  Settings, Activity, Image, User, CheckCircle, 
  AlertCircle, MessageSquare, Calendar, Shield, Save
} from 'lucide-react';

interface Client {
  id: string;
  name: string;
  slug: string;
  active_tier: string;
  google_calendar_id: string;
  brand_description: string;
  brand_identity: any;
}

function SettingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [calendarId, setCalendarId] = useState('');
  const [saving, setSaving] = useState(false);

  // WhatsApp connection state simulation
  const [waConnected, setWaConnected] = useState(false);
  const [showQrCode, setShowQrCode] = useState(false);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    loadClientsAndSelectActive();
  }, [clientId]);

  const loadClientsAndSelectActive = async () => {
    setLoading(true);
    try {
      const { data: allClients, error: clientsErr } = await supabase
        .from('clients')
        .select('*')
        .order('name');
      
      if (clientsErr) throw clientsErr;
      setClients(allClients || []);

      if (allClients && allClients.length > 0) {
        let active = allClients[0];
        if (clientId) {
          const found = allClients.find(c => c.id === clientId);
          if (found) active = found;
        }
        setClient(active);
        
        // Populate form
        setName(active.name);
        setDescription(active.brand_description || '');
        setCalendarId(active.google_calendar_id || '');
      }
    } catch (err) {
      console.error('Error loading settings client list:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('clients')
        .update({
          name,
          brand_description: description,
          google_calendar_id: calendarId || null,
        })
        .eq('id', client.id);

      if (error) throw error;
      alert('Configurações salvas com sucesso!');
      
      // Update local state
      setClient({
        ...client,
        name,
        brand_description: description,
        google_calendar_id: calendarId,
      });
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  const simulateQrScan = () => {
    setConnecting(true);
    setTimeout(() => {
      setConnecting(false);
      setShowQrCode(false);
      setWaConnected(true);
      alert('WhatsApp conectado com sucesso via Evolution API!');
    }, 2000);
  };

  const handleClientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    router.push(`/dashboard/settings?clientId=${id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b13] flex items-center justify-center text-gray-500 gap-3">
        <Activity className="animate-spin text-indigo-500" size={24} />
        <span>Carregando configurações...</span>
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
              className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-all text-sm"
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
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-semibold"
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
      <main className="flex-grow p-6 md:p-10 z-10 overflow-y-auto max-w-4xl">
        <h1 className="text-3xl font-extrabold tracking-tight mb-8">Configurações de Integrações</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          
          {/* Left Column: Brand Profiles & Calendar Form */}
          <div className="glass-card">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <Shield size={18} className="text-indigo-400" /> Perfil da Empresa
            </h3>
            
            <form onSubmit={handleUpdateSettings} className="flex flex-col gap-5">
              <div className="form-group">
                <label className="form-label">Nome de Negócio</label>
                <input 
                  type="text" 
                  required 
                  value={name} 
                  onChange={e => setName(e.target.value)}
                  className="form-input" 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Google Calendar ID</label>
                <input 
                  type="text" 
                  value={calendarId} 
                  onChange={e => setCalendarId(e.target.value)}
                  placeholder="ex: clinica-calendar@group.calendar.google.com"
                  className="form-input" 
                />
                <span className="text-[10px] text-gray-500 leading-normal">
                  Insira o ID da sua agenda do Google. Certifique-se de compartilhar acesso de edição com o e-mail da Service Account configurado na agência.
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Regras e Descrição de Marca (para a IA)</label>
                <textarea 
                  rows={6}
                  value={description} 
                  onChange={e => setDescription(e.target.value)}
                  className="form-textarea" 
                />
              </div>

              <button 
                type="submit" 
                disabled={saving}
                className="btn btn-primary py-3 text-xs flex items-center justify-center gap-2 rounded-xl mt-2"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                <Save size={14} /> {saving ? 'Salvando...' : 'Salvar Configurações'}
              </button>
            </form>
          </div>

          {/* Right Column: API Connections */}
          <div className="flex flex-col gap-8">
            
            {/* WhatsApp API Connection Simulator */}
            <div className="glass-card">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <MessageSquare size={18} className="text-emerald-400" /> Integração Evolution API
              </h3>
              <p className="text-xs text-gray-400 mb-6 leading-relaxed">
                Conecte seu WhatsApp Business via QR Code para ativar o bot conversacional de agendamento automático.
              </p>

              {waConnected ? (
                <div className="bg-emerald-500/10 border border-emerald-500/20 p-5 rounded-xl flex items-center gap-4 text-emerald-400 animate-fade-in">
                  <CheckCircle size={32} />
                  <div>
                    <h4 className="font-bold text-sm">WhatsApp Conectado</h4>
                    <p className="text-xs text-gray-400 mt-0.5">Instância: <span className="font-mono">evo_{activeClient.slug}</span></p>
                  </div>
                </div>
              ) : showQrCode ? (
                <div className="flex flex-col items-center p-6 bg-black/30 border border-white/5 rounded-xl text-center gap-4 animate-fade-in">
                  {/* Simulated QR Code using CSS */}
                  <div className="w-48 h-48 bg-white p-3 rounded-lg flex flex-wrap gap-0.5 items-center justify-center">
                    {/* Visual pattern representing QR */}
                    {[...Array(64)].map((_, i) => (
                      <div 
                        key={i} 
                        className={`w-5 h-5 ${
                          i % 7 === 0 || i % 9 === 0 || (i > 15 && i < 22) || i > 54 
                            ? 'bg-black' 
                            : 'bg-white'
                        }`} 
                      />
                    ))}
                  </div>
                  <p className="text-xs text-gray-400">Escaneie o QR Code acima no seu WhatsApp (Aparelhos Conectados)</p>
                  
                  <button 
                    onClick={simulateQrScan}
                    disabled={connecting}
                    className="btn btn-primary text-xs w-full py-2.5 rounded-full"
                    style={{ backgroundColor: 'var(--primary)' }}
                  >
                    {connecting ? 'Confirmando Conexão...' : 'Confirmar Leitura'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-4 text-center items-center py-6 bg-white/5 rounded-xl border border-white/5">
                  <AlertCircle size={30} className="text-amber-500" />
                  <p className="text-xs text-gray-400 max-w-xs">Sua conta do WhatsApp ainda não está conectada a Evolution API.</p>
                  <button 
                    onClick={() => setShowQrCode(true)}
                    className="btn btn-glass text-xs px-6 py-2.5 rounded-full"
                  >
                    Conectar WhatsApp (QR Code)
                  </button>
                </div>
              )}
            </div>

            {/* Google Calendar Service Account */}
            <div className="glass-card">
              <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
                <Calendar size={18} className="text-sky-400" /> Conta de Serviço Google
              </h3>
              <p className="text-xs text-gray-400 leading-relaxed mb-4">
                Todos os agendamentos são inseridos através da conta de serviço centralizada da agência. Você só precisa autorizar o seguinte e-mail nas configurações de compartilhamento do seu Google Calendar:
              </p>
              <div className="bg-black/40 border border-white/5 p-3 rounded-xl font-mono text-xs text-center select-all cursor-pointer">
                {process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || 'agency-service-account@serviceaccount.iam.gserviceaccount.com'}
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#070b13] flex items-center justify-center text-gray-500">
        Carregando...
      </div>
    }>
      <SettingsContent />
    </Suspense>
  );
}
