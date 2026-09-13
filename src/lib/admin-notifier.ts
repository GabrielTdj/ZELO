import { redactCredentials, redactObject } from '@/lib/security';
import { sendWhatsAppText } from '@/lib/whatsapp-notifier';
import { DeliveryStatus } from '@/lib/delivery-result';
import { isExplicitTestMode } from '@/lib/runtime-mode';
import { safeHttpRequest } from '@/lib/safe-http';

export interface AdminNotificationPayload {
  clientId?: string;
  clientName?: string;
  leadName?: string;
  leadPhone: string;
  channel?: 'whatsapp' | 'instagram' | 'meta_lead_ads' | 'google_lead_ads' | 'mercadopago' | string;
  reason?: string;
  triggerReason: 'hot_lead' | 'escalated' | 'failed_permanent' | 'dlq_exhaustion' | string;
  sessionId?: string;
  ownerPhone?: string;
  adminWebhookUrl?: string;
  priority?: 'P0' | 'P1' | 'P2' | string;
  details?: Record<string, unknown>;
  error?: string;
}

export interface AdminNotifierResult {
  success: boolean;
  status: DeliveryStatus;
  webhookSent?: boolean;
  whatsappSent?: boolean;
  skipped?: boolean;
  reason?: string;
  error?: string;
}

export interface AdminNotifierDependencies {
  httpRequest: typeof safeHttpRequest;
  whatsappSender: typeof sendWhatsAppText;
}

/**
 * Sends a real-time high-priority admin notification (P0/P1) when:
 * 1. A chat session transitions to `status = 'escalated'` (P0 - Immediate Human SLA required)
 * 2. A webhook transaction in DLQ reaches `status = 'failed_permanent'` (P0 - Exhaustion Alert)
 * 3. A lead is qualified as "Quente" (P1 - High Intent)
 *
 * Channel & Transport Support:
 * 1. External Webhooks (Discord, Slack, Telegram, Make/n8n) via ADMIN_NOTIFIER_WEBHOOK_URL,
 *    ADMIN_NOTIFICATION_WEBHOOK_URL, or payload.adminWebhookUrl
 * 2. WhatsApp Admin via Evolution API using ADMIN_PHONE_NUMBER or payload.ownerPhone
 *
 * Invariants:
 * - If both webhook URL and phone number are missing, logs an info line and returns gracefully without throwing.
 * - Pins validated public DNS and bounds redirects, time and response size before external calls.
 * - Sanitizes all payload strings and details with `redactCredentials()` and `redactObject()` to prevent secret leaks.
 * - Entire execution is safe and wrapped in try/catch to ensure caller promises never fail.
 */
export async function notifyAdmin(
  payload: AdminNotificationPayload,
  dependencies: Partial<AdminNotifierDependencies> = {}
): Promise<AdminNotifierResult> {
  try {
    const httpRequest = dependencies.httpRequest || safeHttpRequest;
    const whatsappSender = dependencies.whatsappSender || sendWhatsAppText;
    const webhookUrl = (
      payload.adminWebhookUrl ||
      process.env.ADMIN_NOTIFIER_WEBHOOK_URL ||
      process.env.ADMIN_NOTIFICATION_WEBHOOK_URL ||
      ''
    ).trim();
    const adminPhone = (payload.ownerPhone || process.env.ADMIN_PHONE_NUMBER || '').trim();

    if (!webhookUrl && !adminPhone) {
      console.log('[Admin Notifier] No notifier transport configured; notification was not dispatched.');
      const simulated = isExplicitTestMode(process.env);
      return {
        success: false,
        status: simulated ? 'simulated' : 'failed',
        skipped: true,
        reason: 'No admin notification webhook URL or phone number configured.',
      };
    }

    const triggerReason = payload.triggerReason || 'escalated';
    const isP0 =
      payload.priority === 'P0' ||
      triggerReason === 'escalated' ||
      triggerReason === 'failed_permanent' ||
      triggerReason === 'dlq_exhaustion';

    const priority = payload.priority || (isP0 ? 'P0' : triggerReason === 'hot_lead' ? 'P1' : 'P2');

    // Title determination based on trigger reason and priority
    let titleText = '';
    if (triggerReason === 'escalated') {
      titleText = '🚨 [P0 CRÍTICO] Atendimento Escalado para Humano';
    } else if (triggerReason === 'failed_permanent' || triggerReason === 'dlq_exhaustion') {
      titleText = '💥 [P0 CRÍTICO] Exaustão de DLQ - Falha Permanente de Webhook';
    } else if (triggerReason === 'hot_lead') {
      titleText = '🔥 [P1] Lead Quente Identificado!';
    } else {
      titleText = `⚠️ [${priority}] Alerta Administrativo: ${triggerReason}`;
    }

    // Redact credentials from all text properties to prevent sensitive token/key leakage
    const clientName = redactCredentials(payload.clientName || 'Zelo.AI');
    const leadName = redactCredentials(payload.leadName || 'Lead sem nome');
    const channel = redactCredentials(payload.channel || 'whatsapp');
    const reason = redactCredentials(payload.reason || 'Não informada');
    const leadPhone = redactCredentials(payload.leadPhone || 'Não informado');
    const redactedDetails = payload.details ? redactObject(payload.details) : undefined;

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'https://zelo.ai');
    const dashboardUrl = payload.sessionId
      ? `${baseUrl}/dashboard/chat?sessionId=${payload.sessionId}`
      : `${baseUrl}/dashboard/chat`;

    const formattedMessageText = `${titleText}

🏢 *Cliente:* ${clientName}
👤 *Lead:* ${leadName}
📱 *Canal:* ${channel} (${leadPhone})
🚨 *Prioridade:* ${priority}
📝 *Motivo:* ${reason}
${redactedDetails ? `📊 *Detalhes:* \`\`\`json\n${JSON.stringify(redactedDetails, null, 2)}\n\`\`\`\n` : ''}🔗 *Atender no Dashboard:* ${dashboardUrl}`;

    let webhookSent = false;
    let whatsappSent = false;
    let whatsappSimulated = false;
    let webhookError: string | undefined;

    // 1. Dispatch External Webhook (Discord / Slack / Telegram / n8n) if configured
    if (webhookUrl) {
      {
        const webhookPayload = {
            event: triggerReason,
            priority,
            title: titleText,
            clientName,
            leadName,
            leadPhone,
            channel,
            reason,
            details: redactedDetails,
            dashboardUrl,
            timestamp: new Date().toISOString(),
            content: formattedMessageText, // Discord text format
            text: formattedMessageText, // Slack text format
            // Discord Rich Embed Structure
            embeds: [
              {
                title: titleText,
                description: reason,
                color: isP0 ? 16711680 : 16750848, // Red (0xFF0000) for P0, Orange (0xFF9900) for P1
                fields: [
                  { name: 'Prioridade', value: priority, inline: true },
                  { name: 'Cliente', value: clientName, inline: true },
                  { name: 'Lead', value: leadName, inline: true },
                  { name: 'Canal', value: `${channel} (${leadPhone})`, inline: true },
                  { name: 'Motivo', value: reason, inline: false },
                  { name: 'Dashboard', value: dashboardUrl, inline: false },
                ],
                timestamp: new Date().toISOString(),
              },
            ],
            // Slack Attachments Structure
            attachments: [
              {
                color: isP0 ? '#EF4444' : '#F59E0B',
                title: titleText,
                title_link: dashboardUrl,
                text: formattedMessageText,
                ts: Math.floor(Date.now() / 1000),
              },
            ],
          };

          try {
            const response = await httpRequest({
              url: webhookUrl,
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(webhookPayload),
              timeoutMs: 5_000,
              maxResponseBytes: 64_000,
              maxRedirects: 0,
            });

            if (response.status >= 200 && response.status < 300) {
              webhookSent = true;
              console.log('[Admin Notifier] Webhook successfully dispatched.');
            } else {
              const errBody = response.body.toString('utf8');
              const redactedErr = redactCredentials(errBody);
              console.error(
                `[Admin Notifier] Webhook HTTP error ${response.status}:`,
                redactedErr
              );
              webhookError = `HTTP ${response.status}: ${redactedErr}`;
            }
          } catch (fetchErr: unknown) {
          const fetchErrObj = fetchErr instanceof Error ? fetchErr : (typeof fetchErr === 'object' && fetchErr !== null ? (fetchErr as { name?: string; message?: string }) : null);
          const errMsg =
            fetchErrObj?.name === 'AbortError'
              ? 'Timeout dispatching webhook (5s)'
              : fetchErrObj?.message || 'Network error';
          console.error('[Admin Notifier] Error sending webhook:', errMsg);
          webhookError = errMsg;
        }
      }
    }

    // 2. Dispatch WhatsApp Admin Message via Evolution API if configured
    if (adminPhone) {
      try {
        const waResult = await whatsappSender(adminPhone, formattedMessageText, process.env.ADMIN_WHATSAPP_INSTANCE);
        if (waResult.status === 'delivered') {
          whatsappSent = true;
          console.log('[Admin Notifier] WhatsApp transport confirmed admin notification.');
        } else if (waResult.status === 'simulated') {
          whatsappSimulated = true;
        }
      } catch (waErr) {
        console.error(
          `[Admin Notifier] Error dispatching WhatsApp notification to admin (${adminPhone}):`,
          waErr
        );
      }
    }

    return {
      success: webhookSent || whatsappSent,
      status: webhookSent || whatsappSent ? 'delivered' : whatsappSimulated ? 'simulated' : 'failed',
      webhookSent,
      whatsappSent,
      error: webhookError,
    };
  } catch (err: unknown) {
    const errMessage = err instanceof Error ? err.message : String(err);
    const safeError = redactCredentials(errMessage || 'Unexpected error inside notifyAdmin');
    console.error('[Admin Notifier] Unexpected runtime error inside notifyAdmin:', safeError);
    return {
      success: false,
      status: 'failed',
      error: safeError,
    };
  }
}

export const adminNotifier = {
  sendAlert: async (
    title: string,
    message: string,
    details?: Record<string, unknown>,
    dependencies: Partial<AdminNotifierDependencies> = {}
  ) => {
    try {
      const isDlq =
        title.toLowerCase().includes('dlq') || title.toLowerCase().includes('falha permanente');
      const triggerReason = isDlq ? 'failed_permanent' : 'escalated';
      const sanitizedTitle = redactCredentials(title);
      const sanitizedMessage = redactCredentials(message);
      const sanitizedDetails = details ? redactObject(details) : undefined;

      const detailLeadPhone = details?.leadPhone || details?.phone || details?.lead_phone;
      const detailClientName = details?.clientName || details?.client_name;
      const detailLeadName = details?.leadName || details?.lead_name;
      const detailChannel = details?.channel;

      return await notifyAdmin({
        leadPhone: typeof detailLeadPhone === 'string' ? detailLeadPhone : 'not_provided',
        clientName: typeof detailClientName === 'string' ? detailClientName : 'Zelo.AI Admin',
        leadName: typeof detailLeadName === 'string' ? detailLeadName : 'Sistema Zelo.AI',
        channel: typeof detailChannel === 'string' ? detailChannel : 'system',
        triggerReason,
        priority: 'P0',
        reason: `${sanitizedTitle}: ${sanitizedMessage}`,
        details: sanitizedDetails,
      }, dependencies);
    } catch (err: unknown) {
      console.error('[Admin Notifier] Error inside adminNotifier.sendAlert:', err);
      const errMessage = err instanceof Error ? err.message : String(err);
      return {
        success: false,
        status: 'failed' as const,
        error: redactCredentials(errMessage || 'Error sending alert'),
      };
    }
  },
};
