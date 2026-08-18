import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { supabase, isMockMode } from './supabase';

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

/**
 * Validates user session in API routes (Rule 3).
 * Checks Supabase authentication token or allows fallback in mock mode.
 */
export async function validateApiSession(request: NextRequest): Promise<{ authorized: boolean; userId?: string; profile?: UserProfile | null }> {
  // If in mock mode or REAL_DB is not explicitly enabled, allow request with default mock user
  if (isMockMode || process.env.REAL_DB !== 'true') {
    return {
      authorized: true,
      userId: 'mock-user-123',
      profile: { id: 'mock-user-123', role: 'admin', client_id: 'mock-client-123' }
    };
  }

  try {
    let userId: string | undefined;
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (!error && user) {
        userId = user.id;
      }
    }

    if (!userId) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && session.user) {
        userId = session.user.id;
      }
    }

    if (!userId) {
      return { authorized: false };
    }

    // Fetch profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    return {
      authorized: true,
      userId,
      profile: profile || { id: userId, role: 'client', client_id: userId }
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
    if (process.env.NODE_ENV === 'production') {
      console.error('[CRITICAL] CRON_SECRET not set in production. Blocking request.');
      return false;
    }
    console.warn('[Security Warning] CRON_SECRET is not configured in environment variables. Allowing in dev.');
    return true;
  }

  const authHeader = request.headers.get('authorization');
  if (!authHeader) return false;

  const expectedHeader = `Bearer ${cronSecret}`;
  return authHeader === expectedHeader;
}

/**
 * Validates secret header for webhooks (Rule 3).
 * Checks x-evolution-secret header against EVOLUTION_WEBHOOK_SECRET environment variable.
 */
export function validateWebhookSecret(request: NextRequest, customSecret?: string): boolean {
  const headerSecret = request.headers.get('x-evolution-secret') || request.headers.get('apikey') || request.headers.get('x-mp-secret') || request.headers.get('x-signature');

  const webhookSecret = customSecret ?? (process.env.EVOLUTION_WEBHOOK_SECRET || process.env.EVOLUTION_API_KEY);

  if (!webhookSecret) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[CRITICAL] Webhook secret not set in production. Blocking request.');
      return false;
    }
    console.warn('[Security Warning] Webhook secret is not configured in environment variables. Allowing in dev.');
    return true;
  }

  return headerSecret === webhookSecret;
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
    if (process.env.NODE_ENV === 'production') {
      console.error('[CRITICAL] META_APP_SECRET not set in production. Blocking request.');
      return false;
    }
    console.warn('[Security Warning] META_APP_SECRET is not configured in environment variables. Allowing in dev.');
    return true;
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
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.EVOLUTION_API_KEY,
    process.env.CRON_SECRET,
    process.env.META_APP_SECRET,
    process.env.MERCADOPAGO_WEBHOOK_SECRET,
    process.env.EVOLUTION_WEBHOOK_SECRET,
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


