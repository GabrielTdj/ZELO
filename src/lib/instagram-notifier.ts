import { isSafeUrl } from '@/lib/security';

export interface SendInstagramMessageResult {
  success: boolean;
  simulated?: boolean;
  data?: any;
  error?: string;
}

/**
 * Sends a direct response message to an Instagram user via Meta Graph API.
 * Uses endpoint POST https://graph.facebook.com/v19.0/me/messages
 * Includes strict SSRF checks (isSafeUrl) before initiating fetch.
 */
export async function sendInstagramMessage(
  recipientId: string,
  text: string,
  overridePageToken?: string
): Promise<SendInstagramMessageResult> {
  const token = overridePageToken || process.env.INSTAGRAM_PAGE_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN;

  if (!token) {
    console.log(`[Instagram Simulation] Reply to IGSID (${recipientId}): "${text}"`);
    return {
      success: true,
      simulated: true,
      data: { recipientId, text }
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
    const response = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text },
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
  } catch (error: any) {
    console.error('[Instagram Notifier] Network or runtime error sending Instagram DM:', error);
    return {
      success: false,
      error: error?.message || 'Internal error sending Instagram message.'
    };
  }
}
