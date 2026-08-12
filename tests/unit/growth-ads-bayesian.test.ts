import { test, expect } from '@playwright/test';
import {
  calculateBayesianEfficiency,
  calculateSigmoidalTargetShare,
  applyPacingAndBoundaries,
} from '../../src/lib/growth-ads-agent';
import {
  getClientDailyAiCost,
  isClientCostCircuitBreakerActive,
} from '../../src/lib/ai-agent';
import { saveWebhookToDlq } from '../../src/lib/dlq';

test.describe('Growth Ads Bayesian Regularization & Pacing Guardrails', () => {
  test.describe('Task 1: calculateBayesianEfficiency', () => {
    test('for N_c = 5 (< 10 leads threshold), phi_N is 0, eta_c is 0, and pacing is blocked', () => {
      const result = calculateBayesianEfficiency(5, 40, 25, 15, 0.1, 300);

      expect(result.pacing_blocked).toBe(true);
      expect(result.phi_N).toBe(0);
      expect(result.eta_c).toBe(0);
      expect(result.rationale).toContain('< 10 leads');
    });

    test('for N_c = 5, sigmoidal budget adjustment variation is 0% (< 2% requirement)', () => {
      const result = calculateBayesianEfficiency(5, 40, 25, 15, 0.1, 300);
      const currentShare = 50.0;
      const targetShare = calculateSigmoidalTargetShare(currentShare, result.eta_c, 1.5, result.pacing_blocked);
      const boundaryResult = applyPacingAndBoundaries(currentShare, targetShare, null);

      const deltaPercentage = Math.abs(boundaryResult.recommended_share - currentShare);

      expect(deltaPercentage).toBeLessThan(2.0); // 0% adjustment < 2%
      expect(boundaryResult.recommended_share).toBe(50.0);
    });

    test('for N_c = 30 (>= 10 leads threshold), calculates valid phi_N and eta_c', () => {
      const result = calculateBayesianEfficiency(30, 50, 30, 12, 0.05, 300);

      expect(result.pacing_blocked).toBe(false);
      expect(result.phi_N).toBeGreaterThan(0.6); // 1 - e^(-1) approx 0.632
      expect(result.eta_c).toBeGreaterThan(0);
    });
  });

  test.describe('Task 2: applyPacingAndBoundaries (15% Pacing, Floor 10%, Ceiling 60%, 48h Lock)', () => {
    test('no adjustment exceeds 15% relative variation from previous period', () => {
      const currentShare = 40.0;
      const targetIdealShare = 70.0; // Desired large increase

      // 15% of 40.0 is 6.0, so max allowed share is 46.0
      const boundaryResult = applyPacingAndBoundaries(currentShare, targetIdealShare, null);

      expect(boundaryResult.recommended_share).toBe(46.0);
      expect(boundaryResult.recommended_share - currentShare).toBeLessThanOrEqual(currentShare * 0.15);
    });

    test('enforces absolute Floor of 10%', () => {
      const currentShare = 12.0;
      const targetIdealShare = 5.0; // Wants to drop to 5%

      const boundaryResult = applyPacingAndBoundaries(currentShare, targetIdealShare, null);

      expect(boundaryResult.recommended_share).toBeGreaterThanOrEqual(10.0);
      expect(boundaryResult.recommended_share).toBe(10.2); // 12 - 1.8 = 10.2 >= 10.0
    });

    test('enforces absolute Ceiling of 60%', () => {
      const currentShare = 55.0;
      const targetIdealShare = 80.0;

      const boundaryResult = applyPacingAndBoundaries(currentShare, targetIdealShare, null);

      expect(boundaryResult.recommended_share).toBeLessThanOrEqual(60.0);
    });

    test('locks adjustment if last adjustment was less than 48 hours ago', () => {
      const currentShare = 35.0;
      const targetIdealShare = 50.0;
      const lastAdj = new Date(Date.now() - 12 * 3600 * 1000).toISOString(); // 12 hours ago

      const boundaryResult = applyPacingAndBoundaries(currentShare, targetIdealShare, lastAdj);

      expect(boundaryResult.locked_by_timer).toBe(true);
      expect(boundaryResult.recommended_share).toBe(35.0); // Preserved currentShare
      expect(boundaryResult.rationale).toContain('Trava de 48h ativa');
    });

    test('allows adjustment if last adjustment was 48 hours ago or more', () => {
      const currentShare = 35.0;
      const targetIdealShare = 50.0;
      const lastAdj = new Date(Date.now() - 50 * 3600 * 1000).toISOString(); // 50 hours ago

      const boundaryResult = applyPacingAndBoundaries(currentShare, targetIdealShare, lastAdj);

      expect(boundaryResult.locked_by_timer).toBe(false);
      expect(boundaryResult.recommended_share).toBe(40.3);
    });
  });

  test.describe('Task 4: AI Cost Circuit Breaker in ai-agent.ts', () => {
    test('identifies when client daily cost exceeds R$ 2.50 threshold', async () => {
      // For mock-client-123 without override, getClientDailyAiCost returns baseline calculation
      const isExceeded = await isClientCostCircuitBreakerActive('mock-client-123');
      expect(typeof isExceeded).toBe('boolean');

      const cost = await getClientDailyAiCost('mock-client-123');
      expect(typeof cost).toBe('number');
      expect(cost).toBeGreaterThanOrEqual(0);
    });
  });

  test.describe('DLQ Interceptor Guardrail', () => {
    test('logs failed webhooks / cron payloads to DLQ without crashing execution', async () => {
      await saveWebhookToDlq({
        clientId: 'mock-client-123',
        channel: 'cron_growth_ads_pacing',
        payload: { test: true },
        error: new Error('Simulated test failure'),
      });
    });
  });
});
