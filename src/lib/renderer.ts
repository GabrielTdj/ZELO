import { chromium } from '@playwright/test';
import { isExplicitTestMode } from './runtime-mode';

const VIEWPORT_WIDTH = 1080;
const VIEWPORT_HEIGHT = 1080;

/**
 * Utility to lighten/darken hex colors for gradients
 */
export function adjustColorBrightness(hex: string, percent: number): string {
  let cleaned = hex.replace('#', '');
  if (cleaned.length === 3) {
    cleaned = cleaned.split('').map(c => c + c).join('');
  }
  if (cleaned.length !== 6) {
    return hex;
  }
  const num = parseInt(cleaned, 16);
  const amt = Math.round(2.55 * percent);
  let R = (num >> 16) + amt;
  let G = (num >> 8 & 0x00FF) + amt;
  let B = (num & 0x0000FF) + amt;

  R = Math.max(0, Math.min(255, R));
  G = Math.max(0, Math.min(255, G));
  B = Math.max(0, Math.min(255, B));

  return '#' + ((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1);
}

/**
 * Wraps important words or the last words in <span> tags for highlights
 */
export function highlightWords(text: string, accentColor: string): string {
  if (!text) return '';
  const words = text.split(' ');
  if (words.length <= 2) return text;
  const lastIndex = words.length - 2;
  words[lastIndex] = `<span style="color: ${accentColor}">${words[lastIndex]}`;
  words[words.length - 1] = `${words[words.length - 1]}</span>`;
  return words.join(' ');
}

interface RenderDraft {
  slides?: { slideNumber: number; title: string; body: string }[];
  themeColor?: string;
  textColor?: string;
  accentColor?: string;
}

export type RenderSlidesResult =
  | { status: 'rendered'; slides: string[] }
  | { status: 'simulated'; slides: string[] }
  | { status: 'failed'; error: string };

type RendererPage = {
  setContent(html: string, options: { waitUntil: 'domcontentloaded'; timeout: number }): Promise<void>;
  evaluate<T>(fn: () => T | Promise<T>): Promise<T>;
  screenshot(options: { type: 'png'; timeout: number }): Promise<Buffer>;
};

type RendererBrowser = {
  newContext(options: { viewport: { width: number; height: number } }): Promise<{
    newPage(): Promise<RendererPage>;
    close(): Promise<void>;
  }>;
  close(): Promise<void>;
};

export type RendererDependencies = {
  launch(options: { headless: boolean; args: string[]; timeout: number }): Promise<RendererBrowser>;
};

const MOCK_PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const RENDER_TIMEOUT_MS = 15_000;

export function isMinimalRendererPlaceholder(value: string | undefined): boolean {
  return value === MOCK_PNG_BASE64;
}

/**
 * Pre-renders all slides for a post draft and returns them as Base64 encoded PNG strings.
 */
export async function renderSlidesToPngBase64(
  draft: RenderDraft,
  clientName: string,
  dependencies: RendererDependencies = { launch: chromium.launch.bind(chromium) },
): Promise<RenderSlidesResult> {
  const slides = draft.slides || [];
  if (isExplicitTestMode(process.env)) {
    return { status: 'simulated', slides: slides.map(() => MOCK_PNG_BASE64) };
  }

  let browser: RendererBrowser | undefined;
  try {
    browser = await dependencies.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      timeout: RENDER_TIMEOUT_MS,
    });
    const context = await browser.newContext({
      viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT }
    });
    const page = await context.newPage();

    const renderedSlides: string[] = [];
    const themeColor = draft.themeColor || '#0f172a';
    const textColor = draft.textColor || '#f8fafc';
    const accentColor = draft.accentColor || '#38bdf8';

    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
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
      ${i === slides.length - 1 
        ? '👉 Entre em contato pelo link no perfil!' 
        : '👉 Arraste para o lado'}
    </div>
    <div class="page-number">${i + 1}/${slides.length}</div>
  </div>
</body>
</html>
      `;

      await page.setContent(htmlContent, { waitUntil: 'domcontentloaded', timeout: RENDER_TIMEOUT_MS });
      await page.evaluate(() => document.fonts.ready);
      const screenshotBuffer = await page.screenshot({ type: 'png', timeout: RENDER_TIMEOUT_MS });
      renderedSlides.push(Buffer.from(screenshotBuffer).toString('base64'));
    }

    return { status: 'rendered', slides: renderedSlides };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown renderer error.';
    console.error('Slide rendering failed:', message);
    return { status: 'failed', error: message };
  } finally {
    if (browser) await browser.close().catch((error) => console.error('Failed to close renderer browser:', error));
  }
}
