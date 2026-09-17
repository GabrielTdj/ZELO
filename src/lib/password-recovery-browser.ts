'use client';

import { dataRuntimeMode } from './supabase';
import { createRecoverySdkClient } from './password-recovery-sdk';
import type { RecoveryClient } from './password-recovery';

export async function createBrowserRecoveryClient(): Promise<RecoveryClient> {
  if (typeof window === 'undefined' || dataRuntimeMode === 'misconfigured') throw new Error('Recovery unavailable');
  if (dataRuntimeMode === 'test') {
    const { createMockRecoveryClient } = await import('./password-recovery-mock');
    return createMockRecoveryClient();
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Recovery unavailable');
  return createRecoverySdkClient(url, key, window.localStorage, (input, init) => {
    const deadline = AbortSignal.timeout(15_000);
    return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline });
  });
}
