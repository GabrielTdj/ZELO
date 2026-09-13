import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import { hasRealSupabasePublicConfig } from './runtime-mode';

export interface RequestSupabaseClientOptions {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  fetch?: typeof fetch;
}

/**
 * Creates an immutable Supabase client for one authenticated API request.
 * The bearer is propagated to Auth and PostgREST; no session is persisted or
 * shared with another request.
 */
export function createRequestSupabaseClient(
  accessToken: string,
  options: RequestSupabaseClientOptions = {},
): SupabaseClient<Database> {
  const supabaseUrl = options.supabaseUrl ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = options.supabaseAnonKey ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const environment = {
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey,
  };

  if (!accessToken || !hasRealSupabasePublicConfig(environment)) {
    throw new Error('Authenticated Supabase request client is not configured.');
  }

  return createClient<Database>(supabaseUrl!, supabaseAnonKey!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      ...(options.fetch ? { fetch: options.fetch } : {}),
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}
