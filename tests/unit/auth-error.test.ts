import { test, expect } from '@playwright/test';
import { authFailureMessage, classifyAuthFailure, safeAuthFailureMeta } from '../../src/lib/auth-error';

test('classifies Supabase password failures without exposing provider messages', () => {
  expect(classifyAuthFailure({ status: 400, code: 'invalid_credentials', message: 'Invalid login credentials' })).toBe('invalid-credentials');
  expect(classifyAuthFailure({ status: 400, code: 'email_not_confirmed', message: 'Email not confirmed' })).toBe('email-not-confirmed');
  expect(classifyAuthFailure({ status: 429, code: 'over_request_rate_limit' })).toBe('rate-limited');
  expect(classifyAuthFailure({ status: 401, message: 'Invalid API key' })).toBe('api-key-rejected');
  expect(classifyAuthFailure(new TypeError('Failed to fetch'))).toBe('network');
  expect(classifyAuthFailure(new Error('Supabase runtime is not configured'))).toBe('runtime');
});

test('safe auth metadata retains only bounded status and code', () => {
  const result = safeAuthFailureMeta({ status: 400, code: 'invalid_credentials', message: 'private provider detail' });
  expect(result).toEqual({ kind: 'invalid-credentials', status: 400, code: 'invalid_credentials' });
  expect(JSON.stringify(result)).not.toContain('private provider detail');
});

test('messages give a safe next step for the sandbox without raw credentials', () => {
  const message = authFailureMessage('invalid-credentials', 'pt-BR');
  expect(message).toContain('Zelo Auth Sandbox');
  expect(message).not.toContain('private provider detail');
});
