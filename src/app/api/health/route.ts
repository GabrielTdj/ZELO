import { NextResponse } from 'next/server';
import { withApiErrorHandler } from '@/lib/api-error-handler';
import { runSreInspection } from '@/lib/sre-engine';
import { supabaseAdmin, isMockMode } from '@/lib/supabase';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { isSafeUrl, redactObject } from '@/lib/security';

export const dynamic = 'force-dynamic';

interface ServiceStatus {
  status: 'up' | 'down';
  latency_ms: number;
}

const TIMEOUT_MS = 2500;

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

async function checkDatabase(): Promise<ServiceStatus> {
  const start = Date.now();
  try {
    await checkWithTimeout(async () => {
      const { error } = await supabaseAdmin.from('clients').select('id').limit(1);
      if (error) throw error;
    });
    return { status: 'up', latency_ms: Date.now() - start };
  } catch (err) {
    console.warn('[Health] Database check failed:', err instanceof Error ? err.message : err);
    return { status: 'down', latency_ms: Date.now() - start };
  }
}

async function checkGemini(): Promise<ServiceStatus> {
  const start = Date.now();
  try {
    await checkWithTimeout(async () => {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey.includes('placeholder') || apiKey.includes('mock')) {
        const genAI = new GoogleGenerativeAI(apiKey || 'placeholder-gemini-key');
        genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
        return;
      }

      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
      await model.countTokens({
        contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
      });
    });
    return { status: 'up', latency_ms: Date.now() - start };
  } catch (err) {
    console.warn('[Health] Gemini AI check failed:', err instanceof Error ? err.message : err);
    return { status: 'down', latency_ms: Date.now() - start };
  }
}

async function checkEvolutionApi(): Promise<ServiceStatus> {
  const start = Date.now();
  try {
    await checkWithTimeout(async () => {
      const evoUrl = process.env.EVOLUTION_API_URL;
      const evoKey = process.env.EVOLUTION_API_KEY;

      if (!evoUrl || isMockMode) {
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
    console.warn('[Health] Evolution API check failed:', err instanceof Error ? err.message : err);
    return { status: 'down', latency_ms: Date.now() - start };
  }
}

/**
 * GET /api/health
 * Public & Internal SRE Health Check endpoint with response time metrics.
 */
export const GET = withApiErrorHandler(async function GET() {
  const start = Date.now();

  const [dbResult, geminiResult, evoResult, sreResult] = await Promise.all([
    checkDatabase(),
    checkGemini(),
    checkEvolutionApi(),
    runSreInspection(),
  ]);

  const isDbUp = dbResult.status === 'up';
  const isGeminiUp = geminiResult.status === 'up';
  const isEvoUp = evoResult.status === 'up';

  const isHealthy = isDbUp && isGeminiUp && sreResult.diagnostics.every((d) => d.severity !== 'P0');
  const isDegraded = !isEvoUp || sreResult.diagnostics.some((d) => d.severity === 'P1');

  const overallStatus = !isHealthy ? 'unhealthy' : isDegraded ? 'degraded' : 'healthy';

  const sanitizedDiagnostics = redactObject(sreResult.diagnostics);

  return NextResponse.json(
    {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      latency_ms: Date.now() - start,
      database: dbResult.status,
      services: {
        database: dbResult,
        gemini_ai: geminiResult,
        evolution_api: evoResult,
      },
      sre_inspection: {
        status: sreResult.status,
        auto_healed_count: sreResult.autoHealedCount,
        incidents_count: sanitizedDiagnostics.length,
        diagnostics: sanitizedDiagnostics,
      },
    },
    { status: 200 }
  );
}, { routeName: '/api/health' });

