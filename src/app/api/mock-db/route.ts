import { NextRequest, NextResponse } from 'next/server';
import { getStaticDefaultData } from '@/lib/supabase';
import { validateApiSession } from '@/lib/security';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const table = searchParams.get('table');
    if (!table) {
      return NextResponse.json({ error: 'Table parameter required' }, { status: 400 });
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
    const { authorized } = await validateApiSession(request);
    if (!authorized) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    const { table, data } = await request.json();
    if (!table || !Array.isArray(data)) {
      return NextResponse.json({ error: 'Table and data array are required' }, { status: 400 });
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
