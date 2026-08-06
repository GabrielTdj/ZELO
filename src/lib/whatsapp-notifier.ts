import { supabaseAdmin } from './supabase';
import { isSafeUrl } from './security';

const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL;
const EVOLUTION_API_KEY = process.env.EVOLUTION_API_KEY;
const INSTANCE_NAME = 'default'; // In production, this can be customized per client

/**
 * Sends a plain text message via Evolution API
 */
export async function sendWhatsAppText(number: string, text: string): Promise<boolean> {
  if (!EVOLUTION_API_URL || !EVOLUTION_API_KEY) {
    console.warn(`[WhatsApp Simulation] To ${number}: "${text}"`);
    return true;
  }

  const sendUrl = `${EVOLUTION_API_URL}/message/sendText/${INSTANCE_NAME}`;
  const urlCheck = isSafeUrl(sendUrl);
  if (!urlCheck.safe) {
    console.error(`[SSRF Guard] Blocked unsafe sendText URL: ${urlCheck.reason}`);
    return false;
  }
  try {
    const response = await fetch(sendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': EVOLUTION_API_KEY,
      },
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
  if (!EVOLUTION_API_URL || !EVOLUTION_API_KEY) {
    console.warn(`[WhatsApp Simulation] Sent image to ${number} with caption: "${caption || ''}"`);
    return true;
  }

  const sendUrl = `${EVOLUTION_API_URL}/message/sendMedia/${INSTANCE_NAME}`;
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
        'apikey': EVOLUTION_API_KEY,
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
export async function notifyClientOfPostDraft(clientId: string, post: { id: string; content_draft: any }): Promise<void> {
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

    const brandIdentity = client.brand_identity as any;
    const ownerPhone = brandIdentity?.owner_phone;

    if (!ownerPhone) {
      console.warn(`[WhatsApp Notification] Skipping: No owner_phone configured for client "${client.name}".`);
      return;
    }

    const draft = post.content_draft;
    const slides = draft.slides || [];
    const firstSlideText = slides[0] ? `*Slide 1: ${slides[0].title}*\n${slides[0].body}` : '';

    const textPayload = `📢 *Zelo.AI: Novo Rascunho de Post Gerado!*\n\n` +
      `Aqui está o rascunho do post para sua revisão:\n\n` +
      `📝 *Legenda:*\n${draft.caption}\n\n` +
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
