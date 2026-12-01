import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { authorizeTenant, isSafeUrl, validateApiSession } from '@/lib/security';
import { claimDeliveryEffect, finishDeliveryEffect } from '@/lib/delivery-ledger';
import { isExplicitTestMode } from '@/lib/runtime-mode';
import { isMinimalRendererPlaceholder, renderSlidesToPngBase64 } from '@/lib/renderer';

async function ensurePublicSlideUrls(slides: string[], postId: string): Promise<string[]> {
  const urls: string[] = [];
  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    if (typeof slide === 'string' && (slide.startsWith('https://') || slide.startsWith('http://'))) {
      if (isSafeUrl(slide).safe) urls.push(slide);
      continue;
    }
    const base64Data = typeof slide === 'string' ? slide.replace(/^data:image\/\w+;base64,/, '') : '';
    if (!base64Data) continue;

    const buffer = Buffer.from(base64Data, 'base64');
    const filePath = `posts/${postId}/publish_slide_${i + 1}_${Date.now()}.png`;

    const { error: uploadErr } = await supabaseAdmin.storage
      .from('content-slides')
      .upload(filePath, buffer, { contentType: 'image/png', upsert: true });
    if (uploadErr) {
      throw new Error(`Falha no upload do slide ${i + 1} para o storage.`);
    }

    const { data: urlData } = supabaseAdmin.storage
      .from('content-slides')
      .getPublicUrl(filePath);
    if (!urlData?.publicUrl || !isSafeUrl(urlData.publicUrl).safe) {
      throw new Error(`URL pública inválida para o slide ${i + 1}.`);
    }
    urls.push(urlData.publicUrl);
  }
  return urls;
}

export async function POST(request: NextRequest) {
  const auth = await validateApiSession(request);
  if (!auth.authorized || !auth.profile) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }

  const postId = typeof body.postId === 'string' ? body.postId.trim() : '';
  const requestedClientId = typeof body.clientId === 'string' ? body.clientId.trim() : undefined;
  if (!postId) {
    return NextResponse.json({ error: 'postId é obrigatório.' }, { status: 400 });
  }

  const tenant = authorizeTenant(auth.profile, requestedClientId);
  if (!tenant.authorized) {
    return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  }

  const { data: client, error: clientErr } = await supabaseAdmin
    .from('clients')
    .select('id, name, active_tier, brand_identity')
    .eq('id', tenant.clientId)
    .maybeSingle();

  if (clientErr || !client) {
    return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
  }

  if (client.active_tier !== 'premium') {
    return NextResponse.json(
      { error: 'Publicação automática no Instagram é exclusiva do Plano Premium. Nos planos Básico e Intermediário utilize o download PNG.' },
      { status: 403 },
    );
  }

  const { data: post, error: postErr } = await supabaseAdmin
    .from('instagram_posts')
    .select('*')
    .eq('id', postId)
    .eq('client_id', tenant.clientId)
    .maybeSingle();

  if (postErr || !post) {
    return NextResponse.json({ error: 'Post não encontrado.' }, { status: 404 });
  }

  const claim = await claimDeliveryEffect({
    clientId: tenant.clientId,
    effectType: 'instagram_publish',
    objectId: post.id,
    channel: 'instagram',
  });

  if (!claim.claimed) {
    return NextResponse.json({
      success: claim.disposition === 'delivered',
      duplicate: true,
      status: claim.disposition,
      message: claim.disposition === 'delivered'
        ? 'Este post já foi publicado anteriormente.'
        : 'Publicação já registrada anteriormente ou aguardando revisão.',
    }, { status: claim.disposition === 'manual_review' ? 409 : 200 });
  }

  const draft = (post.content_draft || {}) as {
    caption?: string;
    slides?: Array<{ slideNumber: number; title: string; body: string }>;
    rendered_slides?: string[];
  };

  if (isExplicitTestMode(process.env)) {
    const clientRendered = Array.isArray(body.clientRenderedSlides) ? (body.clientRenderedSlides as string[]) : null;
    const rawSlides = clientRendered?.length ? clientRendered : (draft.rendered_slides || []);
    const slideUrls = rawSlides
      .filter((s) => typeof s === 'string' && !isMinimalRendererPlaceholder(s))
      .slice(0, 10);

    await finishDeliveryEffect({
      id: claim.id,
      clientId: tenant.clientId,
      status: 'simulated',
    });

    return NextResponse.json({
      success: true,
      status: 'simulated',
      simulated: true,
      postId: post.id,
      slideCount: slideUrls.length || (draft.slides?.length || 0),
      message: 'Publicação simulada em modo de teste local; nenhuma chamada externa ao Instagram foi feita.',
    });
  }

  if (process.env.REAL_INSTAGRAM !== 'true') {
    await finishDeliveryEffect({
      id: claim.id,
      clientId: tenant.clientId,
      status: 'failed',
      error: 'REAL_INSTAGRAM is not enabled.',
    });
    return NextResponse.json(
      { error: 'Publicação real no Instagram desabilitada (REAL_INSTAGRAM !== true).' },
      { status: 503 },
    );
  }

  const brandIdentity = (client.brand_identity || {}) as Record<string, unknown>;
  const igAccountId = typeof brandIdentity.instagram_page_id === 'string'
    ? brandIdentity.instagram_page_id.trim()
    : (process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || '').trim();
  const accessToken = (
    typeof brandIdentity.instagram_access_token === 'string' && brandIdentity.instagram_access_token
      ? brandIdentity.instagram_access_token
      : process.env.INSTAGRAM_PAGE_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN || ''
  ).trim();

  if (!igAccountId || !accessToken || accessToken.includes('placeholder')) {
    await finishDeliveryEffect({
      id: claim.id,
      clientId: tenant.clientId,
      status: 'failed',
      error: 'Instagram business account or access token not configured.',
    });
    return NextResponse.json(
      { error: 'Credenciais da conta profissional do Instagram não configuradas.' },
      { status: 503 },
    );
  }

  try {
    let rawSlides: string[] = Array.isArray(body.clientRenderedSlides) && body.clientRenderedSlides.length > 0
      ? (body.clientRenderedSlides as string[])
      : (draft.rendered_slides || []).filter((s) => !isMinimalRendererPlaceholder(s));

    if (rawSlides.length === 0) {
      const renderResult = await renderSlidesToPngBase64(draft, client.name);
      if (renderResult.status !== 'rendered' || renderResult.slides.length === 0) {
        throw new Error('Não foi possível renderizar os slides para publicação.');
      }
      rawSlides = renderResult.slides;
    }

    const publicSlideUrls = await ensurePublicSlideUrls(rawSlides, post.id);
    if (publicSlideUrls.length === 0) {
      throw new Error('Nenhuma URL pública válida de imagem disponível para publicar.');
    }

    const caption = draft.caption || '';
    const mediaBaseUrl = `https://graph.facebook.com/v19.0/${encodeURIComponent(igAccountId)}/media`;
    const publishBaseUrl = `https://graph.facebook.com/v19.0/${encodeURIComponent(igAccountId)}/media_publish`;
    if (!isSafeUrl(mediaBaseUrl).safe || !isSafeUrl(publishBaseUrl).safe) {
      throw new Error('Endpoint da Meta Graph API bloqueado pela política de segurança.');
    }

    let creationId = '';
    if (publicSlideUrls.length === 1) {
      const containerRes = await fetch(mediaBaseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ image_url: publicSlideUrls[0], caption }),
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      });
      if (!containerRes.ok) throw new Error(`Meta Graph API media error (${containerRes.status}).`);
      const containerJson = (await containerRes.json()) as { id?: string };
      if (!containerJson.id) throw new Error('Meta Graph API did not return creation id.');
      creationId = containerJson.id;
    } else {
      const itemIds: string[] = [];
      for (const imageUrl of publicSlideUrls.slice(0, 10)) {
        const itemRes = await fetch(mediaBaseUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ image_url: imageUrl, is_carousel_item: true }),
          redirect: 'error',
          signal: AbortSignal.timeout(15_000),
        });
        if (!itemRes.ok) throw new Error(`Meta Graph API carousel item error (${itemRes.status}).`);
        const itemJson = (await itemRes.json()) as { id?: string };
        if (!itemJson.id) throw new Error('Meta Graph API carousel item id missing.');
        itemIds.push(itemJson.id);
      }

      const carouselRes = await fetch(mediaBaseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ media_type: 'CAROUSEL', children: itemIds.join(','), caption }),
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      });
      if (!carouselRes.ok) throw new Error(`Meta Graph API carousel error (${carouselRes.status}).`);
      const carouselJson = (await carouselRes.json()) as { id?: string };
      if (!carouselJson.id) throw new Error('Meta Graph API carousel creation id missing.');
      creationId = carouselJson.id;
    }

    const publishRes = await fetch(publishBaseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ creation_id: creationId }),
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
    if (!publishRes.ok) throw new Error(`Meta Graph API publish error (${publishRes.status}).`);
    const publishJson = (await publishRes.json()) as { id?: string };

    await supabaseAdmin
      .from('instagram_posts')
      .update({
        status: 'posted',
        content_draft: { ...draft, rendered_slides: publicSlideUrls, rendered_slides_status: 'rendered' },
      })
      .eq('id', post.id)
      .eq('client_id', tenant.clientId);

    await finishDeliveryEffect({
      id: claim.id,
      clientId: tenant.clientId,
      status: 'delivered',
    });

    return NextResponse.json({
      success: true,
      status: 'delivered',
      postId: post.id,
      instagramMediaId: publishJson.id || creationId,
      slideUrls: publicSlideUrls,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido ao publicar no Instagram.';
    await finishDeliveryEffect({
      id: claim.id,
      clientId: tenant.clientId,
      status: 'failed',
      error: message,
    });
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
