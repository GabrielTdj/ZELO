import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer';
import { supabaseAdmin } from '@/lib/supabase';

// Standard Instagram post resolution is 1080x1080px
const VIEWPORT_WIDTH = 1080;
const VIEWPORT_HEIGHT = 1080;

export async function GET(request: NextRequest) {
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

    const clientName = post.clients?.name || 'Agência';
    const draft = post.content_draft;
    const slides = draft.slides || [];
    const themeColor = draft.themeColor || '#0f172a';
    const textColor = draft.textColor || '#f8fafc';
    const accentColor = draft.accentColor || '#38bdf8';

    if (slideIndex < 0 || slideIndex >= slides.length) {
      return NextResponse.json({ error: `Slide index ${slideIndex} is out of bounds (0-${slides.length - 1}).` }, { status: 400 });
    }

    const slide = slides[slideIndex];

    // 2. Build beautiful, premium HTML template
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;800&family=Plus+Jakarta+Sans:wght@400;500;700&display=swap" rel="stylesheet">
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      width: ${VIEWPORT_WIDTH}px;
      height: ${VIEWPORT_HEIGHT}px;
      background: radial-gradient(circle at 10% 20%, ${themeColor} 0%, ${adjustColorBrightness(themeColor, -20)} 90%);
      color: ${textColor};
      font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 90px;
      position: relative;
      overflow: hidden;
    }
    /* Subtle background glow element */
    body::before {
      content: '';
      position: absolute;
      width: 600px;
      height: 600px;
      top: -150px;
      right: -150px;
      background: ${accentColor};
      filter: blur(160px);
      opacity: 0.15;
      border-radius: 50%;
      pointer-events: none;
      z-index: 1;
    }
    /* Branding top bar */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 26px;
      font-weight: 500;
      color: ${adjustColorBrightness(textColor, -30)};
      border-bottom: 2px solid ${adjustColorBrightness(themeColor, 15)};
      padding-bottom: 24px;
      z-index: 2;
    }
    .header .brand-name {
      text-transform: uppercase;
      letter-spacing: 2px;
      font-weight: 700;
      background: linear-gradient(135deg, ${textColor} 0%, ${accentColor} 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    /* Slide body content */
    .content-box {
      flex-grow: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      margin: 60px 0;
      z-index: 2;
    }
    .title {
      font-size: 64px;
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 36px;
      letter-spacing: -1.5px;
      word-wrap: break-word;
    }
    .title span {
      color: ${accentColor};
    }
    .body-text {
      font-size: 34px;
      font-weight: 400;
      line-height: 1.6;
      color: ${adjustColorBrightness(textColor, -10)};
      word-wrap: break-word;
    }
    /* Footer information */
    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 24px;
      color: ${adjustColorBrightness(textColor, -35)};
      z-index: 2;
    }
    .footer .cta-hint {
      display: flex;
      align-items: center;
      gap: 12px;
      font-weight: 500;
    }
    .footer .page-number {
      font-weight: 700;
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 8px 18px;
      border-radius: 30px;
      backdrop-filter: blur(10px);
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand-name">${clientName}</div>
    <div>Marketing Automático</div>
  </div>
  <div class="content-box">
    <div class="title">${highlightWords(slide.title, accentColor)}</div>
    <div class="body-text">${slide.body}</div>
  </div>
  <div class="footer">
    <div class="cta-hint">
      ${slideIndex === slides.length - 1 
        ? '👉 Entre em contato pelo link no perfil!' 
        : '👉 Arraste para o lado'}
    </div>
    <div class="page-number">${slideIndex + 1}/${slides.length}</div>
  </div>
</body>
</html>
    `;

    // 3. Render using Puppeteer
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT });
    await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });

    const screenshotBuffer = await page.screenshot({ type: 'png' });
    await browser.close();

    // 4. Return PNG as stream response
    return new NextResponse(screenshotBuffer as any, {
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

// Utility to lighten/darken hex colors for gradients
function adjustColorBrightness(hex: string, percent: number): string {
  let cleaned = hex.replace('#', '');
  if (cleaned.length === 3) {
    cleaned = cleaned.split('').map(c => c + c).join('');
  }
  if (cleaned.length !== 6) {
    return hex;
  }
  let num = parseInt(cleaned, 16);
  let amt = Math.round(2.55 * percent);
  let R = (num >> 16) + amt;
  let G = (num >> 8 & 0x00FF) + amt;
  let B = (num & 0x0000FF) + amt;

  R = Math.max(0, Math.min(255, R));
  G = Math.max(0, Math.min(255, G));
  B = Math.max(0, Math.min(255, B));

  return '#' + ((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1);
}

// Simple logic to wrap important words or last words in <span> tags for highlights
function highlightWords(text: string, accentColor: string): string {
  if (!text) return '';
  const words = text.split(' ');
  if (words.length <= 2) return text;
  // highlight last 2 words or words with capitalization/numbers
  const lastIndex = words.length - 2;
  words[lastIndex] = `<span>${words[lastIndex]}`;
  words[words.length - 1] = `${words[words.length - 1]}</span>`;
  return words.join(' ');
}
