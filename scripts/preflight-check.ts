/**
 * Zelo.AI - Pre-Flight Environment & Integration Connectivity Check
 * 
 * Validates presence, format, and live API connectivity for all required external services
 * prior to production deployment. Provides static-build safe fallbacks.
 * 
 * Run via CLI: npm run preflight
 */

import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load environment variables from .env.local and .env
const envLocalPath = path.resolve(process.cwd(), '.env.local');
const envPath = path.resolve(process.cwd(), '.env');

if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

// Terminal colors
const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  dim: '\x1b[2m',
};

const STATUS_BADGES = {
  OK: `${COLORS.green}[OK]${COLORS.reset}`,
  AVISO: `${COLORS.yellow}[AVISO]${COLORS.reset}`,
  FALHA: `${COLORS.red}[FALHA]${COLORS.reset}`,
};

export type CheckStatus = 'OK' | 'AVISO' | 'FALHA';

export interface CheckResult {
  category: string;
  variable: string;
  maskedValue: string;
  status: CheckStatus;
  message: string;
  detail?: string;
}

/**
 * Mask sensitive key values so private secrets are never exposed in terminal output.
 */
export function maskSecret(val: string | undefined): string {
  if (!val) return '(ausente)';
  if (val.startsWith('placeholder-') || val.includes('placeholder')) return '(placeholder)';
  if (val.length <= 8) return '****';
  return `${val.substring(0, 4)}...${val.substring(val.length - 4)}`;
}

/**
 * Safe mock fallback environment values for static build phase.
 */
export function getSafeEnvFallback(key: string): string {
  const fallbacks: Record<string, string> = {
    NEXT_PUBLIC_SUPABASE_URL: 'https://placeholder-supabase-url.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'placeholder-service-role-key',
    GEMINI_API_KEY: 'placeholder-gemini-api-key',
    EVOLUTION_API_URL: 'https://placeholder-evolution-api-url.com',
    EVOLUTION_API_KEY: 'placeholder-evolution-api-key',
    EVOLUTION_WEBHOOK_SECRET: 'placeholder-evolution-webhook-secret',
    GOOGLE_SERVICE_ACCOUNT_EMAIL: 'placeholder-service-account@project.iam.gserviceaccount.com',
    GOOGLE_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\nplaceholder-key\n-----END PRIVATE KEY-----',
    META_PAGE_ACCESS_TOKEN: 'placeholder-meta-page-access-token',
    META_APP_SECRET: 'placeholder-meta-app-secret',
    META_VERIFY_TOKEN: 'placeholder-meta-verify-token',
    MERCADOPAGO_ACCESS_TOKEN: 'placeholder-mercadopago-access-token',
    CRON_SECRET: 'placeholder-cron-secret-token',
    NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
  };
  return process.env[key] || fallbacks[key] || 'placeholder';
}

// -------------------------------------------------------------
// Individual Service Validation & Connectivity Pings
// -------------------------------------------------------------

async function checkSupabase(): Promise<CheckResult[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const results: CheckResult[] = [];

  const urlMasked = maskSecret(url);
  const keyMasked = maskSecret(key);

  if (!url || url.includes('placeholder')) {
    results.push({
      category: 'Supabase Database',
      variable: 'NEXT_PUBLIC_SUPABASE_URL',
      maskedValue: urlMasked,
      status: 'AVISO',
      message: 'NEXT_PUBLIC_SUPABASE_URL ausente ou usando valor placeholder.',
    });
  } else if (!url.startsWith('http://') && !url.startsWith('https://')) {
    results.push({
      category: 'Supabase Database',
      variable: 'NEXT_PUBLIC_SUPABASE_URL',
      maskedValue: urlMasked,
      status: 'FALHA',
      message: 'Formato de URL inválido para NEXT_PUBLIC_SUPABASE_URL.',
    });
  } else {
    results.push({
      category: 'Supabase Database',
      variable: 'NEXT_PUBLIC_SUPABASE_URL',
      maskedValue: urlMasked,
      status: 'OK',
      message: 'URL do Supabase formatada corretamente.',
    });
  }

  if (!key || key.includes('placeholder')) {
    results.push({
      category: 'Supabase Database',
      variable: 'SUPABASE_SERVICE_ROLE_KEY',
      maskedValue: keyMasked,
      status: 'AVISO',
      message: 'SUPABASE_SERVICE_ROLE_KEY ausente ou usando valor placeholder.',
    });
  } else {
    // Connectivity Ping
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const cleanUrl = url?.replace(/\/$/, '') || '';
      const res = await fetch(`${cleanUrl}/rest/v1/`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok || res.status === 204 || res.status === 404) {
        results.push({
          category: 'Supabase Database',
          variable: 'SUPABASE_SERVICE_ROLE_KEY',
          maskedValue: keyMasked,
          status: 'OK',
          message: 'Conectividade e Service Role Key validadas com sucesso.',
        });
      } else {
        results.push({
          category: 'Supabase Database',
          variable: 'SUPABASE_SERVICE_ROLE_KEY',
          maskedValue: keyMasked,
          status: 'FALHA',
          message: `Supabase REST API respondeu com status HTTP ${res.status}.`,
        });
      }
    } catch (err: any) {
      results.push({
        category: 'Supabase Database',
        variable: 'SUPABASE_SERVICE_ROLE_KEY',
        maskedValue: keyMasked,
        status: 'FALHA',
        message: `Falha na conexão com Supabase: ${err.message || 'Timeout/Erro de rede'}`,
      });
    }
  }

  return results;
}

async function checkGemini(): Promise<CheckResult> {
  const key = process.env.GEMINI_API_KEY;
  const keyMasked = maskSecret(key);

  if (!key || key.trim() === '' || key.includes('placeholder')) {
    return {
      category: 'Gemini AI Engine',
      variable: 'GEMINI_API_KEY',
      maskedValue: keyMasked,
      status: 'AVISO',
      message: 'GEMINI_API_KEY ausente ou em modo placeholder. (Respostas de IA usarão mock)',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      return {
        category: 'Gemini AI Engine',
        variable: 'GEMINI_API_KEY',
        maskedValue: keyMasked,
        status: 'OK',
        message: 'Conexão e chave Gemini AI API validadas via Google Cloud.',
      };
    } else {
      const data = await res.json().catch(() => ({}));
      return {
        category: 'Gemini AI Engine',
        variable: 'GEMINI_API_KEY',
        maskedValue: keyMasked,
        status: 'FALHA',
        message: `Gemini API retornou erro HTTP ${res.status}: ${data?.error?.message || 'Chave inválida ou quota excedida'}`,
      };
    }
  } catch (err: any) {
    return {
      category: 'Gemini AI Engine',
      variable: 'GEMINI_API_KEY',
      maskedValue: keyMasked,
      status: 'FALHA',
      message: `Erro de rede ao conectar com Gemini API: ${err.message || 'Timeout'}`,
    };
  }
}

async function checkEvolutionApi(): Promise<CheckResult[]> {
  const url = process.env.EVOLUTION_API_URL;
  const key = process.env.EVOLUTION_API_KEY;
  const secret = process.env.EVOLUTION_WEBHOOK_SECRET;
  const results: CheckResult[] = [];

  const urlMasked = maskSecret(url);
  const keyMasked = maskSecret(key);
  const secretMasked = maskSecret(secret);

  if (!url || url.includes('placeholder')) {
    results.push({
      category: 'Evolution API (WhatsApp)',
      variable: 'EVOLUTION_API_URL',
      maskedValue: urlMasked,
      status: 'AVISO',
      message: 'EVOLUTION_API_URL ausente ou em placeholder.',
    });
  } else if (!url.startsWith('http://') && !url.startsWith('https://')) {
    results.push({
      category: 'Evolution API (WhatsApp)',
      variable: 'EVOLUTION_API_URL',
      maskedValue: urlMasked,
      status: 'FALHA',
      message: 'Formato de URL inválido para EVOLUTION_API_URL.',
    });
  } else {
    results.push({
      category: 'Evolution API (WhatsApp)',
      variable: 'EVOLUTION_API_URL',
      maskedValue: urlMasked,
      status: 'OK',
      message: 'URL da Evolution API formatada corretamente.',
    });
  }

  if (!key || key.includes('placeholder')) {
    results.push({
      category: 'Evolution API (WhatsApp)',
      variable: 'EVOLUTION_API_KEY',
      maskedValue: keyMasked,
      status: 'AVISO',
      message: 'EVOLUTION_API_KEY ausente ou em placeholder.',
    });
  } else {
    // Ping check
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const cleanUrl = url?.replace(/\/$/, '') || '';
      const res = await fetch(`${cleanUrl}/instance/fetchInstances`, {
        headers: { apikey: key },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok) {
        results.push({
          category: 'Evolution API (WhatsApp)',
          variable: 'EVOLUTION_API_KEY',
          maskedValue: keyMasked,
          status: 'OK',
          message: 'Autenticação e instâncias da Evolution API validadas.',
        });
      } else if (res.status === 401 || res.status === 403) {
        results.push({
          category: 'Evolution API (WhatsApp)',
          variable: 'EVOLUTION_API_KEY',
          maskedValue: keyMasked,
          status: 'FALHA',
          message: `EVOLUTION_API_KEY rejeitada (HTTP ${res.status}).`,
        });
      } else {
        results.push({
          category: 'Evolution API (WhatsApp)',
          variable: 'EVOLUTION_API_KEY',
          maskedValue: keyMasked,
          status: 'AVISO',
          message: `Evolution API respondeu com status HTTP ${res.status}.`,
        });
      }
    } catch (err: any) {
      results.push({
        category: 'Evolution API (WhatsApp)',
        variable: 'EVOLUTION_API_KEY',
        maskedValue: keyMasked,
        status: 'FALHA',
        message: `Falha na conexão com Evolution API: ${err.message || 'Timeout'}`,
      });
    }
  }

  if (!secret || secret.includes('placeholder')) {
    results.push({
      category: 'Evolution API (WhatsApp)',
      variable: 'EVOLUTION_WEBHOOK_SECRET',
      maskedValue: secretMasked,
      status: 'AVISO',
      message: 'EVOLUTION_WEBHOOK_SECRET não configurado ou em placeholder.',
    });
  } else {
    results.push({
      category: 'Evolution API (WhatsApp)',
      variable: 'EVOLUTION_WEBHOOK_SECRET',
      maskedValue: secretMasked,
      status: 'OK',
      message: 'EVOLUTION_WEBHOOK_SECRET presente e formatado.',
    });
  }

  return results;
}

async function checkGoogleCalendar(): Promise<CheckResult[]> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKeyRaw = process.env.GOOGLE_PRIVATE_KEY;
  const results: CheckResult[] = [];

  const emailMasked = maskSecret(email);
  const keyMasked = maskSecret(privateKeyRaw);

  if (!email || email.includes('placeholder')) {
    results.push({
      category: 'Google Calendar Integration',
      variable: 'GOOGLE_SERVICE_ACCOUNT_EMAIL',
      maskedValue: emailMasked,
      status: 'AVISO',
      message: 'GOOGLE_SERVICE_ACCOUNT_EMAIL ausente ou em placeholder.',
    });
  } else if (!email.includes('@')) {
    results.push({
      category: 'Google Calendar Integration',
      variable: 'GOOGLE_SERVICE_ACCOUNT_EMAIL',
      maskedValue: emailMasked,
      status: 'FALHA',
      message: 'Formato de e-mail inválido para GOOGLE_SERVICE_ACCOUNT_EMAIL.',
    });
  } else {
    results.push({
      category: 'Google Calendar Integration',
      variable: 'GOOGLE_SERVICE_ACCOUNT_EMAIL',
      maskedValue: emailMasked,
      status: 'OK',
      message: 'E-mail de Service Account formatado corretamente.',
    });
  }

  if (!privateKeyRaw || privateKeyRaw.includes('placeholder')) {
    results.push({
      category: 'Google Calendar Integration',
      variable: 'GOOGLE_PRIVATE_KEY',
      maskedValue: keyMasked,
      status: 'AVISO',
      message: 'GOOGLE_PRIVATE_KEY ausente ou em placeholder.',
    });
  } else {
    const formattedKey = privateKeyRaw.replace(/\\n/g, '\n');
    if (!formattedKey.includes('-----BEGIN PRIVATE KEY-----') || !formattedKey.includes('-----END PRIVATE KEY-----')) {
      results.push({
        category: 'Google Calendar Integration',
        variable: 'GOOGLE_PRIVATE_KEY',
        maskedValue: keyMasked,
        status: 'FALHA',
        message: 'GOOGLE_PRIVATE_KEY não contém cabeçalho/rodapé RSA PEM válido.',
      });
    } else {
      // Authenticate token via googleapis JWT
      try {
        const { google } = await import('googleapis');
        const auth = new google.auth.JWT({
          email: email || '',
          key: formattedKey,
          scopes: ['https://www.googleapis.com/auth/calendar'],
        });
        
        await auth.getAccessToken();
        results.push({
          category: 'Google Calendar Integration',
          variable: 'GOOGLE_PRIVATE_KEY',
          maskedValue: keyMasked,
          status: 'OK',
          message: 'Autenticação JWT com Google OAuth 2.0 confirmada com sucesso.',
        });
      } catch (err: any) {
        results.push({
          category: 'Google Calendar Integration',
          variable: 'GOOGLE_PRIVATE_KEY',
          maskedValue: keyMasked,
          status: 'FALHA',
          message: `Falha na assinatura/validação JWT do Google: ${err.message || 'Chave inválida'}`,
        });
      }
    }
  }

  return results;
}

async function checkMetaIntegration(): Promise<CheckResult[]> {
  const pageToken = process.env.META_PAGE_ACCESS_TOKEN;
  const appSecret = process.env.META_APP_SECRET;
  const verifyToken = process.env.META_VERIFY_TOKEN;
  const results: CheckResult[] = [];

  const tokenMasked = maskSecret(pageToken);
  const secretMasked = maskSecret(appSecret);
  const verifyMasked = maskSecret(verifyToken);

  if (!pageToken || pageToken.includes('placeholder')) {
    results.push({
      category: 'Meta Lead Ads & Instagram',
      variable: 'META_PAGE_ACCESS_TOKEN',
      maskedValue: tokenMasked,
      status: 'AVISO',
      message: 'META_PAGE_ACCESS_TOKEN ausente ou em placeholder.',
    });
  } else {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`https://graph.facebook.com/v19.0/me?access_token=${pageToken}`, {
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok) {
        results.push({
          category: 'Meta Lead Ads & Instagram',
          variable: 'META_PAGE_ACCESS_TOKEN',
          maskedValue: tokenMasked,
          status: 'OK',
          message: 'META_PAGE_ACCESS_TOKEN ativo e verificado via Meta Graph API.',
        });
      } else {
        const data = await res.json().catch(() => ({}));
        results.push({
          category: 'Meta Lead Ads & Instagram',
          variable: 'META_PAGE_ACCESS_TOKEN',
          maskedValue: tokenMasked,
          status: 'FALHA',
          message: `Meta Graph API retornou ${res.status}: ${data?.error?.message || 'Token expirado/inválido'}`,
        });
      }
    } catch (err: any) {
      results.push({
        category: 'Meta Lead Ads & Instagram',
        variable: 'META_PAGE_ACCESS_TOKEN',
        maskedValue: tokenMasked,
        status: 'FALHA',
        message: `Erro ao conectar com Meta Graph API: ${err.message || 'Timeout'}`,
      });
    }
  }

  if (!appSecret || appSecret.includes('placeholder')) {
    results.push({
      category: 'Meta Lead Ads & Instagram',
      variable: 'META_APP_SECRET',
      maskedValue: secretMasked,
      status: 'AVISO',
      message: 'META_APP_SECRET ausente ou em placeholder.',
    });
  } else {
    results.push({
      category: 'Meta Lead Ads & Instagram',
      variable: 'META_APP_SECRET',
      maskedValue: secretMasked,
      status: 'OK',
      message: 'META_APP_SECRET configurado.',
    });
  }

  if (!verifyToken || verifyToken.includes('placeholder')) {
    results.push({
      category: 'Meta Lead Ads & Instagram',
      variable: 'META_VERIFY_TOKEN',
      maskedValue: verifyMasked,
      status: 'AVISO',
      message: 'META_VERIFY_TOKEN ausente ou em placeholder.',
    });
  } else {
    results.push({
      category: 'Meta Lead Ads & Instagram',
      variable: 'META_VERIFY_TOKEN',
      maskedValue: verifyMasked,
      status: 'OK',
      message: 'META_VERIFY_TOKEN configurado.',
    });
  }

  return results;
}

async function checkMercadoPago(): Promise<CheckResult> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  const tokenMasked = maskSecret(token);

  if (!token || token.includes('placeholder')) {
    return {
      category: 'Mercado Pago Integration',
      variable: 'MERCADOPAGO_ACCESS_TOKEN',
      maskedValue: tokenMasked,
      status: 'AVISO',
      message: 'MERCADOPAGO_ACCESS_TOKEN não configurado ou em placeholder.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://api.mercadopago.com/v1/payment_methods', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      return {
        category: 'Mercado Pago Integration',
        variable: 'MERCADOPAGO_ACCESS_TOKEN',
        maskedValue: tokenMasked,
        status: 'OK',
        message: 'MERCADOPAGO_ACCESS_TOKEN ativo e autenticado na API.',
      };
    } else {
      return {
        category: 'Mercado Pago Integration',
        variable: 'MERCADOPAGO_ACCESS_TOKEN',
        maskedValue: tokenMasked,
        status: 'FALHA',
        message: `Mercado Pago API retornou status HTTP ${res.status}. Token pode estar inválido.`,
      };
    }
  } catch (err: any) {
    return {
      category: 'Mercado Pago Integration',
      variable: 'MERCADOPAGO_ACCESS_TOKEN',
      maskedValue: tokenMasked,
      status: 'FALHA',
      message: `Erro ao conectar com Mercado Pago API: ${err.message || 'Timeout'}`,
    };
  }
}

async function checkCronAndSecurity(): Promise<CheckResult[]> {
  const cronSecret = process.env.CRON_SECRET;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  const results: CheckResult[] = [];

  const cronMasked = maskSecret(cronSecret);
  const appUrlMasked = appUrl || '(ausente)';

  if (!cronSecret || cronSecret.includes('placeholder')) {
    results.push({
      category: 'Cron & System Security',
      variable: 'CRON_SECRET',
      maskedValue: cronMasked,
      status: 'AVISO',
      message: 'CRON_SECRET em valor placeholder ou padrão.',
    });
  } else if (cronSecret.length < 16) {
    results.push({
      category: 'Cron & System Security',
      variable: 'CRON_SECRET',
      maskedValue: cronMasked,
      status: 'AVISO',
      message: 'CRON_SECRET recomendado ter no mínimo 16 caracteres de entropia.',
    });
  } else {
    results.push({
      category: 'Cron & System Security',
      variable: 'CRON_SECRET',
      maskedValue: cronMasked,
      status: 'OK',
      message: 'CRON_SECRET forte e configurado.',
    });
  }

  if (!appUrl || appUrl.includes('placeholder')) {
    results.push({
      category: 'Cron & System Security',
      variable: 'NEXT_PUBLIC_APP_URL',
      maskedValue: appUrlMasked,
      status: 'AVISO',
      message: 'NEXT_PUBLIC_APP_URL ausente ou usando valor padrão local.',
    });
  } else {
    try {
      new URL(appUrl);
      results.push({
        category: 'Cron & System Security',
        variable: 'NEXT_PUBLIC_APP_URL',
        maskedValue: appUrlMasked,
        status: 'OK',
        message: 'NEXT_PUBLIC_APP_URL possui formato de URL válido.',
      });
    } catch {
      results.push({
        category: 'Cron & System Security',
        variable: 'NEXT_PUBLIC_APP_URL',
        maskedValue: appUrlMasked,
        status: 'FALHA',
        message: 'NEXT_PUBLIC_APP_URL possui formato inválido.',
      });
    }
  }

  return results;
}

// -------------------------------------------------------------
// Master Pre-Flight Runner
// -------------------------------------------------------------

export async function runPreflightChecks(): Promise<{
  results: CheckResult[];
  counts: { ok: number; aviso: number; falha: number };
}> {
  const allResults: CheckResult[] = [];

  const supabaseRes = await checkSupabase();
  allResults.push(...supabaseRes);

  const geminiRes = await checkGemini();
  allResults.push(geminiRes);

  const evolutionRes = await checkEvolutionApi();
  allResults.push(...evolutionRes);

  const calendarRes = await checkGoogleCalendar();
  allResults.push(...calendarRes);

  const metaRes = await checkMetaIntegration();
  allResults.push(...metaRes);

  const mpRes = await checkMercadoPago();
  allResults.push(mpRes);

  const securityRes = await checkCronAndSecurity();
  allResults.push(...securityRes);

  const counts = {
    ok: allResults.filter(r => r.status === 'OK').length,
    aviso: allResults.filter(r => r.status === 'AVISO').length,
    falha: allResults.filter(r => r.status === 'FALHA').length,
  };

  return { results: allResults, counts };
}

/**
 * Format and render visual CLI report with ANSI colors.
 */
function renderReport(results: CheckResult[], counts: { ok: number; aviso: number; falha: number }) {
  console.log(`\n${COLORS.bright}${COLORS.cyan}========================================================================${COLORS.reset}`);
  console.log(`${COLORS.bright}${COLORS.cyan}           🚀 ZELO.AI PRE-FLIGHT AUDIT & CONNECTIVITY REPORT           ${COLORS.reset}`);
  console.log(`${COLORS.bright}${COLORS.cyan}========================================================================${COLORS.reset}\n`);

  let currentCategory = '';

  for (const item of results) {
    if (item.category !== currentCategory) {
      currentCategory = item.category;
      console.log(`\n${COLORS.bright}${COLORS.cyan}--- ${currentCategory} ---${COLORS.reset}`);
    }

    const badge = STATUS_BADGES[item.status];
    const keyPadded = item.variable.padEnd(30, ' ');
    const maskedPadded = `[${item.maskedValue}]`.padEnd(20, ' ');

    console.log(`  ${badge} ${COLORS.bright}${keyPadded}${COLORS.reset} ${COLORS.dim}${maskedPadded}${COLORS.reset}`);
    console.log(`       └─ ${item.message}`);
  }

  console.log(`\n${COLORS.bright}${COLORS.cyan}------------------------------------------------------------------------${COLORS.reset}`);
  console.log(`${COLORS.bright}RESUMO DO PRÉ-FLIGHT:${COLORS.reset}`);
  console.log(`  ${COLORS.green}✔ Sucessos [OK]: ${counts.ok}${COLORS.reset}`);
  console.log(`  ${COLORS.yellow}⚠ Alertas [AVISO]: ${counts.aviso}${COLORS.reset}`);
  console.log(`  ${COLORS.red}✖ Erros Críticos [FALHA]: ${counts.falha}${COLORS.reset}`);
  console.log(`${COLORS.bright}${COLORS.cyan}========================================================================${COLORS.reset}\n`);
}

// -------------------------------------------------------------
// CLI Execution Entry Point
// -------------------------------------------------------------

if (require.main === module || (typeof process !== 'undefined' && process.argv[1]?.includes('preflight-check'))) {
  const isStaticBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';

  if (isStaticBuildPhase) {
    console.log(`${COLORS.yellow}[PRE-FLIGHT] Static build phase detected. Providing safe fallbacks.${COLORS.reset}`);
    process.exit(0);
  }

  runPreflightChecks()
    .then(({ results, counts }) => {
      renderReport(results, counts);

      if (counts.falha > 0) {
        console.error(`${COLORS.red}${COLORS.bright}[CRÍTICO] Pré-flight reprovado com ${counts.falha} falha(s) crítica(s). Deploy bloqueado.${COLORS.reset}\n`);
        process.exit(1);
      } else if (counts.aviso > 0) {
        console.log(`${COLORS.yellow}[ALERTA] Pré-flight concluído com ${counts.aviso} aviso(s). Verifique se as chaves em placeholder são intencionais.${COLORS.reset}\n`);
        process.exit(0);
      } else {
        console.log(`${COLORS.green}${COLORS.bright}[SUCESSO] Todos os pré-requisitos e conectividades validados com sucesso! Pronto para deploy.${COLORS.reset}\n`);
        process.exit(0);
      }
    })
    .catch((err) => {
      console.error(`${COLORS.red}[ERRO FATAL] Execução do preflight falhou: ${err.message}${COLORS.reset}`);
      process.exit(1);
    });
}
