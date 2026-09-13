import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isMinimalRendererPlaceholder, renderSlidesToPngBase64 } from '@/lib/renderer';
import { isExplicitTestMode } from '@/lib/runtime-mode';
import { authorizeTenant, validateApiSession, createRateLimiter } from '@/lib/security';

// Rate limiter: max 20 render requests per minute per user (DoS protection)
const renderLimiter = createRateLimiter(20, 60_000);
const PRIVATE_NO_STORE = 'private, no-store';

function privateJson(body: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers);
  headers.set('Cache-Control', PRIVATE_NO_STORE);
  return NextResponse.json(body, { ...init, headers });
}

export async function GET(request: NextRequest) {
  // Session validation: prevent unauthenticated access to rendering endpoint
  const session = await validateApiSession(request);
  if (!session.authorized || !session.profile) {
    return privateJson({ error: 'Não autorizado.' }, { status: 401 });
  }

  // Rate limit by userId to prevent DoS via expensive Puppeteer rendering
  const rateLimitKey = session.userId || request.headers.get('x-forwarded-for') || 'anonymous';
  const rateCheck = renderLimiter.check(rateLimitKey);
  if (!rateCheck.allowed) {
    return privateJson(
      { error: 'Rate limit exceeded. Try again later.', retryAfterMs: rateCheck.retryAfterMs },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rateCheck.retryAfterMs || 60_000) / 1000)) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const postId = searchParams.get('postId');
  const slideIndexStr = searchParams.get('slideIndex') || '0';

  if (!postId) {
    return privateJson({ error: 'postId is required.' }, { status: 400 });
  }

  const slideIndex = parseInt(slideIndexStr, 10);

  try {
    // 1. Fetch the post from DB
    const { data: post, error: postErr } = await supabaseAdmin
      .from('instagram_posts')
      .select('*, clients(*)')
      .eq('id', postId)
      .single();

    if (postErr || !post) {
      console.error('Error fetching post:', postErr);
      return privateJson({ error: 'Post not found.' }, { status: 404 });
    }
    const tenant = authorizeTenant(session.profile, post.client_id);
    if (!tenant.authorized) return privateJson({ error: 'Post not found.' }, { status: 404 });

    const draft = post.content_draft || {};
    const slides = draft.slides || [];
    const clientName = post.clients?.name || 'Agência';

    if (slideIndex < 0 || slideIndex >= slides.length) {
      return privateJson({ error: `Slide index ${slideIndex} is out of bounds (0-${slides.length - 1}).` }, { status: 400 });
    }

    // 2. Check cache first
    const renderedSlides = draft.rendered_slides || [];
    let cachedSlide = renderedSlides[slideIndex];
    let renderStatus = draft.rendered_slides_status;

    // A legacy one-pixel fallback is never evidence that the requested slide rendered.
    if (!isExplicitTestMode(process.env) && isMinimalRendererPlaceholder(cachedSlide)) {
      cachedSlide = undefined;
    }

    if (!cachedSlide) {
      console.log(`[Cache Miss] Rendering slide ${slideIndex} for post ${postId} via Puppeteer...`);
      const renderResult = await renderSlidesToPngBase64(draft, clientName);
      if (renderResult.status === 'failed') {
        return privateJson({ error: 'Failed to render slide image.', render: renderResult }, { status: 503 });
      }
      const newRenderedSlides = renderResult.slides;
      renderStatus = renderResult.status;
      
      // Simulated images are test artifacts and must not be persisted as rendered output.
      if (renderResult.status === 'rendered') {
        draft.rendered_slides = newRenderedSlides;
        draft.rendered_slides_status = 'rendered';
        const { error: cacheError } = await supabaseAdmin
          .from('instagram_posts')
          .update({ content_draft: draft })
          .eq('id', postId);
        if (cacheError) return privateJson({ error: 'Failed to cache rendered slide image.' }, { status: 500 });
      }

      cachedSlide = newRenderedSlides[slideIndex];
    } else {
      console.log(`[Cache Hit] Serving slide ${slideIndex} for post ${postId} from Base64 cache.`);
    }

    if (!cachedSlide) {
      return privateJson({ error: 'Failed to render slide image.' }, { status: 500 });
    }

    // Convert Base64 back to buffer
    // Cast buffer as any or Buffer.from() to satisfy NextResponse typings (from global rule)
    const buffer = Buffer.from(cachedSlide, 'base64');

    return new NextResponse(buffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': PRIVATE_NO_STORE,
        'X-Zelo-Render-Status': renderStatus === 'simulated' || isExplicitTestMode(process.env) ? 'simulated' : 'rendered',
      },
    });

  } catch (error) {
    console.error('Rendering API error:', error);
    return privateJson({ error: 'Internal Server Error' }, { status: 500 });
  }
}
