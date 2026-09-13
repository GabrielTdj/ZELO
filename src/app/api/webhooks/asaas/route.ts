import { NextResponse } from 'next/server';

/**
 * Asaas payment confirmation is intentionally fail-closed.
 * Re-enabling requires the provider's current authenticity protocol,
 * provider-side reconciliation, tenant-bound checkout intent and a persistent
 * idempotency ledger equivalent to the Mercado Pago flow.
 */
export async function POST() {
  return NextResponse.json({
    error: 'Integração Asaas desabilitada: confirmação autenticada e reconciliada ainda não implementada.',
    retryable: false,
  }, { status: 503 });
}
