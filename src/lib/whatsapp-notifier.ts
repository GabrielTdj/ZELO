import { supabaseAdmin } from './supabase-admin';
import { isSafeUrl } from './security';
import { BrandIdentity } from '@/types/brand';
import { DeliveryResult } from './delivery-result';
import { resolveTestRuntimeBoundary } from './runtime-mode';

function resolveWhatsAppTestBoundary(): DeliveryResult | null {
  const boundary = resolveTestRuntimeBoundary(process.env);
  if (boundary === 'isolated') {
    console.warn('[WhatsApp Simulation] Outbound message simulated; recipient and content omitted from logs.');
    return { status: 'simulated', provider: 'evolution' };
  }
  if (boundary === 'unsafe') {
    return { status: 'failed', provider: 'evolution', error: 'Test runtime is not network-isolated.' };
  }
  return null;
}

/**
 * Sends a plain text message via Evolution API
 */
export async function sendWhatsAppText(number: string, text: string, instanceName?: string): Promise<DeliveryResult> {
  const testResult = resolveWhatsAppTestBoundary();
  if (testResult) return testResult;

  // Real credentials are consulted only outside a requested test runtime.
  const evolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionKey = process.env.EVOLUTION_API_KEY;
  if (!evolutionUrl || !evolutionKey || process.env.REAL_WHATSAPP !== 'true' || evolutionUrl.includes('placeholder') || !instanceName) {
    return { status: 'failed', provider: 'evolution', error: 'Evolution transport or tenant instance is not configured.' };
  }

  const sendUrl = `${evolutionUrl}/message/sendText/${encodeURIComponent(instanceName)}`;
  const urlCheck = isSafeUrl(sendUrl);
  if (!urlCheck.safe) {
    console.error(`[SSRF Guard] Blocked unsafe sendText URL: ${urlCheck.reason}`);
    return { status: 'failed', provider: 'evolution', error: urlCheck.reason || 'Unsafe Evolution URL.' };
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(sendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': evolutionKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        number,
        options: {
          delay: 1000,
          presence: 'composing',
        },
        textMessage: { text },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`Evolution API sendText failed: Status ${response.status}`, errText);
      return { status: 'failed', provider: 'evolution', error: `Evolution HTTP ${response.status}` };
    }
    return { status: 'delivered', provider: 'evolution' };
  } catch (error) {
    console.error('Failed to send text via Evolution API:', error);
    return { status: 'failed', provider: 'evolution', error: error instanceof Error ? error.message : 'Evolution request failed.' };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Sends an interactive button message via Evolution API with graceful fallback to numbered text.
 * Max 3 buttons on WhatsApp, up to 20 characters per button text.
 */
export async function sendWhatsAppButtons(
  number: string,
  text: string,
  buttons: string[],
  title?: string,
  footer?: string,
  instanceName?: string
): Promise<DeliveryResult> {
  const validButtons = (buttons || [])
    .filter((b) => typeof b === 'string' && b.trim().length > 0)
    .slice(0, 3)
    .map((b, idx) => ({
      type: 'reply',
      displayText: b.trim().slice(0, 20),
      id: `btn_${idx + 1}`,
    }));

  if (validButtons.length === 0) {
    return sendWhatsAppText(number, text, instanceName);
  }

  const testResult = resolveWhatsAppTestBoundary();
  if (testResult) return testResult;

  const evolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionKey = process.env.EVOLUTION_API_KEY;
  if (!evolutionUrl || !evolutionKey || process.env.REAL_WHATSAPP !== 'true' || evolutionUrl.includes('placeholder') || !instanceName) {
    return { status: 'failed', provider: 'evolution', error: 'Evolution transport or tenant instance is not configured.' };
  }

  const sendButtonsUrl = `${evolutionUrl}/message/sendButtons/${encodeURIComponent(instanceName)}`;
  const urlCheck = isSafeUrl(sendButtonsUrl);
  if (!urlCheck.safe) {
    console.error(`[SSRF Guard] Blocked unsafe sendButtons URL: ${urlCheck.reason}`);
    const fallbackText = `${text}\n\n${validButtons.map((b, idx) => `${idx + 1}️⃣ ${b.displayText}`).join('\n')}`;
    return sendWhatsAppText(number, fallbackText, instanceName);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(sendButtonsUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: evolutionKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        number,
        title: title || '',
        description: text,
        footer: footer || 'Zelo.AI',
        buttons: validButtons,
        options: {
          delay: 1000,
          presence: 'composing',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn(`Evolution API sendButtons returned ${response.status} (${errText}). Gracefully falling back to formatted text.`);
      const fallbackText = `${text}\n\n${validButtons.map((b, idx) => `${idx + 1}️⃣ ${b.displayText}`).join('\n')}`;
      return sendWhatsAppText(number, fallbackText, instanceName);
    }
    return { status: 'delivered', provider: 'evolution' };
  } catch (error) {
    console.warn('Error calling Evolution API sendButtons, falling back to sendWhatsAppText:', error);
    const fallbackText = `${text}\n\n${validButtons.map((b, idx) => `${idx + 1}️⃣ ${b.displayText}`).join('\n')}`;
    return sendWhatsAppText(number, fallbackText, instanceName);
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Sends an image or media message via Evolution API
 * @param number Destination number
 * @param mediaBase64 Base64 string of the image (without data prefix, or with it)
 * @param caption Optional caption for the media
 */
export async function sendWhatsAppMedia(
  number: string,
  mediaBase64: string,
  caption?: string,
  instanceName?: string
): Promise<DeliveryResult> {
  const testResult = resolveWhatsAppTestBoundary();
  if (testResult) return testResult;

  const evolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionKey = process.env.EVOLUTION_API_KEY;
  if (!evolutionUrl || !evolutionKey || process.env.REAL_WHATSAPP !== 'true' || evolutionUrl.includes('placeholder') || !instanceName) {
    return { status: 'failed', provider: 'evolution', error: 'Evolution transport or tenant instance is not configured.' };
  }

  const sendUrl = `${evolutionUrl}/message/sendMedia/${encodeURIComponent(instanceName)}`;
  const mediaUrlCheck = isSafeUrl(sendUrl);
  if (!mediaUrlCheck.safe) {
    console.error(`[SSRF Guard] Blocked unsafe sendMedia URL: ${mediaUrlCheck.reason}`);
    return { status: 'failed', provider: 'evolution', error: mediaUrlCheck.reason || 'Unsafe Evolution URL.' };
  }
  
  // Format base64 appropriately with standard data URI prefix if not present
  let formattedMedia = mediaBase64;
  if (!formattedMedia.startsWith('data:')) {
    formattedMedia = `data:image/png;base64,${formattedMedia}`;
  }

  try {
    const response = await fetch(sendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': evolutionKey,
      },
      body: JSON.stringify({
        number,
        options: {
          delay: 1500,
          presence: 'composing',
        },
        mediaMessage: {
          mediatype: 'image',
          fileName: 'slide.png',
          media: formattedMedia,
          caption: caption || '',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`Evolution API sendMedia failed: Status ${response.status}`, errText);
      return { status: 'failed', provider: 'evolution', error: `Evolution HTTP ${response.status}` };
    }
    return { status: 'delivered', provider: 'evolution' };
  } catch (error) {
    console.error('Failed to send media via Evolution API:', error);
    return { status: 'failed', provider: 'evolution', error: error instanceof Error ? error.message : 'Evolution request failed.' };
  }
}

/**
 * Sends a post review notification to the client owner's WhatsApp number.
 * Sends the first slide as an image and provides instructions to approve or edit.
 */
export async function notifyClientOfPostDraft(clientId: string, post: { id: string; content_draft: Record<string, unknown> | null }): Promise<void> {
  try {
    // 1. Fetch client details to get owner_phone
    const { data: client, error } = await supabaseAdmin
      .from('clients')
      .select('name, brand_identity, slug')
      .eq('id', clientId)
      .single();

    if (error || !client) {
      console.error('Failed to fetch client for post notification:', error);
      return;
    }

    const brandIdentity = (client as any)?.brand_identity as BrandIdentity | null;
    const ownerPhone = brandIdentity?.owner_phone;

    if (!ownerPhone) {
      console.warn('[WhatsApp Notification] Skipping: no owner phone is configured for the tenant.');
      return;
    }

    const draft = (post.content_draft || {}) as {
      slides?: Array<{ title?: string; body?: string }>;
      caption?: string;
      rendered_slides?: string[];
    };
    const slides = draft.slides || [];
    const firstSlideText = slides[0] ? `*Slide 1: ${slides[0].title || ''}*\n${slides[0].body || ''}` : '';

    const textPayload = `📢 *Zelo.AI: Novo Rascunho de Post Gerado!*\n\n` +
      `Aqui está o rascunho do post para sua revisão:\n\n` +
      `📝 *Legenda:*\n${draft.caption || ''}\n\n` +
      `${firstSlideText ? `${firstSlideText}\n\n` : ''}` +
      `💡 *Como responder:*\n` +
      `• Para aprovar o post, responda: *Aprovar*\n` +
      `• Para alterar o post, descreva suas alterações (ex: *"mude o título do slide 1 para..."*) e eu atualizarei a copy e as imagens automaticamente.`;

    const renderedSlides = draft.rendered_slides || [];
    
    if (renderedSlides.length > 0) {
      // Send the first slide image with the caption notification
      await sendWhatsAppMedia(ownerPhone, renderedSlides[0], textPayload, (client as any).slug);
    } else {
      // Fallback to text message
      await sendWhatsAppText(ownerPhone, textPayload, (client as any).slug);
    }
  } catch (err) {
    console.error('Error sending post draft notification:', err);
  }
}
