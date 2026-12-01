'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Play,
  Pause,
  XCircle,
  CheckCircle2,
  AlertCircle,
  Clock,
  Radio,
  FileSpreadsheet,
  Users,
  Send,
  RefreshCw,
  Zap,
  ShieldCheck,
} from 'lucide-react';
import { interpolateTemplate, extractTemplateVariables } from '@/lib/broadcast-templates';
import { authenticatedFetch } from '@/lib/auth';

interface ParsedContact {
  phone: string;
  name?: string;
  [key: string]: string | undefined;
}

interface Campaign {
  id: string;
  name: string;
  status: 'draft' | 'scheduled' | 'processing' | 'completed' | 'failed' | 'paused' | 'simulated';
  template_text: string;
  total_contacts: number;
  sent_count: number;
  failed_count: number;
  delay_seconds: number;
  created_at: string;
}

interface WinbackLead {
  sessionId: string;
  leadPhone: string;
  leadName: string;
  channel?: string;
  lastMessageAt?: string;
  status: string;
  winbackStatus: string;
}

export default function CampaignsPage() {
  const searchParams = useSearchParams();
  const clientId = searchParams.get('clientId');

  const [activeTab, setActiveTab] = useState<'create' | 'active' | 'history' | 'winback'>('create');
  
  // Winback State
  const [winbackLeads, setWinbackLeads] = useState<WinbackLead[]>([]);
  const [winbackLoading, setWinbackLoading] = useState(false);
  const [winbackSubmitting, setWinbackSubmitting] = useState(false);
  const [selectedWinbackIds, setSelectedWinbackIds] = useState<string[]>([]);
  const [winbackFeedback, setWinbackFeedback] = useState<string | null>(null);
  
  // Form State
  const [campaignName, setCampaignName] = useState('');
  const [templateText, setTemplateText] = useState('Olá {{name}}, temos uma condição especial para você hoje!');
  const [delaySeconds, setDelaySeconds] = useState<number>(3);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedContacts, setParsedContacts] = useState<ParsedContact[]>([]);
  const [csvColumns, setCsvColumns] = useState<string[]>([]);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active / History State
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Fetch campaigns from backend
  const fetchCampaigns = useCallback(async () => {
    if (!clientId) {
      setCampaigns([]);
      setLoadingCampaigns(false);
      return;
    }

    try {
      setLoadingCampaigns(true);
      // The API derives the tenant from the authenticated session. The query
      // parameter is intentionally not sent as an authority hint.
      const res = await authenticatedFetch('/api/broadcast/dispatch');
      if (res.ok) {
        const data = await res.json();
        setCampaigns(data.campaigns || []);
      }
    } catch (err) {
      console.error('Erro ao buscar campanhas:', err);
    } finally {
      setLoadingCampaigns(false);
    }
  }, [clientId]);

  const fetchWinbackLeads = useCallback(async () => {
    if (!clientId) {
      setWinbackLeads([]);
      return;
    }
    try {
      setWinbackLoading(true);
      const res = await authenticatedFetch('/api/campaigns/winback');
      if (res.ok) {
        const json = await res.json();
        setWinbackLeads((json.eligibleLeads || []) as WinbackLead[]);
      }
    } catch (err) {
      console.error('Erro ao buscar leads elegíveis para Winback:', err);
    } finally {
      setWinbackLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchCampaigns();
    });
    if (activeTab !== 'active') return;
    const interval = setInterval(() => {
      fetchCampaigns();
    }, 4000);
    return () => clearInterval(interval);
  }, [fetchCampaigns, activeTab]);

  useEffect(() => {
    if (activeTab === 'winback') {
      void Promise.resolve().then(() => fetchWinbackLeads());
    }
  }, [activeTab, fetchWinbackLeads]);

  const handleDispatchWinback = async (sessionIds: string[]) => {
    if (winbackSubmitting || sessionIds.length === 0) return;
    setWinbackSubmitting(true);
    setWinbackFeedback(null);
    try {
      const res = await authenticatedFetch('/api/campaigns/winback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionIds }),
      });
      const json = await res.json();
      if (!res.ok) {
        setWinbackFeedback(json.error || 'Falha ao disparar campanha de Winback.');
        return;
      }
      setWinbackFeedback(
        `Winback processado: ${json.dispatchedCount ?? 0} entregues, ${json.simulatedCount ?? 0} simulados, ${json.skippedCount ?? 0} ignorados.`,
      );
      setSelectedWinbackIds([]);
      await fetchWinbackLeads();
    } catch {
      setWinbackFeedback('Erro de rede ao disparar Winback.');
    } finally {
      setWinbackSubmitting(false);
    }
  };

  // CSV Reader
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file);
    setCsvError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) {
          setCsvError('O arquivo CSV está vazio.');
          return;
        }

        const lines = text.split(/\r\n|\n/).filter((line) => line.trim().length > 0);
        if (lines.length < 2) {
          setCsvError('O CSV deve conter um cabeçalho e pelo menos 1 linha de contatos.');
          return;
        }

        const delimiter = lines[0].includes(';') ? ';' : ',';
        const headers = lines[0].split(delimiter).map((h) => h.trim().toLowerCase().replace(/^["']|["']$/g, ''));

        const phoneIdx = headers.findIndex((h) => h === 'phone' || h === 'telefone' || h === 'whatsapp' || h === 'celular');
        if (phoneIdx === -1) {
          setCsvError('Coluna de telefone não encontrada. O CSV precisa ter a coluna "phone" ou "telefone".');
          return;
        }

        setCsvColumns(headers);

        const contacts: ParsedContact[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(delimiter).map((c) => c.trim().replace(/^["']|["']$/g, ''));
          if (cols.length === headers.length || cols[phoneIdx]) {
            const contact: ParsedContact = {
              phone: cols[phoneIdx] || '',
            };
            headers.forEach((h, idx) => {
              if (cols[idx] !== undefined) {
                contact[h] = cols[idx];
              }
            });
            if (contact.phone) {
              contacts.push(contact);
            }
          }
        }

        if (contacts.length === 0) {
          setCsvError('Nenhum número de telefone válido encontrado no CSV.');
          return;
        }

        setParsedContacts(contacts);
      } catch (err) {
        console.error('Erro ao ler CSV:', err);
        setCsvError('Falha ao ler arquivo CSV. Verifique a formatação do arquivo.');
      }
    };

    reader.readAsText(file);
  };

  // Insert variable tag into template
  const insertVariable = (varName: string) => {
    setTemplateText((prev) => `${prev} {{${varName}}}`);
  };

  // Preview interpolation for 1st contact
  const sampleContact = parsedContacts[0] || { name: 'Maria Silva', custom_var_1: 'VIP2026' };
  const interpolatedPreview = interpolateTemplate(templateText, sampleContact);
  const detectedVars = extractTemplateVariables(templateText);

  // Submit and start campaign
  const handleStartCampaign = async () => {
    if (!campaignName.trim()) {
      alert('Por favor, informe o nome da campanha.');
      return;
    }
    if (!templateText.trim()) {
      alert('Por favor, insira a mensagem do template.');
      return;
    }
    if (parsedContacts.length === 0) {
      alert('Por favor, faça upload de uma lista de contatos CSV válida.');
      return;
    }

    try {
      setIsSubmitting(true);

      // Step 1: Create campaign
      const createRes = await authenticatedFetch('/api/broadcast/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          name: campaignName,
          templateText,
          delaySeconds,
          contacts: parsedContacts,
        }),
      });

      const createData = await createRes.json();
      if (!createRes.ok || !createData.success) {
        throw new Error(createData.error || 'Falha ao criar campanha.');
      }

      const newCampaignId = createData.campaign.id;

      // Step 2: Trigger dispatch
      const dispatchRes = await authenticatedFetch('/api/broadcast/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'dispatch',
          campaignId: newCampaignId,
        }),
      });

      const dispatchData = await dispatchRes.json();
      if (!dispatchRes.ok || !dispatchData.success) {
        throw new Error(dispatchData.error || dispatchData.message || 'Falha ao processar a campanha.');
      }

      const userMessage = dispatchData.status === 'simulated'
        ? 'Campanha processada em simulação local; nenhuma mensagem foi enviada.'
        : dispatchData.status === 'delivered'
          ? 'Campanha processada; entregas registradas pelo provedor.'
          : 'Campanha criada; nenhum envio foi confirmado neste lote.';
      alert(userMessage);
      setCampaignName('');
      setParsedContacts([]);
      setCsvFile(null);
      fetchCampaigns();
      setActiveTab('active');
    } catch (err: unknown) {
      alert(`Erro ao iniciar campanha: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Actions for active campaigns (pause, resume, cancel)
  const handleCampaignAction = async (campaignId: string, action: 'pause' | 'resume' | 'cancel') => {
    try {
      setActionLoading(campaignId);
      const res = await authenticatedFetch('/api/broadcast/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, campaignId }),
      });

      if (res.ok) {
        fetchCampaigns();
      }
    } catch (err) {
      console.error('Erro na ação da campanha:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const activeCampaigns = campaigns.filter((c) => c.status === 'processing' || c.status === 'paused' || c.status === 'scheduled');
  const historyCampaigns = campaigns.filter((c) => c.status === 'completed' || c.status === 'failed' || c.status === 'draft' || c.status === 'simulated');

  return (
    <div className="w-full min-w-0 overflow-x-hidden p-4 md:p-8 space-y-8 font-sans text-zinc-900 dark:text-zinc-100 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 dark:border-white/10 pb-6">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-12 h-12 shrink-0 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-xl shadow-emerald-500/10">
            <Radio className="w-6 h-6 animate-pulse" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl md:text-3xl font-extrabold font-syne tracking-tight text-zinc-900 dark:text-white flex flex-wrap items-center gap-2 md:gap-3">
              Transmissões & Disparos em Massa
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 font-mono font-bold">
                Pacing configurável
              </span>
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-mono">
              Campanhas em rascunho com intervalo configurável; envio depende do provedor e do estado de entrega registrado.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchCampaigns}
          className="min-h-[44px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 border border-zinc-200 dark:border-white/10 text-xs font-bold text-zinc-700 dark:text-zinc-300 transition-all shadow-sm cursor-pointer"
          aria-label="Atualizar dados das campanhas"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingCampaigns ? 'animate-spin' : ''}`} />
          Atualizar Dados
        </button>
      </div>

      {/* Tabs Bar */}
      <div className="w-full max-w-2xl flex items-center gap-2 p-1.5 rounded-2xl bg-zinc-100 dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 overflow-x-auto no-scrollbar shadow-sm" role="tablist" aria-label="Visualizações de campanhas">
        <button
          id="tab-new-campaign"
          type="button"
          role="tab"
          aria-selected={activeTab === 'create'}
          onClick={() => setActiveTab('create')}
          className={`flex-1 min-w-[120px] min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold font-syne transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'create'
              ? 'bg-white dark:bg-gradient-to-r dark:from-emerald-500/20 dark:to-violet-500/10 border border-emerald-500/40 text-zinc-900 dark:text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border border-transparent'
          }`}
        >
          <Send className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          Nova Campanha
        </button>
        <button
          id="tab-active-campaigns"
          type="button"
          role="tab"
          aria-selected={activeTab === 'active'}
          onClick={() => setActiveTab('active')}
          className={`flex-1 min-w-[130px] min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold font-syne transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'active'
              ? 'bg-white dark:bg-gradient-to-r dark:from-emerald-500/20 dark:to-violet-500/10 border border-emerald-500/40 text-zinc-900 dark:text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border border-transparent'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          Ativas ({activeCampaigns.length})
        </button>
        <button
          id="tab-history"
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          onClick={() => setActiveTab('history')}
          className={`flex-1 min-w-[110px] min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold font-syne transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'history'
              ? 'bg-white dark:bg-gradient-to-r dark:from-emerald-500/20 dark:to-violet-500/10 border border-emerald-500/40 text-zinc-900 dark:text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border border-transparent'
          }`}
        >
          <Clock className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
          Histórico ({historyCampaigns.length})
        </button>
        <button
          id="tab-winback"
          type="button"
          role="tab"
          aria-selected={activeTab === 'winback'}
          onClick={() => setActiveTab('winback')}
          className={`flex-1 min-w-[125px] min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold font-syne transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'winback'
              ? 'bg-white dark:bg-gradient-to-r dark:from-emerald-500/20 dark:to-violet-500/10 border border-emerald-500/40 text-zinc-900 dark:text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border border-transparent'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          Winback ({winbackLeads.length})
        </button>
      </div>

      {/* TAB 1: NOVA CAMPANHA */}
      {activeTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form Side */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Basic Details */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm space-y-4">
              <h2 className="text-base font-bold font-syne text-zinc-900 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-mono font-bold">1</span>
                Identificação & Nome da Campanha
              </h2>
              <div>
                <label htmlFor="campaign-name-input" className="text-xs font-mono text-zinc-700 dark:text-zinc-400 uppercase tracking-wider block mb-1.5 font-bold">
                  Nome da Campanha
                </label>
                <input
                  id="campaign-name-input"
                  name="campaign_name"
                  type="text"
                  placeholder="Ex: Disparo Clientes VIP - Oferta Julho"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500 transition-all font-sans"
                />
              </div>
            </div>

            {/* Step 2: Upload CSV */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm space-y-4">
              <h2 className="text-base font-bold font-syne text-zinc-900 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-mono font-bold">2</span>
                Importação da Lista de Contatos (CSV)
              </h2>

              <div className="border-2 border-dashed border-zinc-200 dark:border-white/10 hover:border-emerald-500/40 rounded-2xl p-6 text-center transition-all bg-zinc-50/50 dark:bg-zinc-950/40">
                <input
                  id="csv-file-input"
                  name="contacts_csv"
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label htmlFor="csv-file-input" className="cursor-pointer space-y-3 block">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/20">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline block">
                      {csvFile ? csvFile.name : 'Clique para selecionar o arquivo .CSV'}
                    </span>
                    <span className="text-[11px] text-zinc-500 block mt-1">
                      O arquivo precisa conter a coluna &quot;phone&quot; ou &quot;telefone&quot; e colunas adicionais para interpolação.
                    </span>
                  </div>
                </label>
              </div>

              {csvError && (
                <div id="csv-error-alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{csvError}</span>
                </div>
              )}

              {parsedContacts.length > 0 && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Lista Importada com Sucesso
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-800 dark:text-white bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                      {parsedContacts.length} contatos
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">Variáveis detectadas:</span>
                    {csvColumns.map((col) => (
                      <span key={col} className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20">
                        {col}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Step 3: Message Template & Variables */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm space-y-4">
              <h2 className="text-base font-bold font-syne text-zinc-900 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-mono font-bold">3</span>
                Editor de Mensagem & Variáveis Dinâmicas
              </h2>

              {/* Variable Buttons */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 block">Clique para inserir variável no texto:</span>
                <div className="flex flex-wrap gap-2">
                  {['name', 'phone', ...csvColumns.filter((c) => c !== 'name' && c !== 'phone')].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => insertVariable(v)}
                      className="px-3 py-2 min-h-[36px] rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-zinc-200 dark:border-white/10 hover:border-emerald-500/40 text-xs font-mono transition-all cursor-pointer shadow-sm"
                    >
                      +{`{{${v}}}`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <textarea
                  id="template-text-input"
                  name="template_text"
                  rows={4}
                  value={templateText}
                  onChange={(e) => setTemplateText(e.target.value)}
                  placeholder="Escreva a mensagem aqui. Ex: Olá {{name}}, seu produto está pronto!"
                  className="w-full p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500 transition-all font-sans"
                />
                <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono mt-1">
                  <span>{templateText.length} caracteres</span>
                  <span>{detectedVars.length} variáveis utilizadas</span>
                </div>
              </div>
            </div>

            {/* Step 4: pacing selector */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm space-y-4">
              <h2 className="text-base font-bold font-syne text-zinc-900 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-mono font-bold">4</span>
                Intervalo entre tentativas de envio
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setDelaySeconds(5)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    delaySeconds === 5
                      ? 'bg-emerald-500/10 border-emerald-500 text-zinc-900 dark:text-white shadow-sm'
                      : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold font-syne text-emerald-700 dark:text-emerald-400">Conservador</span>
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <span className="text-sm font-bold block text-zinc-900 dark:text-white">5 segundos</span>
                  <span className="text-[10px] text-zinc-500 block mt-1">Recomendado para listas frias e novos números.</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDelaySeconds(3)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    delaySeconds === 3
                      ? 'bg-emerald-500/10 border-emerald-500 text-zinc-900 dark:text-white shadow-sm'
                      : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold font-syne text-emerald-700 dark:text-emerald-400">Normal</span>
                    <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <span className="text-sm font-bold block text-zinc-900 dark:text-white">3 segundos</span>
                  <span className="text-[10px] text-zinc-500 block mt-1">Balanço ideal entre velocidade e proteção antispam.</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDelaySeconds(2)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    delaySeconds === 2
                      ? 'bg-emerald-500/10 border-emerald-500 text-zinc-900 dark:text-white shadow-sm'
                      : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold font-syne text-amber-700 dark:text-amber-400">Rápido</span>
                    <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <span className="text-sm font-bold block text-zinc-900 dark:text-white">2 segundos</span>
                  <span className="text-[10px] text-zinc-500 block mt-1">Ideal para listas de opt-in recente e clientes ativos.</span>
                </button>
              </div>

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 text-[11px] text-zinc-600 dark:text-zinc-400 font-mono flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  O runtime aplica uma <strong>variação local de ±1s</strong> ao intervalo. Isso reduz rajadas, mas não garante entrega nem evita bloqueios do provedor.
                </span>
              </div>
            </div>

            {/* Launch Button */}
            <button
              id="start-campaign-button"
              onClick={handleStartCampaign}
              disabled={isSubmitting || parsedContacts.length === 0}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-syne font-extrabold text-sm tracking-wide shadow-xl shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Iniciando Transmissão...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Iniciar Disparos em Massa ({parsedContacts.length} contatos)
                </>
              )}
            </button>
          </div>

          {/* Right Live Preview Box */}
          <div className="lg:col-span-5 space-y-6">
            <div className="sticky top-24 p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-white/10 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold font-mono text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                  <Radio className="w-4 h-4" /> Prévia do WhatsApp (Contato 1)
                </h3>
                <span className="text-[10px] font-mono text-zinc-500">Live Render</span>
              </div>

              {/* Simulated WhatsApp Chat Bubble */}
              <div className="p-4 rounded-2xl bg-[#0b141a] border border-zinc-800 space-y-3 min-h-[160px] flex flex-col justify-between shadow-inner">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 border-b border-white/5 pb-2">
                    <span className="font-bold text-white">{sampleContact.name || 'Contato Exemplo'}</span>
                    <span className="font-mono text-emerald-400">{sampleContact.phone || '+55 11 99999-0000'}</span>
                  </div>
                  <p className="text-xs text-zinc-200 pt-2 whitespace-pre-wrap leading-relaxed">
                    {interpolatedPreview || 'Digite a mensagem para visualizar...'}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-1 text-[10px] font-mono text-zinc-500">
                  <span>14:30</span>
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                </div>
              </div>

              {/* Summary Specs */}
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 space-y-2 text-xs font-mono">
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Total de Contatos:</span>
                  <span className="text-zinc-900 dark:text-white font-bold">{parsedContacts.length}</span>
                </div>
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Intervalo Selecionado:</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">{delaySeconds}s (variação local ±1s)</span>
                </div>
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Tempo Estimado:</span>
                  <span className="text-zinc-900 dark:text-white font-bold">
                    {Math.ceil((parsedContacts.length * delaySeconds) / 60)} min
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CAMPANHAS ATIVAS */}
      {activeTab === 'active' && (
        <div className="space-y-6">
          {activeCampaigns.length === 0 ? (
            <div className="p-12 rounded-2xl bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-white/10 text-center space-y-3 shadow-sm">
              <Users className="w-10 h-10 text-zinc-400 dark:text-zinc-600 mx-auto" />
              <h3 className="text-base font-bold font-syne text-zinc-900 dark:text-white">Nenhuma campanha em execução no momento</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Crie uma nova campanha na tab &quot;Nova Campanha&quot; para disparar mensagens.</p>
            </div>
          ) : (
            activeCampaigns.map((c) => {
              const progressPct = c.total_contacts > 0 ? Math.round(((c.sent_count + c.failed_count) / c.total_contacts) * 100) : 0;
              return (
                <div key={c.id} className="p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-white/10 shadow-sm space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3">
                        <h3 className="text-lg font-bold font-syne text-zinc-900 dark:text-white">{c.name}</h3>
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-bold uppercase ${
                            c.status === 'processing'
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 animate-pulse'
                              : 'bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {c.status === 'processing' ? 'Em Envio' : 'Pausada'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-1">
                        Criada em {new Date(c.created_at).toLocaleString('pt-BR')} • Pacing: {c.delay_seconds}s
                      </p>
                    </div>

                    {/* Action Controls */}
                    <div className="flex items-center gap-2">
                      {c.status === 'processing' ? (
                        <button
                          onClick={() => handleCampaignAction(c.id, 'pause')}
                          disabled={actionLoading === c.id}
                          className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs font-bold font-syne transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Pause className="w-3.5 h-3.5" /> Pausar
                        </button>
                      ) : (
                        <button
                          onClick={() => handleCampaignAction(c.id, 'resume')}
                          disabled={actionLoading === c.id}
                          className="px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-bold font-syne transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" /> Retomar
                        </button>
                      )}
                      <button
                        onClick={() => handleCampaignAction(c.id, 'cancel')}
                        disabled={actionLoading === c.id}
                        className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-700 dark:text-rose-400 text-xs font-bold font-syne transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancelar
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-zinc-500 dark:text-zinc-400">Progresso do Envio</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">{progressPct}%</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 overflow-hidden p-0.5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5">
                      <span className="text-[10px] font-mono text-zinc-500 block">Total</span>
                      <span className="text-base font-bold text-zinc-900 dark:text-white font-mono">{c.total_contacts}</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-emerald-500/20">
                      <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 block">Enviados</span>
                      <span className="text-base font-bold text-emerald-700 dark:text-emerald-400 font-mono">{c.sent_count}</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-rose-500/20">
                      <span className="text-[10px] font-mono text-rose-700 dark:text-rose-400 block">Falhas / DLQ</span>
                      <span className="text-base font-bold text-rose-700 dark:text-rose-400 font-mono">{c.failed_count}</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5">
                      <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 block">Restantes</span>
                      <span className="text-base font-bold text-amber-700 dark:text-amber-400 font-mono">
                        {Math.max(0, c.total_contacts - (c.sent_count + c.failed_count))}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: HISTÓRICO */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 font-mono uppercase text-[10px]">
                  <th className="pb-3">Campanha</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-center">Total</th>
                  <th className="pb-3 text-center">Enviados</th>
                  <th className="pb-3 text-center">Falhas</th>
                  <th className="pb-3">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-white/5">
                {historyCampaigns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-zinc-500 dark:text-zinc-400">
                      Nenhuma campanha processada no histórico.
                    </td>
                  </tr>
                ) : (
                  historyCampaigns.map((c) => (
                    <tr key={c.id} className="hover:bg-zinc-50 dark:hover:bg-white/5 transition-all">
                      <td className="py-3.5 font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                        {c.name}
                      </td>
                      <td className="py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                            c.status === 'completed'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                              : c.status === 'simulated'
                                ? 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border border-sky-500/30'
                              : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-center font-mono font-bold text-zinc-900 dark:text-white">{c.total_contacts}</td>
                      <td className="py-3.5 text-center font-mono text-emerald-700 dark:text-emerald-400 font-bold">{c.sent_count}</td>
                      <td className="py-3.5 text-center font-mono text-rose-700 dark:text-rose-400 font-bold">{c.failed_count}</td>
                      <td className="py-3.5 text-zinc-500 dark:text-zinc-400 font-mono text-[11px]">
                        {new Date(c.created_at).toLocaleString('pt-BR')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: WINBACK (>14 dias inativos) */}
      {activeTab === 'winback' && (
        <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/10 shadow-sm space-y-4" data-testid="winback-panel">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold font-syne text-zinc-900 dark:text-white">
                Reativação de Leads (Winback &gt; 14 dias)
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Exibe apenas leads sem opt-out e sem agendamento ativo. Disparo manual com proteção por idempotência.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleDispatchWinback(
                  selectedWinbackIds.length > 0
                    ? selectedWinbackIds
                    : winbackLeads.map((l) => l.sessionId),
                )
              }
              disabled={winbackSubmitting || winbackLeads.length === 0}
              className="btn-gold min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold font-outfit uppercase tracking-wider disabled:opacity-50 cursor-pointer"
            >
              {winbackSubmitting
                ? 'Enviando Winback...'
                : selectedWinbackIds.length > 0
                ? `Enviar para selecionados (${selectedWinbackIds.length})`
                : `Disparar Winback (${winbackLeads.length})`}
            </button>
          </div>

          {winbackFeedback && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-700 dark:text-emerald-300">
              {winbackFeedback}
            </div>
          )}

          {winbackLoading ? (
            <p className="text-xs font-mono text-zinc-500">Consultando leads elegíveis...</p>
          ) : winbackLeads.length === 0 ? (
            <p className="text-xs font-mono text-zinc-500 py-4">Nenhum lead elegível para winback neste momento.</p>
          ) : (
            <div className="space-y-2">
              {winbackLeads.map((lead) => {
                const checked = selectedWinbackIds.includes(lead.sessionId);
                return (
                  <label
                    key={lead.sessionId}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedWinbackIds((prev) => [...prev, lead.sessionId]);
                          } else {
                            setSelectedWinbackIds((prev) => prev.filter((id) => id !== lead.sessionId));
                          }
                        }}
                        className="h-4 w-4 accent-emerald-600"
                      />
                      <div className="text-xs">
                        <div className="font-bold text-zinc-900 dark:text-white">{lead.leadName}</div>
                        <div className="font-mono text-zinc-500">{lead.leadPhone} · {lead.status}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-zinc-500">
                      {lead.lastMessageAt ? new Date(lead.lastMessageAt).toLocaleDateString('pt-BR') : '—'}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
