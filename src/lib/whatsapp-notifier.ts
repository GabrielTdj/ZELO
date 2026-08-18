import { supabaseAdmin } from './supabase';
import { isSafeUrl } from './security';
import { BrandIdentity } from '@/types/brand';

const INSTANCE_NAME = 'default'; // In production, this can be customized per client

/**
 * Sends a plain text message via Evolution API
 */
export async function sendWhatsAppText(number: string, text: string): Promise<boolean> {
  const evolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionKey = process.env.EVOLUTION_API_KEY;
  if (!evolutionUrl || !evolutionKey || !process.env.REAL_WHATSAPP || evolutionUrl.includes('placeholder')) {
    console.warn(`[WhatsApp Simulation] To ${number}: "${text}"`);
    return true;
  }

  const sendUrl = `${evolutionUrl}/message/sendText/${INSTANCE_NAME}`;
  const urlCheck = isSafeUrl(sendUrl);
  if (!urlCheck.safe) {
    console.error(`[SSRF Guard] Blocked unsafe sendText URL: ${urlCheck.reason}`);
    return false;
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
      return false;
    }
    return true;
  } catch (error) {
    console.error('Failed to send text via Evolution API:', error);
    return false;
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
  footer?: string
): Promise<boolean> {
  const evolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionKey = process.env.EVOLUTION_API_KEY;

  const validButtons = (buttons || [])
    .filter((b) => typeof b === 'string' && b.trim().length > 0)
    .slice(0, 3)
    .map((b, idx) => ({
      type: 'reply',
      displayText: b.trim().slice(0, 20),
      id: `btn_${idx + 1}`,
    }));

  if (validButtons.length === 0) {
    return sendWhatsAppText(number, text);
  }

  if (!evolutionUrl || !evolutionKey || !process.env.REAL_WHATSAPP || evolutionUrl.includes('placeholder')) {
    console.warn(`[WhatsApp Simulation] Buttons to ${number}: "${text}" [Buttons: ${validButtons.map(b => b.displayText).join(', ')}]`);
    return true;
  }

  const sendButtonsUrl = `${evolutionUrl}/message/sendButtons/${INSTANCE_NAME}`;
  const urlCheck = isSafeUrl(sendButtonsUrl);
  if (!urlCheck.safe) {
    console.error(`[SSRF Guard] Blocked unsafe sendButtons URL: ${urlCheck.reason}`);
    const fallbackText = `${text}\n\n${validButtons.map((b, idx) => `${idx + 1}️⃣ ${b.displayText}`).join('\n')}`;
    return sendWhatsAppText(number, fallbackText);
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
      return sendWhatsAppText(number, fallbackText);
    }
    return true;
  } catch (error) {
    console.warn('Error calling Evolution API sendButtons, falling back to sendWhatsAppText:', error);
    const fallbackText = `${text}\n\n${validButtons.map((b, idx) => `${idx + 1}️⃣ ${b.displayText}`).join('\n')}`;
    return sendWhatsAppText(number, fallbackText);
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
  caption?: string
): Promise<boolean> {
  const evolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionKey = process.env.EVOLUTION_API_KEY;
  if (!evolutionUrl || !evolutionKey || !process.env.REAL_WHATSAPP || evolutionUrl.includes('placeholder')) {
    console.warn(`[WhatsApp Simulation] Sent image to ${number} with caption: "${caption || ''}"`);
    return true;
  }

  const sendUrl = `${evolutionUrl}/message/sendMedia/${INSTANCE_NAME}`;
  const mediaUrlCheck = isSafeUrl(sendUrl);
  if (!mediaUrlCheck.safe) {
    console.error(`[SSRF Guard] Blocked unsafe sendMedia URL: ${mediaUrlCheck.reason}`);
    return false;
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
      return false;
    }
    return true;
  } catch (error) {
    console.error('Failed to send media via Evolution API:', error);
    return false;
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
      .select('name, brand_identity')
      .eq('id', clientId)
      .single();

    if (error || !client) {
      console.error('Failed to fetch client for post notification:', error);
      return;
    }

    const brandIdentity = (client as any)?.brand_identity as BrandIdentity | null;
    const ownerPhone = brandIdentity?.owner_phone;

    if (!ownerPhone) {
      console.warn(`[WhatsApp Notification] Skipping: No owner_phone configured for client "${(client as any)?.name}".`);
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
      await sendWhatsAppMedia(ownerPhone, renderedSlides[0], textPayload);
    } else {
      // Fallback to text message
      await sendWhatsAppText(ownerPhone, textPayload);
    }
  } catch (err) {
    console.error('Error sending post draft notification:', err);
  }
}
