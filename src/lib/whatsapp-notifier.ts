import crypto from 'node:crypto';
import { supabaseAdmin } from './supabase-admin';
import { isSafeUrl } from './security';
import { BrandIdentity } from '@/types/brand';
import { DeliveryResult } from './delivery-result';
import { resolveTestRuntimeBoundary, isPilotMode } from './runtime-mode';
import { validateWhatsAppPhoneNumber } from './phone-normalizer';

export function isEvolutionDisconnected(status: number, errText: string): boolean {
  let isDisconnected = false;
  try {
    const errJson = JSON.parse(errText);
    const errStr = JSON.stringify(errJson).toLowerCase();
    if (
      errStr.includes('not connected') ||
      errStr.includes('connection closed') ||
      errStr.includes('device_removed') ||
      errStr.includes('qr') ||
      errStr.includes('disconnected') ||
      errStr.includes('instance not found') ||
      errStr.includes('"state":"close"') ||
      errStr.includes('"state":"connecting"') ||
      errStr.includes('"state": "close"') ||
      errStr.includes('"state": "connecting"') ||
      errStr.includes('close') ||
      (status === 404 && (errStr.includes('not found') || errStr.includes('instance'))) ||
      (status === 400 && (errStr.includes('connected') || errStr.includes('instance') || errStr.includes('session'))) ||
      (status === 500 && (errStr.includes('connection') || errStr.includes('disconnected') || errStr.includes('instance') || errStr.includes('session')))
    ) {
      isDisconnected = true;
    }
  } catch {
    const lower = errText.toLowerCase();
    if (
      lower.includes('not connected') ||
      lower.includes('connection closed') ||
      lower.includes('device_removed') ||
      lower.includes('disconnected') ||
      lower.includes('instance not found') ||
      lower.includes('close') ||
      lower.includes('qr') ||
      (status === 404 && (lower.includes('not found') || lower.includes('instance'))) ||
      (status === 400 && (lower.includes('connected') || lower.includes('instance') || lower.includes('session'))) ||
      (status === 500 && (lower.includes('connection') || lower.includes('disconnected') || lower.includes('instance') || lower.includes('session')))
    ) {
      isDisconnected = true;
    }
  }
  return isDisconnected;
}

function resolveWhatsAppTestBoundary(): DeliveryResult | null {
  const boundary = resolveTestRuntimeBoundary(process.env, 'evolution');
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

  // Phone number sanitization and validation guardrail (DDI + DDD)
  const phoneValidation = validateWhatsAppPhoneNumber(number);
  if (!phoneValidation.valid) {
    return {
      status: 'failed',
      provider: 'evolution',
      error: phoneValidation.error || 'Invalid phone number: missing or invalid DDI/DDD.',
    };
  }
  const cleanNumber = phoneValidation.normalized!;

  const isPilot = isPilotMode(process.env);
  const rawEvolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionUrl = rawEvolutionUrl ? rawEvolutionUrl.replace(/\/+$/, '') : undefined;
  const evolutionKey = process.env.EVOLUTION_API_KEY;
  const targetInstance = instanceName || process.env.EVOLUTION_INSTANCE_NAME;
  const isRealAllowed = process.env.REAL_WHATSAPP === 'true' || isPilot;

  if (!evolutionUrl || !evolutionKey || !isRealAllowed || evolutionUrl.includes('placeholder') || !targetInstance) {
    return { status: 'failed', provider: 'evolution', error: 'Evolution transport or tenant instance is not configured.' };
  }

  const sendUrl = `${evolutionUrl}/message/sendText/${encodeURIComponent(targetInstance)}`;
  const urlCheck = isSafeUrl(sendUrl);
  if (!urlCheck.safe) {
    console.error(`[SSRF Guard] Blocked unsafe sendText URL: ${urlCheck.reason}`);
    return { status: 'failed', provider: 'evolution', error: urlCheck.reason || 'Unsafe Evolution URL.' };
  }

  const controller = new AbortController();
  const timeoutMs = isPilot ? 15000 : 5000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(sendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': evolutionKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        number: cleanNumber,
        text,
        textMessage: { text },
        options: {
          delay: 1000,
          presence: 'composing',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`Evolution API sendText failed: Status ${response.status}`, errText);

      if (isEvolutionDisconnected(response.status, errText)) {
        return {
          status: 'failed',
          provider: 'evolution',
          error: 'Evolution instance is disconnected or QR code expired.',
          reason: 'INSTANCE_DISCONNECTED',
        };
      }

      return { status: 'failed', provider: 'evolution', error: `Evolution HTTP ${response.status}` };
    }

    // Extract message ID
    let messageId: string | undefined;
    try {
      const data = await response.json();
      messageId = data?.key?.id || data?.data?.key?.id || data?.messageId || data?.id || undefined;
    } catch {
      // Body may not be JSON
    }

    // Persist delivered message into Supabase clinic messages (chat_sessions and outbound_delivery_effects)
    try {
      const { data: client } = await supabaseAdmin
        .from('clients')
        .select('id')
        .eq('slug', targetInstance)
        .maybeSingle();

      let clientId = client?.id;
      if (!clientId && targetInstance && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetInstance)) {
        clientId = targetInstance;
      }
      if (clientId) {
        const { data: existingSession } = await supabaseAdmin
          .from('chat_sessions')
          .select('id, history, state')
          .eq('client_id', clientId)
          .eq('lead_phone', cleanNumber)
          .eq('channel', 'whatsapp')
          .maybeSingle();

        const messageEntry = {
          role: 'model',
          text,
          messageId: messageId || null,
          timestamp: new Date().toISOString(),
          status: 'delivered',
        };

        if (existingSession) {
          const currentHistory = Array.isArray(existingSession.history) ? existingSession.history : [];
          const updatedHistory = [...currentHistory, messageEntry].slice(-20);
          await supabaseAdmin
            .from('chat_sessions')
            .update({
              history: updatedHistory,
              last_interaction_by: 'model',
              last_message_at: new Date().toISOString(),
              state: {
                ...(typeof existingSession.state === 'object' && existingSession.state !== null ? existingSession.state : {}),
                last_message_id: messageId,
                outbound_delivery_status: 'delivered',
              },
              updated_at: new Date().toISOString(),
            })
            .eq('id', existingSession.id);
        } else {
          await supabaseAdmin
            .from('chat_sessions')
            .insert({
              client_id: clientId,
              lead_phone: cleanNumber,
              channel: 'whatsapp',
              history: [messageEntry],
              state: {
                status: 'qualifying',
                last_message_id: messageId,
                outbound_delivery_status: 'delivered',
              },
              last_interaction_by: 'model',
              last_message_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            });
        }

        const effectKey = crypto.createHash('sha256')
          .update(`${clientId}|whatsapp_text|${messageId || Date.now()}`)
          .digest('hex');

        await supabaseAdmin
          .from('outbound_delivery_effects')
          .insert({
            client_id: clientId,
            effect_key: effectKey,
            effect_type: 'whatsapp_text',
            object_id: messageId || `msg_${Date.now()}`,
            channel: 'whatsapp',
            status: 'delivered',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
      }
    } catch (persistErr) {
      console.error('[WhatsApp Notifier] Supabase message persistence error:', persistErr);
    }

    return {
      status: 'delivered',
      provider: 'evolution',
      providerMessageId: messageId,
    };
  } catch (error) {
    console.error('Failed to send text via Evolution API:', error);
    return {
      status: 'failed',
      provider: 'evolution',
      error: error instanceof Error ? error.message : 'Evolution request failed.',
    };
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

  const phoneValidation = validateWhatsAppPhoneNumber(number);
  if (!phoneValidation.valid) {
    return {
      status: 'failed',
      provider: 'evolution',
      error: phoneValidation.error || 'Invalid phone number: missing or invalid DDI/DDD.',
    };
  }
  const cleanNumber = phoneValidation.normalized!;

  const isPilot = isPilotMode(process.env);
  const rawEvolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionUrl = rawEvolutionUrl ? rawEvolutionUrl.replace(/\/+$/, '') : undefined;
  const evolutionKey = process.env.EVOLUTION_API_KEY;
  const targetInstance = instanceName || process.env.EVOLUTION_INSTANCE_NAME;
  const isRealAllowed = process.env.REAL_WHATSAPP === 'true' || isPilot;

  if (!evolutionUrl || !evolutionKey || !isRealAllowed || evolutionUrl.includes('placeholder') || !targetInstance) {
    return { status: 'failed', provider: 'evolution', error: 'Evolution transport or tenant instance is not configured.' };
  }

  const sendButtonsUrl = `${evolutionUrl}/message/sendButtons/${encodeURIComponent(targetInstance)}`;
  const urlCheck = isSafeUrl(sendButtonsUrl);
  if (!urlCheck.safe) {
    console.error(`[SSRF Guard] Blocked unsafe sendButtons URL: ${urlCheck.reason}`);
    const fallbackText = `${text}\n\n${validButtons.map((b, idx) => `${idx + 1}️⃣ ${b.displayText}`).join('\n')}`;
    return sendWhatsAppText(number, fallbackText, targetInstance);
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
        number: cleanNumber,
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
      return sendWhatsAppText(number, fallbackText, targetInstance);
    }
    return { status: 'delivered', provider: 'evolution' };
  } catch (error) {
    console.warn('Error calling Evolution API sendButtons, falling back to sendWhatsAppText:', error);
    const fallbackText = `${text}\n\n${validButtons.map((b, idx) => `${idx + 1}️⃣ ${b.displayText}`).join('\n')}`;
    return sendWhatsAppText(number, fallbackText, targetInstance);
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

  const phoneValidation = validateWhatsAppPhoneNumber(number);
  if (!phoneValidation.valid) {
    return {
      status: 'failed',
      provider: 'evolution',
      error: phoneValidation.error || 'Invalid phone number: missing or invalid DDI/DDD.',
    };
  }
  const cleanNumber = phoneValidation.normalized!;

  const isPilot = isPilotMode(process.env);
  const rawEvolutionUrl = process.env.EVOLUTION_API_URL;
  const evolutionUrl = rawEvolutionUrl ? rawEvolutionUrl.replace(/\/+$/, '') : undefined;
  const evolutionKey = process.env.EVOLUTION_API_KEY;
  const targetInstance = instanceName || process.env.EVOLUTION_INSTANCE_NAME;
  const isRealAllowed = process.env.REAL_WHATSAPP === 'true' || isPilot;

  if (!evolutionUrl || !evolutionKey || !isRealAllowed || evolutionUrl.includes('placeholder') || !targetInstance) {
    return { status: 'failed', provider: 'evolution', error: 'Evolution transport or tenant instance is not configured.' };
  }

  const sendUrl = `${evolutionUrl}/message/sendMedia/${encodeURIComponent(targetInstance)}`;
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
        number: cleanNumber,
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
