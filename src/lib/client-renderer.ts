/**
 * Client-Side Slide Renderer using HTML Canvas
 * Bypasses server-side Puppeteer rendering by generating 1080x1080 PNG slides directly in the user's browser.
 */

interface Slide {
  slideNumber: number;
  title: string;
  body: string;
}

interface RenderDraft {
  slides?: Slide[];
  themeColor?: string;
  textColor?: string;
  accentColor?: string;
  postType?: string;
}

/**
 * Utility to lighten/darken hex colors for gradients (replicated from server-renderer)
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
 * Utility to convert Hex color to RGBA for transparent gradients
 */
function hexToRgba(hex: string, opacity: number): string {
  let cleaned = hex.replace('#', '');
  if (cleaned.length === 3) {
    cleaned = cleaned.split('').map(c => c + c).join('');
  }
  if (cleaned.length !== 6) {
    return `rgba(0, 0, 0, ${opacity})`;
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/**
 * Draws text word-by-word with wrapping, and highlights the last two words of the text in accentColor.
 * Returns the height of the rendered block.
 */
function drawTitleText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  accentColor: string,
  textColor: string
): number {
  const words = text.split(' ');
  const totalWords = words.length;

  let currentLine: string[] = [];
  const lines: string[][] = [];

  // 1. Group words into wrapped lines
  for (let i = 0; i < totalWords; i++) {
    const testLine = [...currentLine, words[i]].join(' ');
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = [words[i]];
    } else {
      currentLine.push(words[i]);
    }
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  // 2. Draw lines, coloring the last 2 words of the entire text in accentColor
  let wordCounter = 0;
  let currentY = y;

  for (let l = 0; l < lines.length; l++) {
    const lineWords = lines[l];
    let currentX = x;

    for (let w = 0; w < lineWords.length; w++) {
      const word = lineWords[w];
      const overallWordIndex = wordCounter;
      wordCounter++;

      // Highlight the last 2 words of the entire title
      const isHighlighted = overallWordIndex >= totalWords - 2 && totalWords > 2;
      ctx.fillStyle = isHighlighted ? accentColor : textColor;

      ctx.fillText(word, currentX, currentY);
      const wordWidth = ctx.measureText(word).width;
      const spaceWidth = ctx.measureText(' ').width;

      currentX += wordWidth + spaceWidth;
    }
    currentY += lineHeight;
  }

  return currentY - y;
}

/**
 * Draws standard body text with wrapping.
 * Returns the height of the rendered block.
 */
function drawBodyText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  textColor: string
): number {
  const words = text.split(' ');
  let currentLine = '';
  let currentY = y;

  ctx.fillStyle = textColor;

  for (let i = 0; i < words.length; i++) {
    const testLine = currentLine ? currentLine + ' ' + words[i] : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      ctx.fillText(currentLine, x, currentY);
      currentLine = words[i];
      currentY += lineHeight;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    ctx.fillText(currentLine, x, currentY);
    currentY += lineHeight;
  }

  return currentY - y;
}

/**
 * Renders all slides in the browser and returns them as an array of Base64-encoded PNG strings.
 */
export async function renderSlidesClientSide(draft: RenderDraft, clientName: string): Promise<string[]> {
  const slides = draft.slides || [];
  if (slides.length === 0) return [];

  // Wait for Google Fonts to load to ensure Outfit font is applied correctly
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch (e) {
      console.warn('Failed to wait for document fonts:', e);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create 2D canvas context.');
  }

  const themeColor = draft.themeColor || '#0f172a';
  const textColor = draft.textColor || '#f8fafc';
  const accentColor = draft.accentColor || '#38bdf8';

  const base64Slides: string[] = [];

  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];

    // Clear canvas
    ctx.clearRect(0, 0, 1080, 1080);

    // 1. Draw Background Radial Gradient
    const bgGradient = ctx.createRadialGradient(108, 216, 0, 108, 216, 1080);
    bgGradient.addColorStop(0, themeColor);
    bgGradient.addColorStop(1, adjustColorBrightness(themeColor, -20));
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, 1080, 1080);

    // 2. Draw Top-Right Blur Glow Blob
    const glowGradient = ctx.createRadialGradient(1080, 0, 0, 1080, 0, 600);
    glowGradient.addColorStop(0, hexToRgba(accentColor, 0.15));
    glowGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glowGradient;
    ctx.fillRect(0, 0, 1080, 1080);

    // 3. Draw Header
    // Client Name with linear gradient text
    ctx.font = '600 26px "Outfit", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const brandName = clientName.toUpperCase();
    const brandWidth = ctx.measureText(brandName).width;

    const textGrad = ctx.createLinearGradient(90, 120, 90 + brandWidth, 120);
    textGrad.addColorStop(0, textColor);
    textGrad.addColorStop(1, accentColor);
    ctx.fillStyle = textGrad;

    // Apply letterSpacing if supported by the browser context
    if ('letterSpacing' in ctx) {
      (ctx as unknown as { letterSpacing: string }).letterSpacing = '2px';
    }
    ctx.fillText(brandName, 90, 120);

    // Reset letter spacing for subsequent text
    if ('letterSpacing' in ctx) {
      (ctx as unknown as { letterSpacing: string }).letterSpacing = '0px';
    }

    // Right Header Label
    ctx.font = '500 26px "Outfit", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = adjustColorBrightness(textColor, -30);
    ctx.fillText('Marketing Automático', 990, 120);

    // Header Divider Line
    ctx.beginPath();
    ctx.moveTo(90, 150);
    ctx.lineTo(990, 150);
    ctx.lineWidth = 2;
    ctx.strokeStyle = adjustColorBrightness(themeColor, 15);
    ctx.stroke();

    // 4. Draw Footer
    // Left CTA hint
    ctx.font = '600 24px "Outfit", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = adjustColorBrightness(textColor, -35);
    const ctaText = i === slides.length - 1 ? '👉 Entre em contato pelo link no perfil!' : '👉 Arraste para o lado';
    ctx.fillText(ctaText, 90, 990);

    // Right Page Number Pill
    const pageNumText = `${i + 1}/${slides.length}`;
    ctx.font = '700 24px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    
    // Draw pill background rect
    const pillWidth = ctx.measureText(pageNumText).width + 36;
    const pillHeight = 44;
    const pillX = 990 - pillWidth;
    const pillY = 990 - pillHeight / 2;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;

    // Draw rounded rect manually or via roundRect
    ctx.beginPath();
    const extendedCtx = ctx as CanvasRenderingContext2D & { roundRect?: (x: number, y: number, w: number, h: number, r: number) => void };
    if (typeof extendedCtx.roundRect === 'function') {
      extendedCtx.roundRect(pillX, pillY - 4, pillWidth, pillHeight, 22);
    } else {
      ctx.rect(pillX, pillY - 4, pillWidth, pillHeight); // Fallback
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = adjustColorBrightness(textColor, -35);
    ctx.fillText(pageNumText, pillX + pillWidth / 2, 990 + 2);

    // 5. Draw Content Box (Title and Body)
    // Draw Title (Font size 64px, Extra Bold, Line height 80px)
    ctx.font = '800 64px "Outfit", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const titleY = 300;
    const titleHeight = drawTitleText(
      ctx,
      slide.title,
      90,
      titleY,
      900, // 1080 - 90*2
      80, // Line height
      accentColor,
      textColor
    );

    // Draw Body (Font size 34px, Regular, Line height 54px)
    ctx.font = '400 34px "Outfit", sans-serif';
    const bodyY = titleY + titleHeight + 36;
    drawBodyText(
      ctx,
      slide.body,
      90,
      bodyY,
      900, // Max width
      54, // Line height
      adjustColorBrightness(textColor, -10)
    );

    // Convert Canvas to Base64 PNG (remove 'data:image/png;base64,' prefix)
    const dataUrl = canvas.toDataURL('image/png');
    const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
    base64Slides.push(base64Data);
  }

  return base64Slides;
}

export interface AdCreativeDraft {
  headline: string;
  subtitle: string;
  ctaText: string;
  themeColor?: string;
  textColor?: string;
  accentColor?: string;
  badge?: string;
}

/**
 * Renders a single Ad banner (1:1 Feed or 9:16 Reels/Stories) and returns it as a Base64-encoded PNG string.
 */
export async function renderAdCreativeClientSide(
  draft: AdCreativeDraft,
  clientName: string,
  aspectRatio: '1:1' | '9:16' = '1:1'
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch (e) {
      console.warn('Failed to wait for document fonts:', e);
    }
  }

  const canvas = document.createElement('canvas');
  const width = 1080;
  const height = aspectRatio === '9:16' ? 1920 : 1080;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create 2D canvas context.');

  const themeColor = draft.themeColor || '#0f172a';
  const textColor = draft.textColor || '#ffffff';
  const accentColor = draft.accentColor || '#38bdf8';

  // 1. Draw Radial Gradient Background
  const bgGrad = ctx.createRadialGradient(width / 2, height / 3, 0, width / 2, height / 3, height);
  bgGrad.addColorStop(0, themeColor);
  bgGrad.addColorStop(1, adjustColorBrightness(themeColor, -25));
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Draw Glow Orb Accent
  const glowGrad = ctx.createRadialGradient(width * 0.85, height * 0.2, 0, width * 0.85, height * 0.2, width * 0.6);
  glowGrad.addColorStop(0, hexToRgba(accentColor, 0.25));
  glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, width, height);

  // 3. Draw Header
  const padX = 90;
  const currentY = aspectRatio === '9:16' ? 180 : 120;

  ctx.font = '800 32px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accentColor;
  ctx.fillText(clientName.toUpperCase(), padX, currentY);

  ctx.font = '700 24px "Outfit", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = adjustColorBrightness(textColor, -20);
  ctx.fillText(draft.badge || 'PATROCINADO', width - padX, currentY);

  // Divider Line
  const divY = currentY + 35;
  ctx.beginPath();
  ctx.moveTo(padX, divY);
  ctx.lineTo(width - padX, divY);
  ctx.lineWidth = 2;
  ctx.strokeStyle = adjustColorBrightness(themeColor, 20);
  ctx.stroke();

  // 4. Headline
  const titleY = divY + (aspectRatio === '9:16' ? 180 : 100);
  ctx.font = aspectRatio === '9:16' ? '800 72px "Outfit", sans-serif' : '800 64px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const titleHeight = drawTitleText(
    ctx,
    draft.headline,
    padX,
    titleY,
    width - padX * 2,
    aspectRatio === '9:16' ? 90 : 80,
    accentColor,
    textColor
  );

  // 5. Subtitle
  const bodyY = titleY + titleHeight + (aspectRatio === '9:16' ? 50 : 30);
  ctx.font = aspectRatio === '9:16' ? '400 40px "Outfit", sans-serif' : '400 34px "Outfit", sans-serif';
  drawBodyText(
    ctx,
    draft.subtitle,
    padX,
    bodyY,
    width - padX * 2,
    aspectRatio === '9:16' ? 60 : 50,
    adjustColorBrightness(textColor, -15)
  );

  // 6. CTA Button Badge
  const btnHeight = aspectRatio === '9:16' ? 110 : 90;
  const btnY = height - (aspectRatio === '9:16' ? 240 : 160) - btnHeight;
  const btnWidth = width - padX * 2;

  ctx.shadowColor = hexToRgba(accentColor, 0.4);
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;

  ctx.fillStyle = accentColor;
  const extendedCtx = ctx as CanvasRenderingContext2D & { roundRect?: (x: number, y: number, w: number, h: number, r: number) => void };
  ctx.beginPath();
  if (typeof extendedCtx.roundRect === 'function') {
    extendedCtx.roundRect(padX, btnY, btnWidth, btnHeight, btnHeight / 2);
  } else {
    ctx.rect(padX, btnY, btnWidth, btnHeight);
  }
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.font = aspectRatio === '9:16' ? '800 38px "Outfit", sans-serif' : '800 32px "Outfit", sans-serif';
  ctx.fillStyle = themeColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(draft.ctaText || 'Falar no WhatsApp', width / 2, btnY + btnHeight / 2);

  // Footer Tagline
  ctx.font = '600 22px "Outfit", sans-serif';
  ctx.fillStyle = adjustColorBrightness(textColor, -40);
  ctx.fillText('Zelo.AI • Automação de Marketing & Atendimento', width / 2, height - (aspectRatio === '9:16' ? 100 : 60));

  const dataUrl = canvas.toDataURL('image/png');
  return dataUrl.replace(/^data:image\/png;base64,/, '');
}

