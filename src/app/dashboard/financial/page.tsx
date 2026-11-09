'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  ShieldCheck,
  Globe,
  AlertTriangle,
  FileText,
  TrendingDown,
  RefreshCw,
  ArrowLeft,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import { getPlanPermissions } from '@/lib/plan-gates';
import { authenticatedFetch } from '@/lib/auth';

interface FinancialMetrics {
  totalRevenueBrl: number;
  successfulPaymentsCount: number;
  failedPaymentsCount: number;
  latAmExemptInvoicesCount: number;
  currentDunningStage: number;
}

interface AuditRecord {
  id: string;
  event_type: string;
  amount: number;
  currency: string;
  invoice_number?: string;
  tax_status: string;
  dunning_stage: number;
  created_at: string;
}

interface ChurnAnalysis {
  churnRiskScore: number;
  primaryReason: string;
  retentionPlan: string;
  analyzedAt: string;
}

export default function FinancialDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [data, setData] = useState<{
    client: {
      id: string;
      name: string;
      activeTier: string;
      currencyCode: string;
      currencySymbol: string;
      paymentGateway: string;
    };
    metrics: FinancialMetrics;
    churnAnalysis: ChurnAnalysis;
    audits: AuditRecord[];
  } | null>(null);

  const fetchFinancialData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await authenticatedFetch('/api/financial/audits');
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setData(json);
        } else {
          setErrorMessage('Dados financeiros indisponíveis.');
        }
      } else {
        setErrorMessage('Dados financeiros indisponíveis.');
      }
    } catch (err) {
      console.error('Erro ao carregar dados financeiros:', err);
      setErrorMessage('Não foi possível consultar os dados financeiros.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      await Promise.resolve();
      await fetchFinancialData();
    };
    init();
  }, [fetchFinancialData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center text-zinc-500" role="status">
        <RefreshCw className="w-5 h-5 animate-spin mr-2" /> Carregando dados financeiros...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center p-6 text-[var(--fg-primary)]">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center space-y-4" role="alert">
          <ShieldCheck className="w-10 h-10 mx-auto text-amber-500" aria-hidden="true" />
          <h1 className="text-xl font-bold">Dados financeiros indisponíveis</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{errorMessage || 'Nenhum registro financeiro foi disponibilizado para este tenant.'}</p>
          <button type="button" onClick={fetchFinancialData} className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold">Tentar novamente</button>
        </div>
      </div>
    );
  }

  const { client, metrics, churnAnalysis: churn, audits } = data;

  const permissions = getPlanPermissions({ active_tier: client.activeTier });

  return (
    <div className="w-full min-w-0 max-w-full overflow-x-hidden min-h-screen bg-[#FAF9F6] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 p-4 sm:p-6 lg:p-8 transition-colors">
      <div className="max-w-7xl mx-auto space-y-8 min-w-0">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-emerald-600 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar para o Início
              </Link>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-3">
              <CreditCard className="w-8 h-8 text-emerald-500" />
              AGENTE 4 — Gestão Fiscal &amp; Assinaturas
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Governança do Mercado Pago, regras fiscais de exportação LatAm, dunning de 3 dias e aprendizado contínuo.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchFinancialData}
            disabled={loading}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors shadow-sm cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 text-emerald-500 ${loading ? 'animate-spin' : ''}`} />
            Atualizar Status
          </button>
        </div>

        {/* Top Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="flex items-center justify-between text-zinc-500 text-xs font-semibold mb-2">
              <span>Receita conciliada (observada)</span>
              <CreditCard className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {client.currencySymbol} {metrics.totalRevenueBrl.toFixed(2)}
            </div>
            <div className="text-xs text-zinc-500 mt-1">
              {metrics.successfulPaymentsCount} registros de pagamento persistidos
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="flex items-center justify-between text-zinc-500 text-xs font-semibold mb-2">
              <span>Classificação fiscal informada</span>
              <Globe className="w-4 h-4 text-sky-500" />
            </div>
            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400">
              {metrics.latAmExemptInvoicesCount} registros
            </div>
            <div className="text-xs text-zinc-500 mt-1">
              Não é comprovação de isenção ou emissão fiscal
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="flex items-center justify-between text-zinc-500 text-xs font-semibold mb-2">
              <span>Régua de Dunning (3 Dias)</span>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {metrics.failedPaymentsCount > 0 ? `Estágio ${metrics.currentDunningStage}` : 'Sem falhas registradas'}
            </div>
            <div className="text-xs text-zinc-500 mt-1">
              {metrics.failedPaymentsCount > 0 ? 'Ação registrada; entrega não verificada' : 'Nenhuma falha persistida no recorte'}
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="flex items-center justify-between text-zinc-500 text-xs font-semibold mb-2">
              <span>Risco heurístico (não validado)</span>
              <TrendingDown className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {churn.churnRiskScore}%
            </div>
            <div className="text-xs text-zinc-500 mt-1 truncate">
              Estimativa baseada em registros locais
            </div>
          </div>
        </div>

        {/* Plan Permissions & LatAm Tax Rules Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Active Subscription & Permissions */}
          <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Zap className="w-5 h-5 text-emerald-500" />
                  Assinatura &amp; Permissões Liberadas
                </h3>
                <p className="text-xs text-zinc-500">
                  Gerenciado automaticamente pelo webhook <code className="text-emerald-600 font-mono">payment.approved</code>
                </p>
              </div>
              <span className="px-3 py-1 text-xs font-bold uppercase rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Plano: {client.activeTier}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 flex items-center justify-between">
                <span className="text-zinc-600 dark:text-zinc-400">Cota Mensal:</span>
                <span className="font-bold text-emerald-600">{permissions.monthlyMessageQuota} msgs</span>
              </div>
              <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 flex items-center justify-between">
                <span className="text-zinc-600 dark:text-zinc-400">WhatsApp Bot:</span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">
                  {permissions.canUseWhatsAppBot ? 'Ativo' : 'Inativo'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 flex items-center justify-between">
                <span className="text-zinc-600 dark:text-zinc-400">Brand Engine:</span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">
                  {permissions.canUseBrandEngine ? 'Liberado' : 'Requer Premium'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 flex items-center justify-between">
                <span className="text-zinc-600 dark:text-zinc-400">Tráfego &amp; Ads:</span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">
                  {permissions.canGenerateAds ? 'Liberado' : 'Inativo'}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-300 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Gateway configurado: {client.paymentGateway || 'não informado'}
              </div>
              <p>
                O gateway configurado não comprova webhook, liquidação ou sincronização em tempo real nesta tela.
              </p>
            </div>
          </div>

          {/* LatAm Export Tax Governance */}
          <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-sky-500" />
                  Regra fiscal de exportação (rascunho)
                </h3>
                <p className="text-xs text-zinc-500">
                  Referência informativa; requer revisão profissional
                </p>
              </div>
              <span className="px-3 py-1 text-xs font-bold rounded-full bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                Revisão fiscal pendente
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 space-y-1.5">
                <div className="font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-500" />
                  Gatilho de Identificação Geográfica:
                </div>
                <p className="text-zinc-600 dark:text-zinc-400">
                  Transações com moeda diferente de <code>BRL</code> ou número de WhatsApp com DDI fora do Brasil (diferente de <code>+55</code>) são marcadas automaticamente com a tag fiscal <span className="font-mono text-sky-600 font-bold">EXPO-SERV-LATAM</span>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 space-y-1.5">
                <div className="font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-500" />
                  Enquadramento Tributário Aplicado:
                </div>
                <p className="text-zinc-600 dark:text-zinc-400">
                  Regra de classificação pendente de validação profissional; este painel não constitui orientação tributária.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Churn Prediction & Retention Learning Loop */}
        <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-purple-500" />
                Loop de Aprendizado Contínuo &amp; Retenção Automática
              </h3>
              <p className="text-xs text-zinc-500">
                Auditoria registrada na tabela <code className="text-purple-600 font-mono">financial_audits</code> para prever churn
              </p>
            </div>
            <span className="text-xs text-zinc-400">
                Heurística local analisada em: {new Date(churn.analyzedAt).toLocaleDateString('pt-BR')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50 space-y-2">
              <div className="font-bold text-purple-900 dark:text-purple-300">
                Causa Raiz &amp; Diagnóstico de Risco:
              </div>
              <p className="text-purple-800 dark:text-purple-400 leading-relaxed">
                {churn.primaryReason}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 space-y-2">
              <div className="font-bold text-emerald-900 dark:text-emerald-300">
                Plano de Retenção Sugerido pelo Agente:
              </div>
              <p className="text-emerald-800 dark:text-emerald-400 leading-relaxed">
                {churn.retentionPlan}
              </p>
            </div>
          </div>
        </div>

        {/* Financial Audits & Invoice Records Table */}
        <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-500" />
              Histórico de Auditorias Financeiras &amp; NF-e
            </h3>
            <span className="text-xs text-zinc-500">Exibindo {audits.length} registros</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-zinc-600 dark:text-zinc-400">
              <thead className="bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3">Data</th>
                  <th className="p-3">Evento</th>
                  <th className="p-3">Valor</th>
                  <th className="p-3">Nota Fiscal (NF-e)</th>
                  <th className="p-3">Status Fiscal</th>
                  <th className="p-3">Dunning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {audits.map((a) => (
                  <tr key={a.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                    <td className="p-3 whitespace-nowrap">
                      {new Date(a.created_at).toLocaleString('pt-BR')}
                    </td>
                    <td className="p-3 font-semibold text-zinc-900 dark:text-zinc-100 capitalize">
                      {a.event_type.replace('_', ' ')}
                    </td>
                    <td className="p-3 font-mono font-bold text-zinc-900 dark:text-zinc-100">
                      {a.currency} {Number(a.amount).toFixed(2)}
                    </td>
                    <td className="p-3 font-mono text-emerald-600 font-bold">
                      {a.invoice_number || 'N/A'}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 font-bold text-[10px] rounded-full uppercase ${
                          a.tax_status === 'exempt'
                            ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                            : a.tax_status === 'issued'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {a.tax_status}
                      </span>
                    </td>
                    <td className="p-3 font-mono font-semibold">
                      {a.dunning_stage > 0 ? `Estágio ${a.dunning_stage}` : 'Zero'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
