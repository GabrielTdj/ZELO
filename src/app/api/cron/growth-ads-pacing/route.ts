import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sanitizePromptInput } from '@/lib/security';
import { runGrowthAdsFunnelAgent } from '@/lib/growth-ads-agent';
import { saveWebhookToDlq } from '@/lib/dlq';
import { notifyAdmin } from '@/lib/admin-notifier';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const expectedSecret = process.env.CRON_SECRET || 'zelo_cron_secret_2026';

    if (authHeader !== `Bearer ${expectedSecret}` && authHeader !== expectedSecret) {
      return NextResponse.json({ error: 'Unauthorized cron access' }, { status: 401 });
    }

    // Fetch active clients for 48-hour budget pacing adjustments
    const { data: clients, error: fetchErr } = await supabaseAdmin
      .from('clients')
      .select('id, name, last_pacing_adjustment_at');

    if (fetchErr) {
      console.error('[Growth Ads Pacing Cron] Error fetching clients:', fetchErr);
      return NextResponse.json({ error: 'Failed to fetch clients' }, { status: 500 });
    }

    const results = [];
    const clientList = clients || [];

    for (const client of clientList) {
      const safeClientId = sanitizePromptInput(client.id);

      try {
        const analysis = await runGrowthAdsFunnelAgent(safeClientId);

        const nowIso = new Date().toISOString();
        const { error: updateErr } = await supabaseAdmin
          .from('clients')
          .update({ last_pacing_adjustment_at: nowIso })
          .eq('id', safeClientId);

        if (updateErr) {
          console.error(`[Growth Ads Pacing Cron] Error updating last_pacing_adjustment_at for client ${safeClientId}:`, updateErr);
        }

        results.push({
          clientId: safeClientId,
          clientName: client.name,
          success: true,
          timestamp: nowIso,
          recommendationsCount: analysis.budget_allocation_recommendations.length,
          recommendations: analysis.budget_allocation_recommendations,
        });
      } catch (clientErr) {
        console.error(`[Growth Ads Pacing Cron] Exception processing client ${safeClientId}:`, clientErr);

        // Store failed execution in DLQ and notify admin without crashing route
        await saveWebhookToDlq({
          clientId: safeClientId,
          channel: 'cron_growth_ads_pacing',
          payload: { action: 'growth-ads-pacing', clientId: safeClientId, clientName: client.name },
          error: clientErr,
        });

        void notifyAdmin({
          clientId: safeClientId,
          clientName: client.name,
          leadPhone: '+5511999999999',
          triggerReason: 'escalated',
          reason: `Falha no reajuste automático de Pacing (Cron Growth Ads): ${clientErr instanceof Error ? clientErr.message : String(clientErr)}`,
        });

        results.push({
          clientId: safeClientId,
          clientName: client.name,
          success: false,
          error: clientErr instanceof Error ? clientErr.message : String(clientErr),
        });
      }
    }

    return NextResponse.json({
      success: true,
      processedClientsCount: results.length,
      successfulCount: results.filter((r) => r.success).length,
      failedCount: results.filter((r) => !r.success).length,
      details: results,
    });
  } catch (error) {
    console.error('[Growth Ads Pacing Cron] Internal Fatal Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Cron Error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return GET(req);
}
