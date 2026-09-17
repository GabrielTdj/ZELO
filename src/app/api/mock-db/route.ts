import { NextRequest, NextResponse } from 'next/server';
import { getStaticDefaultData, isMockMode } from '@/lib/supabase';
import { validateApiSession } from '@/lib/security';

const ALLOWED_MOCK_TABLES = new Set([
  'clients', 'user_profiles', 'calendar_events', 'chat_sessions', 'instagram_posts',
  'landing_pages', 'faq_base', 'broadcast_campaigns', 'broadcast_items', 'pix_transactions',
  'failed_webhooks_dlq', 'ad_performance_learnings', 'financial_audits', 'system_incidents',
  'ad_budget_pacing_history',
  'payment_checkout_intents', 'payment_webhook_events', 'company_provisioning_requests',
  'memory_review_queue', 'agent_action_effects', 'outbound_delivery_effects', 'inbound_webhook_events', 'privacy_requests',
]);

async function authorizeMockRequest(request: NextRequest): Promise<boolean> {
  if (!isMockMode) return false;
  const { authorized } = await validateApiSession(request);
  return authorized;
}

export async function GET(request: NextRequest) {
  try {
    if (!isMockMode) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!(await authorizeMockRequest(request))) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const table = searchParams.get('table');
    if (!table || !ALLOWED_MOCK_TABLES.has(table)) {
      return NextResponse.json({ error: 'Allowed table parameter required' }, { status: 400 });
    }

    const g = globalThis as typeof globalThis & { _zelo_mock_db?: Record<string, unknown[]> };
    if (!g._zelo_mock_db) {
      g._zelo_mock_db = {};
    }

    if (!g._zelo_mock_db[table]) {
      g._zelo_mock_db[table] = getStaticDefaultData(table);
    }

    return NextResponse.json({ data: g._zelo_mock_db[table] });
  } catch (error) {
    console.error('Error in GET /api/mock-db:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isMockMode) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!(await authorizeMockRequest(request))) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    const { table, data } = await request.json();
    if (!table || !ALLOWED_MOCK_TABLES.has(table) || !Array.isArray(data)) {
      return NextResponse.json({ error: 'Allowed table and data array are required' }, { status: 400 });
    }

    const g = globalThis as typeof globalThis & { _zelo_mock_db?: Record<string, unknown[]> };
    if (!g._zelo_mock_db) {
      g._zelo_mock_db = {};
    }

    g._zelo_mock_db[table] = data;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in POST /api/mock-db:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
