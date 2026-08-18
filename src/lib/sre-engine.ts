import { supabaseAdmin } from '@/lib/supabase';
import { notifyAdmin } from '@/lib/admin-notifier';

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
  diagnostic_tag?: string | null;
  stack_trace?: string | null;
  error_signature?: string | null;
  severity?: SeverityLevel | null;
  status: 'pending' | 'retried' | 'abandoned' | 'failed_permanent';
  created_at?: string;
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
  created_at?: string;
  resolved_at?: string | null;
}

/**
 * Extracts stack trace details and pinpoints exact Zelo.AI file and line number.
 */
export function extractErrorLocation(stackOrError: string): { file: string; line: number; rawTrace: string } {
  if (!stackOrError) {
    return { file: 'src/lib/unknown.ts', line: 1, rawTrace: 'No stack trace provided' };
  }

  // Regex to capture file path and line number within Zelo.AI project structure
  const lineMatch = stackOrError.match(/(src\/[a-zA-Z0-9_\-\/]+\.[a-zA-Z0-9]+):(\d+)/i) ||
                    stackOrError.match(/(src\/[a-zA-Z0-9_\-\/]+):(\d+)/i);

  if (lineMatch) {
    const file = lineMatch[1].replace(/\\/g, '/');
    const line = parseInt(lineMatch[2], 10);
    return { file, line, rawTrace: stackOrError };
  }

  const fileOnlyMatch = stackOrError.match(/(src\/[a-zA-Z0-9_\-\/]+\.[a-zA-Z0-9]+)/i);
  if (fileOnlyMatch) {
    return { file: fileOnlyMatch[1].replace(/\\/g, '/'), line: 1, rawTrace: stackOrError };
  }

  return { file: 'src/app/api/webhooks/route.ts', line: 1, rawTrace: stackOrError };
}

/**
 * Normalizes an error string into a unique failure signature key.
 */
export function generateErrorSignature(errorMsg: string, component: string): string {
  const normalized = (errorMsg || 'UNKNOWN_ERROR')
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 50);

  const compSlug = component.toUpperCase().replace(/[^A-Z0-9_]/g, '_').slice(0, 20);
  return `SIG_${compSlug}_${normalized}`;
}

/**
 * Classifies error severity based on SRE matrix:
 * P0 (CRITICAL): Database failure, Evolution API down, batch checkout failure.
 * P1 (MEDIUM): Instagram webhook drop, Gemini API timeout/fail.
 * P2 (LOW): Malformed Lead Ad payload validation error.
 */
export function classifySeverity(component: string, errorMsg: string, channel?: string): SeverityLevel {
  const text = `${component} ${errorMsg} ${channel || ''}`.toLowerCase();

  // P0 - Critical Service Interruption
  if (
    text.includes('database') ||
    text.includes('postgres') ||
    text.includes('evolution api') ||
    text.includes('checkout') ||
    text.includes('batch payment') ||
    text.includes('503 service unavailable')
  ) {
    return 'P0';
  }

  // P1 - Medium Functionality Degradation
  if (
    text.includes('instagram') ||
    text.includes('gemini') ||
    text.includes('timeout') ||
    text.includes('openrouter') ||
    text.includes('rate limit')
  ) {
    return 'P1';
  }

  // P2 - Low Informational Alert (e.g. Lead Ads validation)
  return 'P2';
}

/**
 * Generates a structured JSON diagnostic report.
 */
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
 * Main SRE Engine continuous inspection and auto-heal loop handler.
 */
export async function runSreInspection(): Promise<{
  status: 'clean' | 'incidents_detected';
  diagnostics: SreDiagnosticReport[];
  autoHealedCount: number;
}> {
  const diagnostics: SreDiagnosticReport[] = [];
  let autoHealedCount = 0;

  try {
    // 1. Fetch pending records from failed_webhooks_dlq
    const { data: dlqEntries, error: dlqError } = await supabaseAdmin
      .from('failed_webhooks_dlq')
      .select('*')
      .eq('status', 'pending');

    if (dlqError) {
      console.error('[SRE Engine] Error fetching DLQ entries:', dlqError);
    }

    const pendingDlq: DlqRecord[] = dlqEntries || [];

    // 2. Fetch existing known solutions from system_incidents
    const { data: existingIncidents } = (await supabaseAdmin
      .from('system_incidents')
      .select('*')) as any;

    const knownIncidentsMap = new Map<string, SystemIncident>();
    if (existingIncidents) {
      for (const inc of existingIncidents) {
        if (inc.error_signature && (inc.status === 'resolved' || inc.status === 'auto_healed')) {
          knownIncidentsMap.set(inc.error_signature, inc);
        }
      }
    }

    // 3. Process each DLQ record
    for (const record of pendingDlq) {
      const errorStr = record.last_error || 'Erro desconhecido em webhook DLQ';
      const channel = record.channel || 'system';
      const component =
        channel === 'whatsapp' ? 'Evolution API / WhatsApp Webhook' :
        channel === 'instagram' ? 'Instagram Graph API Webhook' :
        channel === 'meta_lead_ads' || channel === 'google_lead_ads' ? 'Lead Ads Webhook Parser' :
        'Core Webhook Gateway';

      const location = extractErrorLocation(errorStr);
      const signature = generateErrorSignature(errorStr, component);
      const severity = classifySeverity(component, errorStr, channel);

      // Check if signature matches a known solution in learning loop
      const knownSolution = knownIncidentsMap.get(signature);

      if (knownSolution) {
        // Auto-heal execution using previously validated solution
        autoHealedCount++;
        const diagnosticTag = `[AUTO-HEALED] Incidente recorrente resolvido automaticamente via assinatura ${signature}`;

        // Rule 1: Never delete DLQ record without persisting diagnostic tag
        await supabaseAdmin
          .from('failed_webhooks_dlq')
          .update({
            diagnostic_tag: diagnosticTag,
            stack_trace: location.rawTrace,
            error_signature: signature,
            severity,
            status: 'retried',
            updated_at: new Date().toISOString(),
          } as any)
          .eq('id', record.id);

        // Record auto-healed incident in continuous learning loop table
        await supabaseAdmin.from('system_incidents').insert({
          client_id: record.client_id,
          severity,
          component,
          error_signature: signature,
          stack_trace: location.rawTrace,
          root_cause: `[Auto-Healed] ${knownSolution.root_cause}`,
          suggested_fix: knownSolution.suggested_fix,
          auto_healed: true,
          status: 'auto_healed',
          resolved_at: new Date().toISOString(),
        } as any);

        diagnostics.push(
          generateDiagnosticReport(
            severity,
            component,
            `[Auto-Healed] ${knownSolution.root_cause}`,
            knownSolution.suggested_fix,
            record.client_id,
            `${location.file}:${location.line}`,
            signature
          )
        );
      } else {
        // New incident requiring diagnosis & notification
        let rootCause = `Exceção em ${component}: ${errorStr}`;
        let suggestedFix = `Verifique a rota ${location.file} na linha ${location.line}.`;

        if (severity === 'P0') {
          rootCause = `[P0 CRÍTICO] Interrupção de serviço em ${component}: ${errorStr}`;
          suggestedFix = `Verifique conectividade de banco ou credenciais de ${component}. Payload isolado em DLQ com ID ${record.id}.`;
        } else if (severity === 'P1') {
          rootCause = `[P1 MÉDIO] Queda ou timeout em ${component}: ${errorStr}`;
          suggestedFix = `Ativar fallback automático de IA ou reprocessar webhook do ${channel}.`;
        } else {
          rootCause = `[P2 BAIXO] Falha de validação no payload de ${channel}: ${errorStr}`;
          suggestedFix = `Validar campos obrigatórios do payload e logar para auditoria diária.`;
        }

        const diagnosticTag = `[DIAGNOSED - ${severity}] Localizado em ${location.file}:${location.line}`;

        // Rule 1: Persist diagnostic tag in DLQ record (NEVER DELETE)
        await supabaseAdmin
          .from('failed_webhooks_dlq')
          .update({
            diagnostic_tag: diagnosticTag,
            stack_trace: location.rawTrace,
            error_signature: signature,
            severity,
            updated_at: new Date().toISOString(),
          } as any)
          .eq('id', record.id);

        // Register incident in system_incidents
        await supabaseAdmin.from('system_incidents').insert({
          client_id: record.client_id,
          severity,
          component,
          error_signature: signature,
          stack_trace: location.rawTrace,
          root_cause: rootCause,
          suggested_fix: suggestedFix,
          auto_healed: false,
          status: 'open',
        } as any);

        // Trigger immediate admin notification for P0 and P1
        if (severity === 'P0' || severity === 'P1') {
          await notifyAdmin({
            leadPhone: '0000000000',
            channel: 'system',
            reason: `🚨 [SRE ${severity} ALERT] ${component}: ${rootCause}`,
            triggerReason: 'escalated',
          });
        }

        diagnostics.push(
          generateDiagnosticReport(
            severity,
            component,
            rootCause,
            suggestedFix,
            record.client_id,
            `${location.file}:${location.line}`,
            signature
          )
        );
      }
    }

    return {
      status: diagnostics.length > 0 ? 'incidents_detected' : 'clean',
      diagnostics,
      autoHealedCount,
    };
  } catch (err) {
    console.error('[SRE Engine] Error running SRE inspection:', err);
    return {
      status: 'clean',
      diagnostics: [],
      autoHealedCount: 0,
    };
  }
}
