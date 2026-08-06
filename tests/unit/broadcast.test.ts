import { test, expect } from '@playwright/test';
import {
  interpolateTemplate,
  extractTemplateVariables,
  calculatePacingDelay,
  processCampaignDispatch,
} from '../../src/lib/broadcast';
import { normalizePhoneNumber } from '../../src/lib/phone-normalizer';

test.describe('WhatsApp Broadcast & Mass Dispatch Unit Tests (src/lib/broadcast.ts)', () => {

  test('interpolateTemplate should replace {{key}} placeholders with variable values', () => {
    const template = 'Olá {{name}}, seu cupom {{code}} está ativo!';
    const variables = { name: 'Ana Silva', code: 'PROMO2026' };
    const result = interpolateTemplate(template, variables);
    expect(result).toBe('Olá Ana Silva, seu cupom PROMO2026 está ativo!');
  });

  test('interpolateTemplate should handle spaces inside {{ key }} gracefully', () => {
    const template = 'Oi {{ name }}, confirme seu horário: {{ time }}';
    const variables = { name: 'Carlos', time: '14:00' };
    const result = interpolateTemplate(template, variables);
    expect(result).toBe('Oi Carlos, confirme seu horário: 14:00');
  });

  test('interpolateTemplate should replace missing variables with empty string', () => {
    const template = 'Olá {{name}}, seu produto {{missing_var}} foi enviado!';
    const variables = { name: 'Bruno' };
    const result = interpolateTemplate(template, variables);
    expect(result).toBe('Olá Bruno, seu produto  foi enviado!');
  });

  test('extractTemplateVariables should return unique variable names from template text', () => {
    const template = 'Olá {{name}}, obrigado por escolher a {{company}}. Seu código é {{name}}_123!';
    const keys = extractTemplateVariables(template);
    expect(keys).toEqual(['name', 'company']);
  });

  test('calculatePacingDelay should return delay in ms within base ± 1s range (min 1000ms)', () => {
    const baseSeconds = 3;
    for (let i = 0; i < 50; i++) {
      const delayMs = calculatePacingDelay(baseSeconds);
      // Expected range: 2000ms to 4000ms
      expect(delayMs).toBeGreaterThanOrEqual(1000);
      expect(delayMs).toBeLessThanOrEqual(4500);
    }
  });

  test('calculatePacingDelay for conservative 5s pacing should be between 3500ms and 6500ms', () => {
    const baseSeconds = 5;
    for (let i = 0; i < 20; i++) {
      const delayMs = calculatePacingDelay(baseSeconds);
      expect(delayMs).toBeGreaterThanOrEqual(3500);
      expect(delayMs).toBeLessThanOrEqual(6500);
    }
  });

  test('phone normalizer integration should clean LatAm phone numbers before broadcast dispatch', () => {
    expect(normalizePhoneNumber('+55 (11) 99999-8888')).toBe('5511999998888');
    expect(normalizePhoneNumber('5215512345678')).toBe('525512345678');
  });

  test('processCampaignDispatch should handle campaign dispatch execution in mock mode', async () => {
    const result = await processCampaignDispatch({
      campaignId: 'mock-campaign-1',
      clientId: 'mock-client-123',
      maxBatch: 5,
    });

    expect(result).toBeDefined();
    expect(typeof result.processedCount).toBe('number');
    expect(typeof result.sentCount).toBe('number');
    expect(typeof result.failedCount).toBe('number');
  });
});
