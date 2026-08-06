import { NextResponse } from 'next/server';
import { supabaseAdmin, isMockMode } from '@/lib/supabase';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { isSafeUrl } from '@/lib/security';
import { withApiErrorHandler } from '@/lib/api-error-handler';

export const dynamic = 'force-dynamic';

interface ServiceStatus {
  status: 'up' | 'down';
  latency_ms: number;
}

const TIMEOUT_MS = 2500;

/**
 * Wraps an async check in a hard timeout promise limit.
 */
function checkWithTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number = TIMEOUT_MS
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout of ${timeoutMs}ms exceeded`));
    }, timeoutMs);

    fn()
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Checks Supabase Postgres database connectivity.
 */
async function checkDatabase(): Promise<ServiceStatus> {
  const start = Date.now();
  try {
    await checkWithTimeout(async () => {
      const { error } = await supabaseAdmin.from('clients').select('id').limit(1);
      if (error) throw error;
    });
    return { status: 'up', latency_ms: Date.now() - start };
  } catch (err) {
    console.warn('[Healthz] Database check failed:', err instanceof Error ? err.message : err);
    return { status: 'down', latency_ms: Date.now() - start };
  }
}

/**
 * Checks Google Gemini SDK instantiation / API responsiveness.
 */
async function checkGemini(): Promise<ServiceStatus> {
  const start = Date.now();
  try {
    await checkWithTimeout(async () => {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey.includes('placeholder') || apiKey.includes('mock')) {
        // In mock or development environment, verify SDK instantiation without network request
        const genAI = new GoogleGenerativeAI(apiKey || 'placeholder-gemini-key');
        genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
        return;
      }

      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
      // Call countTokens as a lightweight API ping without generating text tokens
      await model.countTokens({
        contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
      });
    });
    return { status: 'up', latency_ms: Date.now() - start };
  } catch (err) {
    console.warn('[Healthz] Gemini AI check failed:', err instanceof Error ? err.message : err);
    return { status: 'down', latency_ms: Date.now() - start };
  }
}

/**
 * Checks Evolution API connectivity.
 */
async function checkEvolutionApi(): Promise<ServiceStatus> {
  const start = Date.now();
  try {
    await checkWithTimeout(async () => {
      const evoUrl = process.env.EVOLUTION_API_URL;
      const evoKey = process.env.EVOLUTION_API_KEY;

      if (!evoUrl || isMockMode) {
        // In mock/demo mode or when Evolution API URL is not set, report up with 0 latency
        return;
      }

      const safeCheck = isSafeUrl(evoUrl);
      if (!safeCheck.safe) {
        throw new Error(safeCheck.reason || 'URL inválida para Evolution API');
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

      try {
        const response = await fetch(evoUrl, {
          method: 'GET',
          headers: evoKey ? { apikey: evoKey } : {},
          signal: controller.signal,
        });

        if (!response) {
          throw new Error('Sem resposta da Evolution API');
        }
      } finally {
        clearTimeout(timeout);
      }
    });
    return { status: 'up', latency_ms: Date.now() - start };
  } catch (err) {
    console.warn('[Healthz] Evolution API check failed:', err instanceof Error ? err.message : err);
    return { status: 'down', latency_ms: Date.now() - start };
  }
}

/**
 * GET /api/healthz
 * Public health check endpoint for monitoring core platform services.
 */
export const GET = withApiErrorHandler(async function GET() {
  const results = await Promise.allSettled([
    checkDatabase(),
    checkGemini(),
    checkEvolutionApi(),
  ]);

  const database =
    results[0].status === 'fulfilled'
      ? results[0].value
      : { status: 'down' as const, latency_ms: 0 };

  const gemini_ai =
    results[1].status === 'fulfilled'
      ? results[1].value
      : { status: 'down' as const, latency_ms: 0 };

  const evolution_api =
    results[2].status === 'fulfilled'
      ? results[2].value
      : { status: 'down' as const, latency_ms: 0 };

  const isDbUp = database.status === 'up';
  const isGeminiUp = gemini_ai.status === 'up';
  const isEvoUp = evolution_api.status === 'up';

  let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

  if (!isDbUp || !isGeminiUp) {
    overallStatus = 'unhealthy';
  } else if (!isEvoUp) {
    overallStatus = 'degraded';
  }

  const statusCode = overallStatus === 'unhealthy' ? 503 : 200;

  return NextResponse.json(
    {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      services: {
        database,
        gemini_ai,
        evolution_api,
      },
    },
    { status: statusCode }
  );
}, { routeName: '/api/healthz' });

