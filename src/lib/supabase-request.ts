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
function createAuthenticatedClient<Schema>(
  accessToken: string,
  options: RequestSupabaseClientOptions = {},
): SupabaseClient<Schema> {
  const supabaseUrl = options.supabaseUrl ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = options.supabaseAnonKey ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const environment = {
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey,
  };

  if (!accessToken || !hasRealSupabasePublicConfig(environment)) {
    throw new Error('Authenticated Supabase request client is not configured.');
  }

  return createClient<Schema>(supabaseUrl!, supabaseAnonKey!, {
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

export function createRequestSupabaseClient(accessToken: string, options: RequestSupabaseClientOptions = {}): SupabaseClient<Database> {
  return createAuthenticatedClient<Database>(accessToken, options);
}

// RPC-only typed surface: the legacy table interfaces do not implement the SDK's
// GenericTable contract (Relationships/record rows). Do not cast RPC args to never
// or invent foreign-key metadata to make a new function call type-check.
type RequestRpcDatabase = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Database['public']['Functions'];
  };
};

export function createRequestRpcClient(accessToken: string, options: RequestSupabaseClientOptions = {}) {
  return createAuthenticatedClient<RequestRpcDatabase>(accessToken, options);
}
