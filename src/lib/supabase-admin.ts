import 'server-only';

import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import { supabase, isMockMode } from './supabase';
import { hasRealSupabaseAdminConfig, resolveDataRuntimeMode } from './runtime-mode';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
const realSupabaseAdmin = hasRealSupabaseAdminConfig(process.env)
  ? createClient<Database>(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

/**
 * Administrative capability for authorized server code only.
 *
 * The checked-in Database type does not yet describe every table used by the
 * legacy admin call sites. Keep that existing loose contract at this boundary;
 * the security property here is the server-only module, not a partial schema
 * pretending to be complete.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const supabaseAdmin: any = new Proxy({}, {
  get(_target, prop) {
    if (isMockMode) {
      return (supabase as unknown as Record<string | symbol, unknown>)[prop];
    }
    if (resolveDataRuntimeMode(process.env) === 'misconfigured') {
      throw new Error('Supabase runtime is not configured. Administrative operations are unavailable.');
    }
    if (!realSupabaseAdmin) {
      throw new Error('Supabase admin runtime is not configured. Administrative operations are unavailable.');
    }
    return (realSupabaseAdmin as unknown as Record<string | symbol, unknown>)[prop];
  },
});
