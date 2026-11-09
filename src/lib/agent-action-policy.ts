import crypto from 'crypto';
import type { ChatAgentResult, ChatState, LeadProfileSummary } from './ai-agent';

const ACTIONS = new Set(['none', 'create_booking', 'reschedule_booking', 'escalate', 'generate_pix']);
const STATUSES = new Set(['qualifying', 'scheduling', 'confirming', 'completed', 'escalated', 'opted_out', 'winback_sent']);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ParsedChatAgentOutput {
  reply: string;
  nextStatus: ChatState['status'];
  collectedDetails: {
    leadName?: string;
    reason?: string;
    selectedSlot?: string;
    attendeeEmail?: string;
  };
  scoreLabel?: 'frio' | 'morno' | 'quente';
  leadProfileSummary?: LeadProfileSummary;
  action: 'none' | 'create_booking' | 'reschedule_booking' | 'escalate' | 'generate_pix';
  quickReplies?: string[];
  pixRequest?: { amount?: number; description?: string };
  booking?: { start: string; end: string };
}

function optionalBoundedString(value: unknown, max: number): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || value.length > max) throw new Error('Agent output string failed schema validation.');
  return value.trim();
}

/** Runtime schema binding for untrusted model JSON. */
export function parseChatAgentModelOutput(raw: unknown, fallbackStatus: ChatState['status']): ParsedChatAgentOutput {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Agent output must be an object.');
  const data = raw as Record<string, unknown>;
  const reply = optionalBoundedString(data.reply, 2_000);
  if (!reply) throw new Error('Agent reply is required.');
  const nextStatus = typeof data.nextStatus === 'string' && STATUSES.has(data.nextStatus)
    ? data.nextStatus as ChatState['status']
    : fallbackStatus;
  const action = typeof data.action === 'string' && ACTIONS.has(data.action) ? data.action : 'none';
  const collectedRaw = data.collectedDetails && typeof data.collectedDetails === 'object'
    ? data.collectedDetails as Record<string, unknown>
    : {};
  const bookingRaw = data.booking && typeof data.booking === 'object' ? data.booking as Record<string, unknown> : null;
  const pixRaw = data.pixRequest && typeof data.pixRequest === 'object' ? data.pixRequest as Record<string, unknown> : null;

  let booking: ParsedChatAgentOutput['booking'];
  if (bookingRaw) {
    const start = optionalBoundedString(bookingRaw.start, 64);
    const end = optionalBoundedString(bookingRaw.end, 64);
    if (start || end) {
      if (!start || !end) throw new Error('Agent booking requires start and end.');
      booking = { start, end };
    }
  }

  const quickReplies = Array.isArray(data.quickReplies)
    ? data.quickReplies
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim().slice(0, 20))
        .filter(Boolean)
        .slice(0, 3)
    : undefined;
  const amount = pixRaw?.amount === undefined ? undefined : Number(pixRaw.amount);
  if (amount !== undefined && (!Number.isFinite(amount) || amount <= 0)) throw new Error('Agent PIX amount is invalid.');

  return {
    reply,
    nextStatus,
    collectedDetails: {
      leadName: optionalBoundedString(collectedRaw.leadName, 120),
      reason: optionalBoundedString(collectedRaw.reason, 500),
      selectedSlot: optionalBoundedString(collectedRaw.selectedSlot, 120),
      attendeeEmail: optionalBoundedString(collectedRaw.attendeeEmail, 254),
    },
    scoreLabel: data.scoreLabel === 'frio' || data.scoreLabel === 'morno' || data.scoreLabel === 'quente'
      ? data.scoreLabel
      : undefined,
    leadProfileSummary: data.leadProfileSummary && typeof data.leadProfileSummary === 'object'
      ? data.leadProfileSummary as LeadProfileSummary
      : undefined,
    action: action as ParsedChatAgentOutput['action'],
    quickReplies,
    pixRequest: pixRaw ? { amount, description: optionalBoundedString(pixRaw.description, 300) } : undefined,
    booking,
  };
}

export type AgentActionDecision =
  | { allowed: true; action: 'none' | 'escalate' | 'create_booking' | 'reschedule_booking'; booking?: { start: string; end: string } }
  | { allowed: false; reason: string; requiresHuman: boolean };

/** Model output proposes; this deterministic gate authorizes or refuses the effect. */
export function evaluateAgentActionPolicy(input: {
  result: ChatAgentResult;
  authenticatedClientId: string;
  resolvedClientId: string;
  leadPhone: string;
  currentState: ChatState;
  messageText: string;
  busySlots: Array<{ start: string; end: string }>;
  nowMs?: number;
}): AgentActionDecision {
  if (input.authenticatedClientId !== input.resolvedClientId || !input.leadPhone) {
    return { allowed: false, reason: 'tenant_or_lead_mismatch', requiresHuman: true };
  }
  const action = input.result.action ?? 'none';
  if (action === 'none' || action === 'escalate') return { allowed: true, action };
  if (action === 'generate_pix') {
    return { allowed: false, reason: 'payment_requires_catalog_price_and_explicit_confirmation', requiresHuman: true };
  }
  if (!input.result.booking) return { allowed: false, reason: 'booking_payload_missing', requiresHuman: true };

  const startMs = Date.parse(input.result.booking.start);
  const endMs = Date.parse(input.result.booking.end);
  const nowMs = input.nowMs ?? Date.now();
  const durationMs = endMs - startMs;
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs < nowMs || startMs > nowMs + 90 * 86_400_000) {
    return { allowed: false, reason: 'booking_date_out_of_bounds', requiresHuman: true };
  }
  if (durationMs < 15 * 60_000 || durationMs > 4 * 60 * 60_000) {
    return { allowed: false, reason: 'booking_duration_out_of_bounds', requiresHuman: true };
  }
  const overlaps = input.busySlots.some((slot) => {
    const busyStart = Date.parse(slot.start);
    const busyEnd = Date.parse(slot.end);
    return Number.isFinite(busyStart) && Number.isFinite(busyEnd) && startMs < busyEnd && endMs > busyStart;
  });
  if (overlaps) return { allowed: false, reason: 'booking_conflicts_with_busy_slot', requiresHuman: true };

  const attendeeEmail = input.result.newState.attendeeEmail;
  if (attendeeEmail !== 'refused' && (!attendeeEmail || !EMAIL_PATTERN.test(attendeeEmail))) {
    return { allowed: false, reason: 'booking_contact_unconfirmed', requiresHuman: true };
  }
  const explicitConfirmation = /\b(confirm\w*|agend\w*|prefiro|op(?:ç|c)[aã]o|pode|sim|yes|sí)\b/i.test(input.messageText)
    || EMAIL_PATTERN.test(input.messageText.trim())
    || /\b(n[aã]o.*e-?mail|sem e-?mail|recuso)\b/i.test(input.messageText);
  if (!explicitConfirmation) return { allowed: false, reason: 'booking_not_explicitly_confirmed', requiresHuman: true };

  if (action === 'reschedule_booking' && !['scheduling', 'confirming', 'completed'].includes(input.currentState.status)) {
    return { allowed: false, reason: 'reschedule_state_invalid', requiresHuman: true };
  }
  return { allowed: true, action, booking: input.result.booking };
}

export function buildAgentActionKey(input: {
  clientId: string;
  leadPhone: string;
  action: 'create_booking' | 'reschedule_booking';
  start: string;
  end: string;
}): string {
  return crypto.createHash('sha256')
    .update([input.clientId, input.leadPhone, input.action, input.start, input.end].join('|'))
    .digest('hex');
}
