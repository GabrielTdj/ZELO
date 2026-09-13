'use client';

import { AlertTriangle, History, PauseCircle } from 'lucide-react';

export interface PacingAdjustmentLog {
  id: string;
  channel: string;
  previous_share: number;
  new_share: number;
  efficiency_score: number;
  bayesian_factor: number;
  pacing_applied: boolean;
  created_at: string;
}

interface PacingStatusCardProps {
  totalLeads: number;
  pacingHistory?: PacingAdjustmentLog[];
}

export default function PacingStatusCard({ totalLeads = 0, pacingHistory = [] }: PacingStatusCardProps) {
  return (
    <section className="min-w-0 space-y-5 overflow-hidden rounded-2xl border border-white/10 bg-slate-900/90 p-6 shadow-xl" aria-labelledby="pacing-status-title">
      <div className="flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 id="pacing-status-title" className="flex items-center gap-2 text-lg font-bold text-white">
            <PauseCircle className="h-5 w-5 text-amber-400" aria-hidden="true" />
            Pacing automático desativado
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-400">
            A análise local não altera orçamento. Gasto, limites por canal, atribuição de receita e autorização do operador ainda precisam de fonte medida e contrato aprovado.
          </p>
        </div>
        <span data-testid="pacing-sampling-badge" className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          {totalLeads} conversas atribuídas
        </span>
      </div>

      <div className="rounded-xl border border-white/10 bg-slate-950/60 p-4">
        <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-300">
          <History className="h-4 w-4 text-amber-400" aria-hidden="true" />
          Registros persistidos anteriores
        </h4>
        {pacingHistory.length === 0 ? (
          <p className="mt-3 text-xs text-zinc-500">Nenhum registro disponível. Nenhuma alocação padrão é presumida.</p>
        ) : (
          <div className="mt-3 max-w-full overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="text-zinc-400">
                <tr>
                  <th className="px-3 py-2">Canal</th>
                  <th className="px-3 py-2">Anterior</th>
                  <th className="px-3 py-2">Registrado</th>
                  <th className="px-3 py-2">Aplicado</th>
                  <th className="px-3 py-2">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-200">
                {pacingHistory.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2">{item.channel}</td>
                    <td className="px-3 py-2">{item.previous_share}</td>
                    <td className="px-3 py-2">{item.new_share}</td>
                    <td className="px-3 py-2">{item.pacing_applied ? 'registrado como aplicado' : 'não aplicado'}</td>
                    <td className="px-3 py-2">{new Date(item.created_at).toLocaleString('pt-BR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
