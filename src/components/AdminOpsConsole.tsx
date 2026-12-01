'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, FileCheck2, ShieldAlert, XCircle } from 'lucide-react';
import { authenticatedFetch } from '@/lib/auth';

interface PreflightSummary {
  database?: { status?: string; message?: string };
  ai?: { status?: string; message?: string };
  evolution?: { status?: string; message?: string };
  dlqPendingCount?: number;
}

interface SreDiagnostic {
  id?: string;
  tag?: string;
  severity?: string;
  recommendation?: string;
  [key: string]: unknown;
}

interface DlqItem {
  id: string;
  channel: string;
  attempts: number;
  last_error?: string | null;
  severity?: string | null;
  status: string;
  created_at: string;
}

interface AdminLandingPage {
  id: string;
  headline: string;
  subheadline: string;
  is_published: boolean;
  claim_review_status?: string;
  claim_evidence?: Record<string, string>;
}

export default function AdminOpsConsole({ clientId }: { clientId: string }) {
  const [preflight, setPreflight] = useState<PreflightSummary | null>(null);
  const [sreDiagnostics, setSreDiagnostics] = useState<SreDiagnostic[]>([]);
  const [sreLoading, setSreLoading] = useState(false);
  const [dlqItems, setDlqItems] = useState<DlqItem[]>([]);
  const [adminLp, setAdminLp] = useState<AdminLandingPage | null>(null);
  const [opsMessage, setOpsMessage] = useState<string | null>(null);
  const [opsError, setOpsError] = useState<string | null>(null);

  const loadOperationalConsole = useCallback(async (tenantId: string) => {
    try {
      const [preflightRes, dlqRes, lpRes] = await Promise.all([
        authenticatedFetch('/api/admin/preflight-status'),
        authenticatedFetch(`/api/admin/dlq?clientId=${encodeURIComponent(tenantId)}`),
        authenticatedFetch(`/api/landing-page/review?clientId=${encodeURIComponent(tenantId)}`),
      ]);
      if (preflightRes.ok) {
        const pJson = await preflightRes.json();
        setPreflight(pJson as PreflightSummary);
      }
      if (dlqRes.ok) {
        const dJson = await dlqRes.json();
        setDlqItems((dJson.items || []) as DlqItem[]);
      }
      if (lpRes.ok) {
        const lJson = await lpRes.json();
        setAdminLp((lJson.landingPage || null) as AdminLandingPage | null);
      }
    } catch (err) {
      console.error('Erro ao carregar console operacional:', err);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadOperationalConsole(clientId));
  }, [clientId, loadOperationalConsole]);

  const handleRunSreInspection = async () => {
    setSreLoading(true);
    setOpsError(null);
    setOpsMessage(null);
    try {
      const res = await authenticatedFetch('/api/sre/inspect', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        setOpsError(json.error || 'Falha na inspeção SRE.');
        return;
      }
      setSreDiagnostics((json.diagnostics || []) as SreDiagnostic[]);
      setOpsMessage(`Inspeção SRE concluída (${json.total_pending_analyzed ?? 0} itens analisados, 0 mutações automáticas).`);
    } catch {
      setOpsError('Erro de rede ao executar inspeção SRE.');
    } finally {
      setSreLoading(false);
    }
  };

  const handleReconcileDlq = async (id: string, decision: 'abandoned' | 'failed_permanent') => {
    setOpsError(null);
    setOpsMessage(null);
    try {
      const res = await authenticatedFetch('/api/admin/dlq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          id,
          decision,
          note: `Reconciliação manual no painel /admin (${decision})`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOpsError(json.error || 'Falha ao reconciliar item DLQ.');
        return;
      }
      setOpsMessage(`Item DLQ marcado como ${decision}.`);
      await loadOperationalConsole(clientId);
    } catch {
      setOpsError('Erro de rede ao reconciliar item DLQ.');
    }
  };

  const handleReviewLandingPage = async (action: 'approve' | 'reject' | 'unpublish') => {
    setOpsError(null);
    setOpsMessage(null);
    try {
      const res = await authenticatedFetch('/api/landing-page/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, action }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOpsError(json.error || 'Falha ao revisar Landing Page.');
        return;
      }
      setAdminLp((json.landingPage || null) as AdminLandingPage | null);
      setOpsMessage(`Landing Page atualizada (${action}).`);
    } catch {
      setOpsError('Erro de rede ao atualizar Landing Page.');
    }
  };

  return (
    <div className="space-y-8">
      {(opsError || opsMessage) && (
        <div className={`p-3 rounded-xl border text-xs font-mono ${opsError ? 'border-rose-500/40 bg-rose-500/10 text-rose-500' : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'}`}>
          {opsError || opsMessage}
        </div>
      )}

      {/* Preflight & SRE Operations */}
      <section className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 space-y-4" data-testid="admin-preflight-sre">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-500" />
            <h2 className="text-lg font-bold font-display">Diagnóstico &amp; SRE (Somente Análise)</h2>
          </div>
          <button
            type="button"
            onClick={handleRunSreInspection}
            disabled={sreLoading}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
          >
            {sreLoading ? 'Inspecionando...' : 'Executar Inspeção SRE'}
          </button>
        </div>
        {preflight && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
            <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <div className="text-zinc-500">Banco Supabase</div>
              <div className="font-bold mt-1">{preflight.database?.status || 'desconhecido'}</div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <div className="text-zinc-500">IA / Evolution</div>
              <div className="font-bold mt-1">{preflight.ai?.status || 'n/a'} / {preflight.evolution?.status || 'n/a'}</div>
            </div>
            <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <div className="text-zinc-500">DLQ Pendentes</div>
              <div className="font-bold mt-1">{preflight.dlqPendingCount ?? 0}</div>
            </div>
          </div>
        )}
        {sreDiagnostics.length > 0 && (
          <pre className="text-[11px] font-mono p-3 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
            {JSON.stringify(sreDiagnostics, null, 2)}
          </pre>
        )}
      </section>

      {/* Manual DLQ Reconciliation */}
      <section className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 space-y-4" data-testid="admin-dlq-panel">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-500" />
          <div>
            <h2 className="text-lg font-bold font-display">Reconciliação Manual da DLQ</h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Pagamentos, mensagens e reservas não são reexecutados automaticamente. Encerre manualmente após conferência externa.
            </p>
          </div>
        </div>
        {dlqItems.length === 0 ? (
          <p className="text-xs font-mono text-zinc-500">Nenhum evento registrado na DLQ para este tenant.</p>
        ) : (
          <div className="space-y-2.5">
            {dlqItems.map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs font-mono space-y-1">
                  <div>
                    <span className="font-bold">{item.channel}</span> · status: <span>{item.status}</span> · tentativas: {item.attempts}
                  </div>
                  {item.last_error && <p className="text-zinc-500 break-words">{item.last_error}</p>}
                </div>
                {item.status === 'pending' && (
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleReconcileDlq(item.id, 'abandoned')}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-mono cursor-pointer"
                    >
                      Marcar Abandonado
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReconcileDlq(item.id, 'failed_permanent')}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-mono cursor-pointer"
                    >
                      Falha Permanente
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Landing Page Claims & Approval */}
      <section className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 space-y-4" data-testid="admin-lp-review-panel">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-5 h-5 text-emerald-500" />
          <h2 className="text-lg font-bold font-display">Aprovação de Landing Page (/lp)</h2>
        </div>
        {!adminLp ? (
          <p className="text-xs font-mono text-zinc-500">Nenhum rascunho de Landing Page criado para este tenant.</p>
        ) : (
          <div className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-sm">{adminLp.headline}</div>
                <div className="text-xs text-zinc-500">{adminLp.subheadline}</div>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full border border-zinc-300 dark:border-zinc-700">
                {adminLp.is_published ? 'publicada' : adminLp.claim_review_status || 'pending'}
              </span>
            </div>
            {adminLp.claim_evidence && Object.keys(adminLp.claim_evidence).length > 0 && (
              <pre className="text-[11px] font-mono p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                {JSON.stringify(adminLp.claim_evidence, null, 2)}
              </pre>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleReviewLandingPage('approve')}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-mono flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Aprovar e Publicar
              </button>
              <button
                type="button"
                onClick={() => handleReviewLandingPage('reject')}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-mono flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-4 h-4" /> Rejeitar
              </button>
              {adminLp.is_published && (
                <button
                  type="button"
                  onClick={() => handleReviewLandingPage('unpublish')}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-mono cursor-pointer"
                >
                  Despublicar
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
