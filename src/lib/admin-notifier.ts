import { isSafeUrl } from '@/lib/security';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';

export interface AdminNotificationPayload {
  clientId?: string;
  clientName?: string;
  leadName?: string;
  leadPhone: string;
  channel?: 'whatsapp' | 'instagram' | string;
  reason?: string;
  triggerReason: 'hot_lead' | 'escalated';
  sessionId?: string;
  ownerPhone?: string;
  adminWebhookUrl?: string;
}

export interface AdminNotifierResult {
  success: boolean;
  webhookSent?: boolean;
  whatsappSent?: boolean;
  skipped?: boolean;
  reason?: string;
  error?: string;
}

/**
 * Sends a real-time admin notification when a lead is qualified as "Quente" (high intent)
 * or when a chat session transitions to `status = 'escalated'`.
 *
 * Channel & Transport Support:
 * 1. Generic Webhooks (Discord, Slack, Make/n8n) via ADMIN_NOTIFICATION_WEBHOOK_URL or payload.adminWebhookUrl
 * 2. WhatsApp Admin via Evolution API using ADMIN_PHONE_NUMBER or payload.ownerPhone
 *
 * Invariants:
 * - If both webhook URL and phone number are missing, logs an info line and returns gracefully without throwing.
 * - Performs strict SSRF URL validation (`isSafeUrl()`) before initiating fetch calls.
 * - Entire execution is safe and wrapped in try/catch to ensure caller promises never fail.
 */
export async function notifyAdmin(
  payload: AdminNotificationPayload
): Promise<AdminNotifierResult> {
  try {
    const webhookUrl = (payload.adminWebhookUrl || process.env.ADMIN_NOTIFICATION_WEBHOOK_URL || '').trim();
    const adminPhone = (payload.ownerPhone || process.env.ADMIN_PHONE_NUMBER || '').trim();

    if (!webhookUrl && !adminPhone) {
      console.log(
        `[Admin Notifier] Neither ADMIN_NOTIFICATION_WEBHOOK_URL nor ADMIN_PHONE_NUMBER configured. Skipping notification gracefully for lead ${payload.leadPhone}.`
      );
      return {
        success: true,
        skipped: true,
        reason: 'No admin notification webhook URL or phone number configured.',
      };
    }

    const clientName = payload.clientName || 'Zelo.AI';
    const leadName = payload.leadName || 'Lead sem nome';
    const channel = payload.channel || 'whatsapp';
    const reason = payload.reason || 'Não informada';
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'https://zelo.ai');
    const dashboardUrl = payload.sessionId
      ? `${baseUrl}/dashboard/chat?sessionId=${payload.sessionId}`
      : `${baseUrl}/dashboard/chat`;

    const isHotLead = payload.triggerReason === 'hot_lead';
    const titleText = isHotLead
      ? '🔥 Lead Quente Identificado!'
      : '🚨 Atendimento Escalado para Humano';

    const formattedMessageText = `${titleText}

🏢 *Cliente:* ${clientName}
👤 *Lead:* ${leadName}
📱 *Canal:* ${channel} (${payload.leadPhone})
📝 *Necessidade:* ${reason}
🔗 *Atender no Dashboard:* ${dashboardUrl}`;

    let webhookSent = false;
    let whatsappSent = false;
    let webhookError: string | undefined;

    // 1. Dispatch Webhook (Discord / Slack / Make / n8n) if configured
    if (webhookUrl) {
      const safeCheck = isSafeUrl(webhookUrl);
      if (!safeCheck.safe) {
        console.error(`[Admin Notifier] SSRF protection blocked unsafe webhook URL (${webhookUrl}): ${safeCheck.reason}`);
        webhookError = `SSRF protection blocked URL: ${safeCheck.reason}`;
      } else {
        try {
          const webhookPayload = {
            event: payload.triggerReason,
            title: titleText,
            clientName,
            leadName,
            leadPhone: payload.leadPhone,
            channel,
            reason,
            dashboardUrl,
            timestamp: new Date().toISOString(),
            content: formattedMessageText, // Discord fallback format
            text: formattedMessageText, // Slack fallback format
            embeds: [
              {
                title: titleText,
                color: isHotLead ? 16738560 : 15158332,
                fields: [
                  { name: 'Cliente', value: clientName, inline: true },
                  { name: 'Lead', value: leadName, inline: true },
                  { name: 'Canal', value: `${channel} (${payload.leadPhone})`, inline: true },
                  { name: 'Necessidade', value: reason, inline: false },
                  { name: 'Dashboard', value: dashboardUrl, inline: false },
                ],
              },
            ],
          };

          const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(webhookPayload),
          });

          if (response.ok) {
            webhookSent = true;
            console.log(`[Admin Notifier] Webhook successfully dispatched to ${webhookUrl}`);
          } else {
            const errBody = await response.text();
            console.error(`[Admin Notifier] Webhook HTTP error ${response.status}:`, errBody);
            webhookError = `HTTP ${response.status}: ${errBody}`;
          }
        } catch (fetchErr: any) {
          console.error('[Admin Notifier] Network error sending webhook:', fetchErr);
          webhookError = fetchErr?.message || 'Network error';
        }
      }
    }

    // 2. Dispatch WhatsApp Admin Message via Evolution API if configured
    if (adminPhone) {
      try {
        const waSuccess = await sendWhatsAppText(adminPhone, formattedMessageText);
        if (waSuccess) {
          whatsappSent = true;
          console.log(`[Admin Notifier] WhatsApp notification dispatched to admin (${adminPhone})`);
        }
      } catch (waErr) {
        console.error(`[Admin Notifier] Error dispatching WhatsApp notification to admin (${adminPhone}):`, waErr);
      }
    }

    return {
      success: webhookSent || whatsappSent,
      webhookSent,
      whatsappSent,
      error: webhookError,
    };
  } catch (err: any) {
    console.error('[Admin Notifier] Unexpected runtime error inside notifyAdmin:', err);
    return {
      success: false,
      error: err?.message || 'Unexpected error inside notifyAdmin',
    };
  }
}
