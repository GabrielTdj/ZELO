import React from 'react';
import { ImageResponse } from 'next/og';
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
  let G = ((num >> 8) & 0x00ff) + amt;
  let B = (num & 0x0000ff) + amt;

  R = Math.max(0, Math.min(255, R));
  G = Math.max(0, Math.min(255, G));
  B = Math.max(0, Math.min(255, B));

  return '#' + ((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1);
}

/**
 * Wraps the last two words in <span> tags for visual accent highlights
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

type LegacyRendererPage = {
  setContent(html: string, options: { waitUntil: 'domcontentloaded'; timeout: number }): Promise<void>;
  evaluate<T>(fn: () => T | Promise<T>): Promise<T>;
  screenshot(options: { type: 'png'; timeout: number }): Promise<Buffer>;
};

type LegacyRendererBrowser = {
  newContext(options: { viewport: { width: number; height: number } }): Promise<{
    newPage(): Promise<LegacyRendererPage>;
    close(): Promise<void>;
  }>;
  close(): Promise<void>;
};

export interface SlideRenderInput {
  slide: { slideNumber: number; title: string; body: string };
  index: number;
  total: number;
  clientName: string;
  themeColor: string;
  textColor: string;
  accentColor: string;
}

export type RendererDependencies = {
  renderSlide?: (input: SlideRenderInput) => Promise<Buffer>;
  launch?: (options: { headless: boolean; args: string[]; timeout: number }) => Promise<LegacyRendererBrowser>;
};

const MOCK_PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const RENDER_TIMEOUT_MS = 15_000;

export function isMinimalRendererPlaceholder(value: string | undefined): boolean {
  return value === MOCK_PNG_BASE64;
}

function buildHighlightedTitleNodes(title: string, accentColor: string): React.ReactNode[] {
  const words = (title || '').split(' ').filter(Boolean);
  if (words.length <= 2) {
    return [title];
  }
  const leading = words.slice(0, -2).join(' ') + ' ';
  const accented = words.slice(-2).join(' ');
  return [
    leading,
    React.createElement('span', { key: 'accent', style: { color: accentColor } }, accented),
  ];
}

async function renderSlideWithImageResponse(input: SlideRenderInput): Promise<Buffer> {
  const { slide, index, total, clientName, themeColor, textColor, accentColor } = input;
  const darkTheme = adjustColorBrightness(themeColor, -20);
  const mutedText = adjustColorBrightness(textColor, -30);
  const bodyText = adjustColorBrightness(textColor, -10);
  const borderTheme = adjustColorBrightness(themeColor, 15);
  const footerText = adjustColorBrightness(textColor, -35);

  const element = React.createElement(
    'div',
    {
      style: {
        width: `${VIEWPORT_WIDTH}px`,
        height: `${VIEWPORT_HEIGHT}px`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '90px',
        background: `linear-gradient(135deg, ${themeColor} 0%, ${darkTheme} 100%)`,
        color: textColor,
        fontFamily: 'sans-serif',
      },
    },
    React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '26px',
          fontWeight: 600,
          color: mutedText,
          borderBottom: `2px solid ${borderTheme}`,
          paddingBottom: '24px',
        },
      },
      React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            textTransform: 'uppercase',
            letterSpacing: '2px',
            fontWeight: 700,
            color: accentColor,
          },
        },
        clientName || 'Zelo.AI',
      ),
      React.createElement('div', { style: { display: 'flex' } }, 'Marketing Automático'),
    ),
    React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          flexGrow: 1,
          marginTop: '48px',
          marginBottom: '48px',
        },
      },
      React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            flexWrap: 'wrap',
            fontSize: '64px',
            fontWeight: 800,
            lineHeight: 1.2,
            marginBottom: '32px',
          },
        },
        ...buildHighlightedTitleNodes(slide.title, accentColor),
      ),
      React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            fontSize: '34px',
            fontWeight: 400,
            lineHeight: 1.5,
            color: bodyText,
          },
        },
        slide.body,
      ),
    ),
    React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '24px',
          color: footerText,
        },
      },
      React.createElement(
        'div',
        { style: { display: 'flex', fontWeight: 500 } },
        index === total - 1 ? 'Entre em contato pelo link no perfil' : 'Arraste para o lado',
      ),
      React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            fontWeight: 700,
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            padding: '8px 18px',
            borderRadius: '30px',
          },
        },
        `${index + 1}/${total}`,
      ),
    ),
  );

  const response = new ImageResponse(element, {
    width: VIEWPORT_WIDTH,
    height: VIEWPORT_HEIGHT,
  });
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Renders post draft slides to Base64 PNG strings using Vercel-compatible next/og ImageResponse.
 */
export async function renderSlidesToPngBase64(
  draft: RenderDraft,
  clientName: string,
  dependencies: RendererDependencies = {},
): Promise<RenderSlidesResult> {
  const slides = draft.slides || [];
  if (isExplicitTestMode(process.env)) {
    return { status: 'simulated', slides: slides.map(() => MOCK_PNG_BASE64) };
  }

  const themeColor = draft.themeColor || '#0f172a';
  const textColor = draft.textColor || '#f8fafc';
  const accentColor = draft.accentColor || '#38bdf8';

  if (dependencies.launch) {
    let browser: LegacyRendererBrowser | undefined;
    try {
      browser = await dependencies.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
        timeout: RENDER_TIMEOUT_MS,
      });
      const context = await browser.newContext({
        viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
      });
      const page = await context.newPage();
      const renderedSlides: string[] = [];

      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i];
        const htmlContent = `<!DOCTYPE html><html><body><h1>${highlightWords(slide.title, accentColor)}</h1><p>${slide.body}</p></body></html>`;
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

  try {
    const renderFn = dependencies.renderSlide || renderSlideWithImageResponse;
    const renderedSlides: string[] = [];
    for (let i = 0; i < slides.length; i++) {
      const pngBuffer = await renderFn({
        slide: slides[i],
        index: i,
        total: slides.length,
        clientName,
        themeColor,
        textColor,
        accentColor,
      });
      renderedSlides.push(Buffer.from(pngBuffer).toString('base64'));
    }
    return { status: 'rendered', slides: renderedSlides };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown renderer error.';
    console.error('Slide rendering failed:', message);
    return { status: 'failed', error: message };
  }
}
