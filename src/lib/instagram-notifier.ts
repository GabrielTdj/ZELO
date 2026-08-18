import { isSafeUrl } from './security';

export interface SendInstagramMessageResult {
  success: boolean;
  simulated?: boolean;
  data?: Record<string, unknown>;
  error?: string;
}

/**
 * Sends a direct response message to an Instagram user via Meta Graph API.
 * Uses endpoint POST https://graph.facebook.com/v19.0/me/messages
 * Supports optional quick_replies (chips/buttons) and includes strict SSRF checks (isSafeUrl).
 */
export async function sendInstagramMessage(
  recipientId: string,
  text: string,
  overridePageToken?: string,
  quickReplies?: string[]
): Promise<SendInstagramMessageResult> {
  const token = overridePageToken || process.env.INSTAGRAM_PAGE_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN;

  if (!token) {
    console.log(
      `[Instagram Simulation] Reply to IGSID (${recipientId}): "${text}"` +
        (quickReplies && quickReplies.length > 0 ? ` [QuickReplies: ${quickReplies.join(' | ')}]` : '')
    );
    return {
      success: true,
      simulated: true,
      data: { recipientId, text, quickReplies }
    };
  }

  const endpointUrl = `https://graph.facebook.com/v19.0/me/messages`;

  // SSRF Protection Check (Rule 4)
  const safeCheck = isSafeUrl(endpointUrl);
  if (!safeCheck.safe) {
    console.error(`[Instagram Notifier] Blocked unsafe URL for Meta Graph API: ${safeCheck.reason}`);
    return {
      success: false,
      error: `URL bloqueada por segurança (SSRF): ${safeCheck.reason}`
    };
  }

  try {
    const messagePayload: Record<string, unknown> = { text };

    if (quickReplies && quickReplies.length > 0) {
      // Instagram API limits: max 13 quick replies, max 20 chars per title
      const validReplies = quickReplies
        .filter((r) => typeof r === 'string' && r.trim().length > 0)
        .slice(0, 13)
        .map((r, index) => {
          const trimmed = r.trim();
          const title = trimmed.length > 20 ? trimmed.substring(0, 20) : trimmed;
          return {
            content_type: 'text',
            title,
            payload: `QR_${index + 1}_${title}`,
          };
        });

      if (validReplies.length > 0) {
        messagePayload.quick_replies = validReplies;
      }
    }

    const response = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        recipient: { id: recipientId },
        messaging_type: 'RESPONSE',
        message: messagePayload,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[Instagram Notifier] Meta Graph API responded with error status ${response.status}:`, errText);
      return {
        success: false,
        error: `Meta Graph API Error ${response.status}: ${errText}`
      };
    }

    const data = await response.json();
    console.log(`[Instagram Notifier] Successfully dispatched DM to IGSID (${recipientId})`);
    return {
      success: true,
      data
    };
  } catch (error: unknown) {
    console.error('[Instagram Notifier] Network or runtime error sending Instagram DM:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Internal error sending Instagram message.'
    };
  }
}
