import { isSafeUrl } from './security';
import { DeliveryStatus } from './delivery-result';
import { isExplicitTestMode } from './runtime-mode';
import { claimDeliveryEffect, finishDeliveryEffect } from './delivery-ledger';

export interface SendInstagramMessageResult {
  success: boolean;
  status: DeliveryStatus;
  simulated?: boolean;
  duplicate?: boolean;
  data?: Record<string, unknown>;
  error?: string;
}

export interface InstagramDeliveryContext {
  clientId?: string;
  objectId?: string;
  effectType?: string;
}

/**
 * Sends a direct response message to an Instagram user via Meta Graph API.
 * Uses endpoint POST https://graph.facebook.com/v19.0/me/messages
 * Supports optional quick_replies (chips/buttons), strict SSRF checks (isSafeUrl),
 * explicit REAL_INSTAGRAM gate, and outbound_delivery_effects ledger tracking.
 */
export async function sendInstagramMessage(
  recipientId: string,
  text: string,
  overridePageToken?: string,
  quickReplies?: string[],
  context?: InstagramDeliveryContext,
): Promise<SendInstagramMessageResult> {
  const token = overridePageToken || process.env.INSTAGRAM_PAGE_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN;

  let deliveryClaimId: string | null = null;
  if (context?.clientId && context?.objectId) {
    try {
      const claim = await claimDeliveryEffect({
        clientId: context.clientId,
        effectType: context.effectType || 'instagram_dm',
        objectId: context.objectId,
        channel: 'instagram',
      });
      if (!claim.claimed) {
        return {
          success: claim.disposition === 'delivered',
          status: claim.disposition === 'delivered' ? 'delivered' : claim.disposition === 'simulated' ? 'simulated' : 'failed',
          duplicate: true,
          error: claim.disposition === 'manual_review' ? 'Delivery is awaiting manual review.' : undefined,
        };
      }
      deliveryClaimId = claim.id;
    } catch (claimErr) {
      console.error('[Instagram Notifier] Failed to claim outbound delivery effect:', claimErr);
    }
  }

  const recordOutcome = async (status: DeliveryStatus, error?: string) => {
    if (!deliveryClaimId || !context?.clientId) return;
    try {
      await finishDeliveryEffect({
        id: deliveryClaimId,
        clientId: context.clientId,
        status,
        error,
      });
    } catch (finishErr) {
      console.error('[Instagram Notifier] Failed to finish outbound delivery effect:', finishErr);
    }
  };

  if (isExplicitTestMode(process.env)) {
    console.log('[Instagram Simulation] Outbound DM simulated; recipient and content omitted from logs.', {
      hasQuickReplies: Boolean(quickReplies?.length),
    });
    await recordOutcome('simulated');
    return {
      success: true,
      status: 'simulated',
      simulated: true,
      data: { recipientId, text, quickReplies },
    };
  }

  if (process.env.REAL_INSTAGRAM !== 'true') {
    const errMsg = 'Real Instagram delivery is disabled (REAL_INSTAGRAM !== true).';
    await recordOutcome('failed', errMsg);
    return { success: false, status: 'failed', error: errMsg };
  }

  if (!token || token.includes('placeholder')) {
    const errMsg = 'Instagram token is not configured.';
    await recordOutcome('failed', errMsg);
    return { success: false, status: 'failed', error: errMsg };
  }

  const endpointUrl = 'https://graph.facebook.com/v19.0/me/messages';

  // SSRF Protection Check (Rule 4)
  const safeCheck = isSafeUrl(endpointUrl);
  if (!safeCheck.safe) {
    console.error(`[Instagram Notifier] Blocked unsafe URL for Meta Graph API: ${safeCheck.reason}`);
    const errMsg = `URL bloqueada por segurança (SSRF): ${safeCheck.reason}`;
    await recordOutcome('failed', errMsg);
    return {
      success: false,
      status: 'failed',
      error: errMsg,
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
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[Instagram Notifier] Meta Graph API responded with error status ${response.status}:`, errText);
      const errMsg = `Meta Graph API Error ${response.status}: ${errText}`;
      await recordOutcome('failed', errMsg);
      return {
        success: false,
        status: 'failed',
        error: errMsg,
      };
    }

    const data = await response.json();
    console.log('[Instagram Notifier] Provider confirmed DM dispatch.');
    await recordOutcome('delivered');
    return {
      success: true,
      status: 'delivered',
      data,
    };
  } catch (error: unknown) {
    console.error('[Instagram Notifier] Network or runtime error sending Instagram DM:', error);
    const errMsg = error instanceof Error ? error.message : 'Internal error sending Instagram message.';
    await recordOutcome('failed', errMsg);
    return {
      success: false,
      status: 'failed',
      error: errMsg,
    };
  }
}
