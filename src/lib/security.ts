import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { supabase, isMockMode } from './supabase';
import { createRequestSupabaseClient } from './supabase-request';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

/**
 * Validates external URLs for SSRF protection (Rule 4).
 * Enforces strict http/https protocols and rejects loopback, local, and private IP ranges.
 */
export function isSafeUrl(urlStr: string): { safe: boolean; reason?: string } {
  try {
    const parsed = new URL(urlStr);
    
    // 1. Protocol check: only http and https allowed
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { safe: false, reason: 'Protocolo inválido. Apenas HTTP e HTTPS são permitidos.' };
    }

    const hostname = parsed.hostname.toLowerCase();

    // 2. Reject localhost aliases
    if (
      hostname === 'localhost' ||
      hostname === '0.0.0.0' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local')
    ) {
      return { safe: false, reason: 'Acesso a endereços locais ou de loopback é proibido.' };
    }

    // 3. IPv4 checks for private / link-local / cloud metadata ranges
    const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
    const ipv4Match = hostname.match(ipv4Regex);

    if (ipv4Match) {
      const p1 = parseInt(ipv4Match[1], 10);
      const p2 = parseInt(ipv4Match[2], 10);

      // Loopback (127.0.0.0/8)
      if (p1 === 127) {
        return { safe: false, reason: 'Acesso ao IP de loopback (127.x.x.x) é proibido.' };
      }
      // Private Class A (10.0.0.0/8)
      if (p1 === 10) {
        return { safe: false, reason: 'Acesso a redes privadas Classe A (10.x.x.x) é proibido.' };
      }
      // Private Class B (172.16.0.0/12 -> 172.16.x.x to 172.31.x.x)
      if (p1 === 172 && p2 >= 16 && p2 <= 31) {
        return { safe: false, reason: 'Acesso a redes privadas Classe B (172.16-31.x.x) é proibido.' };
      }
      // Private Class C (192.168.0.0/16)
      if (p1 === 192 && p2 === 168) {
        return { safe: false, reason: 'Acesso a redes privadas Classe C (192.168.x.x) é proibido.' };
      }
      // Link-local / Cloud Instance Metadata AWS/GCP (169.254.0.0/16, including 169.254.169.254)
      if (p1 === 169 && p2 === 254) {
        return { safe: false, reason: 'Acesso a endereços de metadados da nuvem (169.254.x.x) é proibido.' };
      }
      // 0.0.0.0
      if (p1 === 0) {
        return { safe: false, reason: 'Acesso a 0.0.0.0 é proibido.' };
      }
    }

    // 4. IPv6 loopback / local checks
    const cleanHostname = hostname.replace(/^\[|\]$/g, '').toLowerCase();
    if (
      cleanHostname === '::1' ||
      cleanHostname.startsWith('fe80') ||
      cleanHostname.startsWith('fc00') ||
      cleanHostname.startsWith('fd00')
    ) {
      return { safe: false, reason: 'Acesso a endereços IPv6 locais ou de link-local é proibido.' };
    }

    return { safe: true };
  } catch {
    return { safe: false, reason: 'URL inválida ou malformada.' };
  }
}

export interface UserProfile {
  id: string;
  role: 'admin' | 'user' | string;
  client_id?: string | null;
}

export type TenantAuthorization =
  | { authorized: true; clientId: string }
  | { authorized: false; reason: 'missing_profile_tenant' | 'tenant_mismatch' };

/**
 * Object-level authorization for tenant-scoped API resources.
 * A role never grants an implicit cross-tenant bypass.
 */
export function authorizeTenant(profile: UserProfile | null | undefined, requestedClientId?: string | null): TenantAuthorization {
  const ownedClientId = profile?.client_id;
  if (!ownedClientId) return { authorized: false, reason: 'missing_profile_tenant' };
  if (requestedClientId && requestedClientId !== ownedClientId) {
    return { authorized: false, reason: 'tenant_mismatch' };
  }
  return { authorized: true, clientId: ownedClientId };
}

export function timingSafeEqualText(actual: string | null, expected: string): boolean {
  if (!actual) return false;
  const actualBuffer = Buffer.from(actual, 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

/**
 * Validates user session in API routes (Rule 3).
 * Validates a bearer identity and its user_profiles record. Test identity is opt-in and explicit.
 */
type ApiSessionClient = Pick<SupabaseClient<Database>, 'auth' | 'from'>;

export interface ApiSessionValidationDependencies {
  useRealSessionTransport?: true;
  createRequestClient?: (accessToken: string) => ApiSessionClient;
}

export function getBearerAccessToken(request: NextRequest): string | null {
  const authorization = request.headers.get('authorization');
  const match = authorization?.match(/^Bearer ([^\s,]+)$/);
  return match?.[1] ?? null;
}

export async function validateApiSession(
  request: NextRequest,
  dependencies: ApiSessionValidationDependencies = {},
): Promise<{ authorized: boolean; userId?: string; profile?: UserProfile | null }> {
  try {
    let userId: string | undefined;
    const useTestTransport = isMockMode && !dependencies.useRealSessionTransport;
    let sessionClient: ApiSessionClient;

    if (useTestTransport) {
      userId = request.headers.get('x-zelo-test-user-id') || undefined;
      if (!userId) return { authorized: false };
      sessionClient = supabase;
    } else {
      const token = getBearerAccessToken(request);
      if (!token) return { authorized: false };
      sessionClient = (dependencies.createRequestClient ?? createRequestSupabaseClient)(token);
      const { data: { user }, error } = await sessionClient.auth.getUser(token);
      if (!error && user) {
        userId = user.id;
      }
    }

    if (!userId) {
      return { authorized: false };
    }

    const { data: profile, error: profileError } = await sessionClient
      .from('user_profiles')
      .select('id, role, client_id')
      .eq('id', userId)
      .single();

    if (profileError || !profile) return { authorized: false };

    return {
      authorized: true,
      userId,
      profile: profile as UserProfile
    };
  } catch (err) {
    console.error('API session validation error:', err);
    return { authorized: false };
  }
}

/**
 * Validates secret header for cron jobs (Rule 3).
 * Checks Authorization header against CRON_SECRET environment variable.
 */
export function validateCronSecret(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error('[Security] CRON_SECRET is not configured. Blocking request.');
    return false;
  }

  const authHeader = request.headers.get('authorization');
  const expectedHeader = `Bearer ${cronSecret}`;
  return timingSafeEqualText(authHeader, expectedHeader);
}

/** Validate an Evolution secret already resolved for the signed provider instance. */
export function validateWebhookSecret(request: NextRequest, expectedSecret: string): boolean {
  const headerSecret = request.headers.get('x-evolution-secret') || request.headers.get('apikey');
  if (!expectedSecret) {
    console.error('[Security] Evolution webhook secret is not configured. Blocking request.');
    return false;
  }
  return timingSafeEqualText(headerSecret, expectedSecret);
}

/** Resolve the per-instance Evolution webhook secret without accepting a shared fallback. */
export function getEvolutionWebhookSecret(instance: string): string | null {
  const raw = process.env.EVOLUTION_WEBHOOK_SECRETS_JSON;
  if (!raw || !instance) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const secret = parsed[instance];
    return typeof secret === 'string' && secret.length >= 16 ? secret : null;
  } catch {
    return null;
  }
}

/**
 * Sanitizes user input before embedding into LLM prompts (Rule 5).
 * Prevents delimiter escape (e.g., breaking out of triple quotes """ ).
 */
export function sanitizePromptInput(input: string | null | undefined): string {
  if (!input) return '';
  // Replace triple quotes with escaped representation
  return input.replace(/"""/g, '\\"\\"\\"').trim();
}

/**
 * Validates x-hub-signature-256 header for Meta Lead Ads webhooks.
 * Uses HMAC-SHA256 with META_APP_SECRET environment variable.
 */
export function validateMetaSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.META_APP_SECRET;
  if (!secret) {
    console.error('[Security] META_APP_SECRET is not configured. Blocking request.');
    return false;
  }

  if (!signatureHeader || !signatureHeader.toLowerCase().startsWith('sha256=')) {
    return false;
  }

  try {
    const signatureHex = signatureHeader.substring(7);
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(rawBody);
    const expectedSignatureHex = hmac.digest('hex');

    const signatureBuffer = Buffer.from(signatureHex, 'hex');
    const expectedBuffer = Buffer.from(expectedSignatureHex, 'hex');

    if (signatureBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(signatureBuffer, expectedBuffer);
  } catch (err) {
    console.error('Error validating Meta signature:', err);
    return false;
  }
}

/**
 * Recursively sanitizes all string values within an object for safe LLM prompt embedding.
 * Prevents prompt injection via nested object properties (e.g., brand_identity fields).
 * Returns a deep-cloned object with all string values sanitized via sanitizePromptInput().
 */
export function sanitizeObjectForPrompt<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') return sanitizePromptInput(obj) as unknown as T;
  if (typeof obj === 'number' || typeof obj === 'boolean') return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObjectForPrompt(item)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      sanitized[key] = sanitizeObjectForPrompt(value);
    }
    return sanitized as T;
  }
  return obj;
}

/**
 * Creates a sliding-window in-memory rate limiter.
 * Returns a function that checks if a given key (userId/IP) has exceeded the limit.
 * Automatically cleans up expired entries to prevent memory leaks.
 * 
 * @param maxRequests Maximum number of requests allowed within the window.
 * @param windowMs Time window in milliseconds (default: 60_000 = 1 minute).
 */
export function createRateLimiter(maxRequests: number, windowMs: number = 60_000) {
  const requests = new Map<string, number[]>();
  let lastCleanup = Date.now();
  const CLEANUP_INTERVAL = windowMs * 2;

  return {
    /**
     * Checks if the given key is rate-limited.
     * @returns { allowed: boolean, remaining: number, retryAfterMs?: number }
     */
    check(key: string): { allowed: boolean; remaining: number; retryAfterMs?: number } {
      const now = Date.now();

      // Periodic cleanup to prevent memory leak from stale keys
      if (now - lastCleanup > CLEANUP_INTERVAL) {
        for (const [k, timestamps] of requests.entries()) {
          const valid = timestamps.filter((t) => now - t < windowMs);
          if (valid.length === 0) {
            requests.delete(k);
          } else {
            requests.set(k, valid);
          }
        }
        lastCleanup = now;
      }

      const timestamps = requests.get(key) || [];
      const validTimestamps = timestamps.filter((t) => now - t < windowMs);

      if (validTimestamps.length >= maxRequests) {
        const oldestValid = validTimestamps[0];
        const retryAfterMs = windowMs - (now - oldestValid);
        return { allowed: false, remaining: 0, retryAfterMs };
      }

      validTimestamps.push(now);
      requests.set(key, validTimestamps);

      return { allowed: true, remaining: maxRequests - validTimestamps.length };
    },
  };
}

/**
 * Redacts sensitive credentials (API keys, tokens, secret headers, passwords) from text
 * to prevent leakage in public logs and health telemetry outputs (Rule 2).
 */
export function redactCredentials(input: string | null | undefined): string {
  if (!input) return '';
  let sanitized = String(input);

  // 1. Redact known environment secrets if present in the string
  const knownSecrets = [
    process.env.GEMINI_API_KEY,
    process.env.SUPABASE_SECRET_KEY,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.EVOLUTION_API_KEY,
    process.env.CRON_SECRET,
    process.env.META_APP_SECRET,
    process.env.MERCADOPAGO_WEBHOOK_SECRET,
    ...(() => {
      try {
        const parsed = JSON.parse(process.env.EVOLUTION_WEBHOOK_SECRETS_JSON || '{}') as Record<string, unknown>;
        return Object.values(parsed).filter((value): value is string => typeof value === 'string');
      } catch {
        return [];
      }
    })(),
  ];

  for (const secret of knownSecrets) {
    if (secret && secret.length >= 6 && !secret.includes('placeholder') && !secret.includes('mock')) {
      sanitized = sanitized.split(secret).join('[REDACTED]');
    }
  }

  // 2. Pattern-based redaction for bearer tokens, keys, authorization headers, passwords
  sanitized = sanitized
    .replace(/Bearer\s+[a-zA-Z0-9_\-\.]+/gi, 'Bearer [REDACTED]')
    .replace(/(api[_-]?key|secret|token|password|auth|authorization)[=:]\s*["']?([a-zA-Z0-9_\-\.]{8,})["']?/gi, '$1=[REDACTED]');

  return sanitized;
}

/**
 * Deep redacts credentials inside an object, array, or error structure.
 */
export function redactObject<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') return redactCredentials(obj) as unknown as T;
  if (typeof obj === 'number' || typeof obj === 'boolean') return obj;
  if (obj instanceof Error) {
    const redactedErr = new Error(redactCredentials(obj.message));
    if (obj.stack) redactedErr.stack = redactCredentials(obj.stack);
    return redactedErr as unknown as T;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => redactObject(item)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const redacted: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      const lowerKey = key.toLowerCase();
      if (
        lowerKey.includes('key') ||
        lowerKey.includes('secret') ||
        lowerKey.includes('token') ||
        lowerKey.includes('password') ||
        lowerKey.includes('authorization')
      ) {
        redacted[key] = '[REDACTED]';
      } else {
        redacted[key] = redactObject(value);
      }
    }
    return redacted as T;
  }
  return obj;
}
