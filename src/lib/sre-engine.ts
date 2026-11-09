import { supabaseAdmin } from '@/lib/supabase-admin';
import { redactCredentials } from '@/lib/security';

export type SeverityLevel = 'P0' | 'P1' | 'P2';

export interface SreDiagnosticReport {
  severity: SeverityLevel;
  component: string;
  root_cause: string;
  suggested_fix: string;
  affected_client_id: string | null;
  file_location?: string;
  error_signature?: string;
}

export interface DlqRecord {
  id: string;
  client_id: string | null;
  channel: string;
  payload: Record<string, unknown>;
  attempts: number;
  last_error: string | null;
  status: 'pending' | 'retried' | 'abandoned' | 'failed_permanent';
}

export interface SystemIncident {
  id?: string;
  client_id: string | null;
  severity: SeverityLevel;
  component: string;
  error_signature: string;
  stack_trace: string | null;
  root_cause: string;
  suggested_fix: string;
  auto_healed: boolean;
  status: 'open' | 'investigating' | 'resolved' | 'auto_healed';
}

export function extractErrorLocation(stackOrError: string): { file: string; line: number; rawTrace: string } {
  if (!stackOrError) {
    return { file: 'unknown', line: 0, rawTrace: 'No stack trace provided' };
  }

  const lineMatch = stackOrError.match(/(src\/[a-zA-Z0-9_\-\/]+\.[a-zA-Z0-9]+):(\d+)/i)
    || stackOrError.match(/(src\/[a-zA-Z0-9_\-\/]+):(\d+)/i);
  if (lineMatch) {
    return {
      file: lineMatch[1].replace(/\\/g, '/'),
      line: Number.parseInt(lineMatch[2], 10),
      rawTrace: stackOrError,
    };
  }

  const fileOnlyMatch = stackOrError.match(/(src\/[a-zA-Z0-9_\-\/]+\.[a-zA-Z0-9]+)/i);
  if (fileOnlyMatch) {
    return { file: fileOnlyMatch[1].replace(/\\/g, '/'), line: 0, rawTrace: stackOrError };
  }

  return { file: 'unknown', line: 0, rawTrace: stackOrError };
}

export function generateErrorSignature(errorMsg: string, component: string): string {
  const normalized = (errorMsg || 'UNKNOWN_ERROR')
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 50);
  const compSlug = component.toUpperCase().replace(/[^A-Z0-9_]/g, '_').slice(0, 20);
  return `SIG_${compSlug}_${normalized}`;
}

export function classifySeverity(component: string, errorMsg: string, channel?: string): SeverityLevel {
  const text = `${component} ${errorMsg} ${channel || ''}`.toLowerCase();
  if (
    text.includes('database')
    || text.includes('postgres')
    || text.includes('evolution api')
    || text.includes('checkout')
    || text.includes('batch payment')
    || text.includes('503 service unavailable')
  ) return 'P0';
  if (
    text.includes('instagram')
    || text.includes('gemini')
    || text.includes('timeout')
    || text.includes('openrouter')
    || text.includes('rate limit')
  ) return 'P1';
  return 'P2';
}

export function generateDiagnosticReport(
  severity: SeverityLevel,
  component: string,
  rootCause: string,
  suggestedFix: string,
  affectedClientId: string | null,
  fileLocation?: string,
  errorSignature?: string
): SreDiagnosticReport {
  return {
    severity,
    component,
    root_cause: rootCause,
    suggested_fix: suggestedFix,
    affected_client_id: affectedClientId,
    file_location: fileLocation,
    error_signature: errorSignature,
  };
}

/**
 * Reads pending DLQ entries and proposes diagnostics. It deliberately performs
 * no replay, status update, incident insert or notification. Any repair must be
 * a separate, authenticated manual action with its own idempotency policy.
 */
export async function runSreInspection(): Promise<{
  status: 'clean' | 'incidents_detected';
  mode: 'analysis_only';
  mutationsApplied: 0;
  diagnostics: SreDiagnosticReport[];
}> {
  const { data: dlqEntries, error: dlqError } = await supabaseAdmin
    .from('failed_webhooks_dlq')
    .select('*')
    .eq('status', 'pending');
  if (dlqError) throw new Error('Unable to read pending DLQ entries.');

  const { data: existingIncidents, error: incidentError } = await supabaseAdmin
    .from('system_incidents')
    .select('*');
  if (incidentError) throw new Error('Unable to read incident history.');

  const knownIncidents = new Map<string, SystemIncident>();
  for (const incident of (existingIncidents || []) as SystemIncident[]) {
    if (incident.error_signature && (incident.status === 'resolved' || incident.status === 'auto_healed')) {
      knownIncidents.set(incident.error_signature, incident);
    }
  }

  const diagnostics = ((dlqEntries || []) as DlqRecord[]).map((record) => {
    const rawError = redactCredentials(record.last_error || 'Erro desconhecido em webhook DLQ');
    const component = record.channel === 'whatsapp'
      ? 'Evolution API / WhatsApp Webhook'
      : record.channel === 'instagram'
        ? 'Instagram Graph API Webhook'
        : record.channel === 'meta_lead_ads' || record.channel === 'google_lead_ads'
          ? 'Lead Ads Webhook Parser'
          : 'Core Webhook Gateway';
    const location = extractErrorLocation(rawError);
    const signature = generateErrorSignature(rawError, component);
    const severity = classifySeverity(component, rawError, record.channel);
    const known = knownIncidents.get(signature);

    const rootCause = known
      ? `Recorrência compatível com incidente resolvido: ${known.root_cause}`
      : `Exceção pendente em ${component}: ${rawError}`;
    const suggestedFix = known
      ? `Revisar e aprovar manualmente a solução anterior: ${known.suggested_fix}`
      : `Investigar ${location.file}${location.line ? `:${location.line}` : ''}; não reprocessar automaticamente.`;

    return generateDiagnosticReport(
      severity,
      component,
      rootCause,
      suggestedFix,
      record.client_id,
      location.line ? `${location.file}:${location.line}` : location.file,
      signature
    );
  });

  return {
    status: diagnostics.length > 0 ? 'incidents_detected' : 'clean',
    mode: 'analysis_only',
    mutationsApplied: 0,
    diagnostics,
  };
}
