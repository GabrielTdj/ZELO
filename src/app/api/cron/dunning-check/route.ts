import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { checkAndApplyGracefulDowngrade } from '@/lib/fiscal-subscription-agent';
import { validateCronSecret } from '@/lib/security';

export async function GET(req: NextRequest) {
  try {
    if (!validateCronSecret(req)) {
      return NextResponse.json({ error: 'Unauthorized cron access' }, { status: 401 });
    }

    // Fetch clients that are currently not in basic tier or have recent failed payments
    const { data: clients, error } = await supabaseAdmin
      .from('clients')
      .select('id, name, active_tier, external_lp_url')
      .neq('active_tier', 'basic');

    if (error) {
      console.error('[Dunning Cron] Error fetching clients:', error);
      return NextResponse.json({ error: 'Failed to fetch clients' }, { status: 500 });
    }

    const results = [];
    for (const client of clients || []) {
      const downgradeStatus = await checkAndApplyGracefulDowngrade(
        client.id,
        client.external_lp_url || undefined
      );
      results.push({
        clientId: client.id,
        clientName: client.name,
        previousTier: client.active_tier,
        ...downgradeStatus,
      });
    }

    return NextResponse.json({
      success: true,
      processedClientsCount: results.length,
      downgradedCount: results.filter(r => r.downgraded).length,
      details: results,
    });
  } catch {
    console.error('[Dunning Cron] Internal Error.');
    return NextResponse.json(
      { error: 'Internal Cron Error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return GET(req);
}
