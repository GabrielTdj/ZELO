import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { authorizeTenant, validateApiSession } from '@/lib/security';
import { withApiErrorHandler } from '@/lib/api-error-handler';

export const GET = withApiErrorHandler(async function GET(request: NextRequest) {
  const { authorized, profile } = await validateApiSession(request);
  if (!authorized || !profile) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const clientId = profile.client_id;
  const tenant = authorizeTenant(profile, clientId);
  if (!tenant.authorized) return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
  const query = supabaseAdmin
    .from('clients')
    .select('id, name, slug, brand_description, brand_identity, active_tier, created_at')
    .eq('id', tenant.clientId);

  const { data: clients, error } = await query;
  if (error) {
    return NextResponse.json({ error: 'Erro ao buscar clientes.' }, { status: 500 });
  }

  const audit = (clients || []).map((c: { id: string; name: string; slug: string; brand_description?: string; brand_identity?: Record<string, unknown>; active_tier?: string }) => {
    const isColdStart = !c.brand_description || c.brand_description.trim() === '';
    const hasBrandIdentity = Boolean(c.brand_identity && Object.keys(c.brand_identity).length > 0);

    return {
      clientId: c.id,
      name: c.name,
      slug: c.slug,
      isColdStart,
      hasBrandIdentity,
      brandDescriptionLength: c.brand_description ? c.brand_description.length : 0,
      activeTier: c.active_tier,
      recommendation: isColdStart 
        ? 'Execute a raspagem automática em /api/onboarding/scrape ou preencha a descrição da marca.'
        : 'Perfil da marca configurado com sucesso.'
    };
  });

  const totalClients = audit.length;
  const coldStartCount = audit.filter((a: { isColdStart: boolean }) => a.isColdStart).length;

  return NextResponse.json({
    success: true,
    timestamp: new Date().toISOString(),
    totalClients,
    coldStartCount,
    healthyCount: totalClients - coldStartCount,
    audit
  }, { status: 200 });
}, { routeName: '/api/onboarding/check' });
