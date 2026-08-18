/**
 * Zelo.AI Sentry PII & Sensitive Data Scrubber (LGPD Compliance & Security)
 */

// Known sensitive environment keys to purge if found in strings or object values
const SENSITIVE_ENV_KEYS = [
  'GEMINI_API_KEY',
  'EVOLUTION_API_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'CRON_SECRET',
  'META_APP_SECRET',
  'VERIFY_TOKEN',
  'JWT_SECRET',
];

// Regex for international & LatAm phone numbers (+55, +52, etc.)
const PHONE_REGEX = /(\+?\d{1,3}[-.\s]?)?(\(?\d{2,3}\)?[-.\s]?)?\d{4,5}[-.\s]?\d{4}/g;

// Regex for API keys and JWT tokens
const SECRET_PATTERNS = [
  /AIzaSy[A-Za-z0-9_-]{33}/g, // Gemini / Google API Key
  /sbp_[a-f0-9]{40}/g,        // Supabase service key / tokens
  /Bearer\s+[A-Za-z0-9._-]+/gi, // Bearer Auth Tokens
];

/**
 * Sanitizes plain text by stripping sensitive secrets, API keys, and anonymizing phone numbers.
 */
export function sanitizeText(text: string): string {
  if (!text || typeof text !== 'string') return text;

  let sanitized = text;

  // 1. Strip environment secret values if present in string
  for (const envKey of SENSITIVE_ENV_KEYS) {
    const val = process.env[envKey];
    if (val && val.length > 5) {
      sanitized = sanitized.split(val).join('[REDACTED_SECRET]');
    }
  }

  // 2. Strip secret patterns (API keys, JWT, Bearer tokens)
  for (const pattern of SECRET_PATTERNS) {
    sanitized = sanitized.replace(pattern, '[REDACTED_SECRET]');
  }

  // 3. Anonymize phone numbers (LGPD compliance)
  sanitized = sanitized.replace(PHONE_REGEX, '[ANONYMIZED_PHONE]');

  return sanitized;
}

/**
 * Recursively sanitizes objects, arrays, and primitives for Sentry extras/context/breadcrumbs.
 */
export function sanitizeData<T>(data: T, depth = 0): T {
  if (depth > 8 || data === null || data === undefined) {
    return data;
  }

  if (typeof data === 'string') {
    return sanitizeText(data) as unknown as T;
  }

  if (typeof data === 'number' || typeof data === 'boolean') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeData(item, depth + 1)) as unknown as T;
  }

  if (typeof data === 'object') {
    const scrubbed: Record<string, unknown> = {};
    for (const key of Object.keys(data as Record<string, unknown>)) {
      const lowerKey = key.toLowerCase();

      // Obfuscate explicit PII / secret keys
      if (
        lowerKey.includes('password') ||
        lowerKey.includes('secret') ||
        lowerKey.includes('token') ||
        lowerKey.includes('authorization') ||
        lowerKey.includes('apikey') ||
        lowerKey.includes('api_key')
      ) {
        scrubbed[key] = '[REDACTED_SECRET]';
      } else if (
        lowerKey.includes('phone') ||
        lowerKey.includes('whatsapp') ||
        lowerKey.includes('remotejid') ||
        lowerKey.includes('from_number')
      ) {
        scrubbed[key] = '[ANONYMIZED_PHONE]';
      } else if (
        lowerKey === 'message' ||
        lowerKey === 'text' ||
        lowerKey === 'content' ||
        lowerKey === 'caption' ||
        lowerKey === 'prompt'
      ) {
        scrubbed[key] = '[ANONYMIZED_MSG]';
      } else {
        scrubbed[key] = sanitizeData((data as Record<string, unknown>)[key], depth + 1);
      }
    }
    return scrubbed as unknown as T;
  }

  return data;
}
