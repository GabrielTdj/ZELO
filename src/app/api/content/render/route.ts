import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { renderSlidesToPngBase64 } from '@/lib/renderer';
import { validateApiSession, createRateLimiter } from '@/lib/security';

// Rate limiter: max 20 render requests per minute per user (DoS protection)
const renderLimiter = createRateLimiter(20, 60_000);

export async function GET(request: NextRequest) {
  // Session validation: prevent unauthenticated access to rendering endpoint
  const session = await validateApiSession(request);
  if (!session.authorized) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  // Rate limit by userId to prevent DoS via expensive Puppeteer rendering
  const rateLimitKey = session.userId || request.headers.get('x-forwarded-for') || 'anonymous';
  const rateCheck = renderLimiter.check(rateLimitKey);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Try again later.', retryAfterMs: rateCheck.retryAfterMs },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rateCheck.retryAfterMs || 60_000) / 1000)) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const postId = searchParams.get('postId');
  const slideIndexStr = searchParams.get('slideIndex') || '0';

  if (!postId) {
    return NextResponse.json({ error: 'postId is required.' }, { status: 400 });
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
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    const draft = post.content_draft || {};
    const slides = draft.slides || [];
    const clientName = post.clients?.name || 'Agência';

    if (slideIndex < 0 || slideIndex >= slides.length) {
      return NextResponse.json({ error: `Slide index ${slideIndex} is out of bounds (0-${slides.length - 1}).` }, { status: 400 });
    }

    // 2. Check cache first
    const renderedSlides = draft.rendered_slides || [];
    let cachedSlide = renderedSlides[slideIndex];

    if (!cachedSlide) {
      console.log(`[Cache Miss] Rendering slide ${slideIndex} for post ${postId} via Puppeteer...`);
      // Fallback: render all slides and cache them in DB
      const newRenderedSlides = await renderSlidesToPngBase64(draft, clientName);
      
      // Update DB cache
      draft.rendered_slides = newRenderedSlides;
      await supabaseAdmin
        .from('instagram_posts')
        .update({ content_draft: draft })
        .eq('id', postId);

      cachedSlide = newRenderedSlides[slideIndex];
    } else {
      console.log(`[Cache Hit] Serving slide ${slideIndex} for post ${postId} from Base64 cache.`);
    }

    if (!cachedSlide) {
      return NextResponse.json({ error: 'Failed to render slide image.' }, { status: 500 });
    }

    // Convert Base64 back to buffer
    // Cast buffer as any or Buffer.from() to satisfy NextResponse typings (from global rule)
    const buffer = Buffer.from(cachedSlide, 'base64');

    return new NextResponse(buffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });

  } catch (error) {
    console.error('Rendering API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
