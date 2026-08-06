---
name: security-sanitization
description: Security standards, SSRF protection, prompt injection escaping, API session validation, and private secret key isolation for Zelo.AI.
---

# Zelo.AI - Security & Sanitization Standard

> **Base rules** are defined in `AGENTS.md` Section 2 (Security Guardian & Protection Standards). This skill provides **implementation details and code patterns** for agents writing or reviewing security-sensitive code.

## 🛡️ 1. API Route Protection — Code Patterns

Apply one of the following authentication strategies to every mutative route:

### User Session Authentication
```ts
import { validateApiSession } from '@/lib/auth';

export async function POST(request: Request) {
  const session = await validateApiSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  // ... route logic
}
```

### Cron Job Secret Authorization
```ts
const authHeader = request.headers.get('authorization');
if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}
```

### Webhook Secret Validation
- **WhatsApp (Evolution API):** Validate `x-evolution-secret` header.
- **Meta Lead Ads:** Validate HMAC SHA-256 via `x-hub-signature-256` against `META_APP_SECRET`.
- **Mercado Pago:** Validate payment by fetching `https://api.mercadopago.com/v1/payments/{id}` with `MERCADOPAGO_ACCESS_TOKEN`.

---

## 🌐 2. SSRF `isSafeUrl()` — When to Apply

Apply `isSafeUrl()` from `src/lib/security.ts` before ANY:
- `fetch()` to user-supplied or webhook-supplied URLs
- Headless browser navigation to external URLs
- Meta Graph API calls with user-supplied `leadgen_id`

---

## 🧹 3. Prompt Injection `sanitizePromptInput()` — Code Pattern

```ts
import { sanitizePromptInput } from '@/lib/security';

const sanitizedInput = sanitizePromptInput(userRawText);
const prompt = `Analise o texto do cliente delimitado abaixo:
"""
${sanitizedInput}
"""
Extraia as informações em formato JSON estrito.`;
```

Always pair with `responseMimeType: 'application/json'` in Gemini model options.
