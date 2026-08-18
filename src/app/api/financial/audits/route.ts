import { NextRequest, NextResponse } from 'next/server';
import { validateApiSession } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabase';
import { analyzeChurnAndRetentionRisk } from '@/lib/fiscal-subscription-agent';

export async function GET(req: NextRequest) {
  try {
    const { authorized, profile } = await validateApiSession(req);
    if (!authorized) {
      return NextResponse.json({ error: 'Unauthorized session' }, { status: 401 });
    }

    const clientId = profile?.client_id || 'mock-client-123';

    // Fetch financial audits for client
    const { data: audits, error: auditErr } = await supabaseAdmin
      .from('financial_audits')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (auditErr) {
      console.error('[Financial Audits API] Erro ao consultar financial_audits:', auditErr);
    }

    // Fetch client details
    const { data: client } = await supabaseAdmin
      .from('clients')
      .select('*')
      .eq('id', clientId)
      .maybeSingle();

    // Perform AI churn risk evaluation
    const churnAnalysis = await analyzeChurnAndRetentionRisk(clientId);

interface FinancialAuditRow {
  event_type?: string;
  tax_status?: string;
  amount?: number | string;
  dunning_stage?: number;
  [key: string]: unknown;
}

    // Compute metrics
    const totalAudits = (audits || []) as FinancialAuditRow[];
    const successfulPayments = totalAudits.filter((a: FinancialAuditRow) => a.event_type === 'payment_success');
    const failedPayments = totalAudits.filter((a: FinancialAuditRow) => a.event_type === 'payment_failed');
    const latAmExemptInvoices = totalAudits.filter((a: FinancialAuditRow) => a.tax_status === 'exempt');
    const totalRevenueBrl = successfulPayments.reduce((acc: number, curr: FinancialAuditRow) => acc + (Number(curr.amount) || 0), 0);

    return NextResponse.json({
      success: true,
      client: {
        id: client?.id || clientId,
        name: client?.name || 'Cliente Zelo',
        activeTier: client?.active_tier || 'basic',
        currencyCode: client?.currency_code || 'BRL',
        currencySymbol: client?.currency_symbol || 'R$',
        paymentGateway: client?.payment_gateway || 'mercadopago',
      },
      metrics: {
        totalRevenueBrl,
        successfulPaymentsCount: successfulPayments.length,
        failedPaymentsCount: failedPayments.length,
        latAmExemptInvoicesCount: latAmExemptInvoices.length,
        currentDunningStage: failedPayments[0]?.dunning_stage || 0,
      },
      churnAnalysis,
      audits: totalAudits,
    });
  } catch (error) {
    console.error('[Financial Audits API] Internal Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
