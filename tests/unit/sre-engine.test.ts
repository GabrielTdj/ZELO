import { test, expect } from '@playwright/test';
import {
  extractErrorLocation,
  generateErrorSignature,
  classifySeverity,
  generateDiagnosticReport,
  runSreInspection,
} from '../../src/lib/sre-engine';
import { supabaseAdmin } from '../../src/lib/supabase';

test.describe('SRE & Auto-Heal Engine Unit Tests (src/lib/sre-engine.ts)', () => {
  test('extractErrorLocation should extract file and line number from standard stack trace', () => {
    const trace = `Error: Connection refused\n    at checkDatabase (src/app/api/healthz/route.ts:47:12)\n    at GET (src/app/api/health/route.ts:18:5)`;
    const res = extractErrorLocation(trace);
    expect(res.file).toBe('src/app/api/healthz/route.ts');
    expect(res.line).toBe(47);
  });

  test('extractErrorLocation should fallback gracefully when no matching pattern is found', () => {
    const trace = 'Generic system exception without stack trace';
    const res = extractErrorLocation(trace);
    expect(res.file).toBe('src/app/api/webhooks/route.ts');
    expect(res.line).toBe(1);
  });

  test('generateErrorSignature should generate a normalized uppercase signature', () => {
    const sig = generateErrorSignature('Timeout 504: Gateway Timeout', 'Evolution API');
    expect(sig).toContain('SIG_EVOLUTION_API_TIMEOUT_504');
  });

  test('classifySeverity should classify DB and Evolution API failures as P0 CRITICAL', () => {
    const dbSev = classifySeverity('Database', 'Postgres connection error 500');
    expect(dbSev).toBe('P0');

    const evoSev = classifySeverity('Evolution API', 'Service Unavailable 503');
    expect(evoSev).toBe('P0');
  });

  test('classifySeverity should classify Gemini timeouts as P1 MEDIUM', () => {
    const geminiSev = classifySeverity('Gemini AI Engine', 'API Response Timeout 504');
    expect(geminiSev).toBe('P1');
  });

  test('classifySeverity should classify Lead Ads payload format errors as P2 LOW', () => {
    const leadSev = classifySeverity('Lead Ads Parser', 'Invalid phone number format in field phone_number');
    expect(leadSev).toBe('P2');
  });

  test('generateDiagnosticReport should produce a compliant JSON diagnostic report', () => {
    const report = generateDiagnosticReport(
      'P0',
      'Evolution API',
      'Evolution API service unreachable',
      'Check EVOLUTION_API_URL and network connectivity',
      'mock-client-123',
      'src/app/api/whatsapp/webhook/route.ts:45',
      'SIG_EVOLUTION_API_DOWN'
    );

    expect(report.severity).toBe('P0');
    expect(report.component).toBe('Evolution API');
    expect(report.root_cause).toBe('Evolution API service unreachable');
    expect(report.suggested_fix).toBe('Check EVOLUTION_API_URL and network connectivity');
    expect(report.affected_client_id).toBe('mock-client-123');
    expect(report.file_location).toBe('src/app/api/whatsapp/webhook/route.ts:45');
    expect(report.error_signature).toBe('SIG_EVOLUTION_API_DOWN');
  });

  test('runSreInspection should process pending DLQ records and persist diagnostic tags without purging records', async () => {
    const res = await runSreInspection();
    expect(res.status).toBeDefined();
    expect(Array.isArray(res.diagnostics)).toBe(true);

    // Verify DLQ records were tagged (Rule 1: Never delete without persisting diagnostic tag)
    const { data: dlqData } = await supabaseAdmin
      .from('failed_webhooks_dlq')
      .select('*');

    expect(dlqData).toBeDefined();
    if (dlqData && dlqData.length > 0) {
      expect((dlqData[0] as any).diagnostic_tag).toBeDefined();
    }
  });

  test('runSreInspection should auto-heal recurring errors matching known signature in system_incidents', async () => {
    const errorMsg = 'Timeout 504: Gateway Timeout at (src/app/api/healthz/route.ts:125)';
    const component = 'Evolution API / WhatsApp Webhook';
    const signature = generateErrorSignature(errorMsg, component);

    // Seed a known incident with matching error_signature
    await supabaseAdmin.from('system_incidents').insert({
      client_id: 'mock-client-123',
      severity: 'P0',
      component,
      error_signature: signature,
      stack_trace: 'Error: Timeout at checkEvolutionApi (src/app/api/healthz/route.ts:125)',
      root_cause: 'Timeout on Evolution API Gateway',
      suggested_fix: 'Restart Evolution API container or verify network routing',
      auto_healed: false,
      status: 'resolved',
    } as any);

    // Seed a matching DLQ record
    await supabaseAdmin.from('failed_webhooks_dlq').insert({
      client_id: 'mock-client-123',
      channel: 'whatsapp',
      payload: { phone: '+5511999991111' },
      attempts: 1,
      last_error: errorMsg,
      status: 'pending',
    } as any);

    const res = await runSreInspection();
    expect(res.autoHealedCount).toBeGreaterThanOrEqual(1);

    // Check system_incidents for auto_healed entry
    const { data: incidents } = await supabaseAdmin
      .from('system_incidents')
      .select('*')
      .eq('status', 'auto_healed');

    expect(incidents).toBeDefined();
    expect(incidents!.length).toBeGreaterThan(0);
  });
});
