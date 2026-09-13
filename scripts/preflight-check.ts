/**
 * Zelo.AI offline environment preflight.
 *
 * This command never loads .env/.env.local and never opens a network connection.
 * Provider sandbox checks live in provider-sandbox-check.ts and require an
 * explicit provider, dedicated sandbox variables and a read-only execution flag.
 */

const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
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

type Environment = Record<string, string | undefined>;

type VariableContract = {
  category: string;
  variable: string;
  kind?: 'url' | 'email' | 'pem' | 'json-map' | 'secret';
};

const CONTRACTS: VariableContract[] = [
  { category: 'Supabase', variable: 'NEXT_PUBLIC_SUPABASE_URL', kind: 'url' },
  { category: 'Supabase', variable: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', kind: 'secret' },
  { category: 'Supabase', variable: 'SUPABASE_SERVICE_ROLE_KEY', kind: 'secret' },
  { category: 'AI', variable: 'GEMINI_API_KEY', kind: 'secret' },
  { category: 'AI', variable: 'OPENROUTER_API_KEY', kind: 'secret' },
  { category: 'Evolution', variable: 'EVOLUTION_API_URL', kind: 'url' },
  { category: 'Evolution', variable: 'EVOLUTION_API_KEY', kind: 'secret' },
  { category: 'Evolution', variable: 'EVOLUTION_WEBHOOK_SECRETS_JSON', kind: 'json-map' },
  { category: 'Google Calendar', variable: 'GOOGLE_SERVICE_ACCOUNT_EMAIL', kind: 'email' },
  { category: 'Google Calendar', variable: 'GOOGLE_PRIVATE_KEY', kind: 'pem' },
  { category: 'Meta', variable: 'META_APP_SECRET', kind: 'secret' },
  { category: 'Meta', variable: 'META_VERIFY_TOKEN', kind: 'secret' },
  { category: 'Meta', variable: 'META_ACCESS_TOKEN', kind: 'secret' },
  { category: 'Mercado Pago', variable: 'MERCADOPAGO_ACCESS_TOKEN', kind: 'secret' },
  { category: 'Mercado Pago', variable: 'MERCADOPAGO_WEBHOOK_SECRET', kind: 'secret' },
  { category: 'Asaas', variable: 'ASAAS_WEBHOOK_SECRET', kind: 'secret' },
  { category: 'Runtime', variable: 'CRON_SECRET', kind: 'secret' },
  { category: 'Runtime', variable: 'NEXT_PUBLIC_APP_URL', kind: 'url' },
];

function isPlaceholder(value: string): boolean {
  const normalized = value.toLowerCase();
  return normalized.includes('placeholder') || normalized.includes('replace-with');
}

/** Never reveals a secret prefix, suffix or length. */
export function maskSecret(value: string | undefined): string {
  if (!value || !value.trim()) return '(ausente)';
  if (isPlaceholder(value)) return '(placeholder)';
  return '(configurado; valor oculto)';
}

function validateFormat(contract: VariableContract, value: string): string | null {
  try {
    if (contract.kind === 'url') {
      const parsed = new URL(value);
      if (!['https:', 'http:'].includes(parsed.protocol)) return 'protocolo de URL não permitido';
    } else if (contract.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return 'formato de e-mail inválido';
    } else if (contract.kind === 'pem') {
      const normalized = value.replace(/\\n/g, '\n');
      if (!normalized.includes('-----BEGIN PRIVATE KEY-----') || !normalized.includes('-----END PRIVATE KEY-----')) {
        return 'estrutura PEM inválida';
      }
    } else if (contract.kind === 'json-map') {
      const parsed = JSON.parse(value) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.keys(parsed).length === 0) {
        return 'mapa JSON vazio ou inválido';
      }
    }
  } catch {
    return `formato ${contract.kind || 'desconhecido'} inválido`;
  }
  return null;
}

export function inspectPreflightEnvironment(env: Environment = process.env): CheckResult[] {
  return CONTRACTS.map((contract) => {
    const value = env[contract.variable];
    if (!value || !value.trim() || isPlaceholder(value)) {
      return {
        category: contract.category,
        variable: contract.variable,
        maskedValue: maskSecret(value),
        status: 'AVISO',
        message: 'Ausente ou placeholder; presença e conectividade permanecem não verificadas.',
      };
    }

    const formatError = validateFormat(contract, value);
    if (formatError) {
      return {
        category: contract.category,
        variable: contract.variable,
        maskedValue: maskSecret(value),
        status: 'FALHA',
        message: `Configuração local rejeitada: ${formatError}.`,
      };
    }

    return {
      category: contract.category,
      variable: contract.variable,
      maskedValue: maskSecret(value),
      status: 'OK',
      message: 'Presença e formato local aceitos; conectividade, autorização e ambiente não foram testados.',
    };
  });
}

export async function runPreflightChecks(env: Environment = process.env): Promise<{
  results: CheckResult[];
  counts: { ok: number; aviso: number; falha: number };
}> {
  const results = inspectPreflightEnvironment(env);
  return {
    results,
    counts: {
      ok: results.filter((result) => result.status === 'OK').length,
      aviso: results.filter((result) => result.status === 'AVISO').length,
      falha: results.filter((result) => result.status === 'FALHA').length,
    },
  };
}

function renderReport(results: CheckResult[], counts: { ok: number; aviso: number; falha: number }) {
  console.log(`\n${COLORS.bright}${COLORS.cyan}Zelo.AI — preflight offline de configuração${COLORS.reset}`);
  console.log(`${COLORS.yellow}Nenhum arquivo .env foi carregado e nenhuma chamada de rede foi feita.${COLORS.reset}\n`);
  let currentCategory = '';
  for (const item of results) {
    if (item.category !== currentCategory) {
      currentCategory = item.category;
      console.log(`${COLORS.bright}${currentCategory}${COLORS.reset}`);
    }
    console.log(`  ${STATUS_BADGES[item.status]} ${item.variable}: ${item.maskedValue}`);
    console.log(`       ${item.message}`);
  }
  console.log(`\nConfiguração local: ${counts.ok} aceita(s), ${counts.aviso} não verificada(s), ${counts.falha} inválida(s).`);
  console.log('Evidência: estático local. Este resultado não prova sandbox, integração, staging, produção ou readiness.\n');
}

if (process.argv[1]?.includes('preflight-check')) {
  runPreflightChecks()
    .then(({ results, counts }) => {
      renderReport(results, counts);
      process.exit(counts.falha > 0 ? 1 : 0);
    })
    .catch(() => {
      console.error(`${COLORS.red}Preflight offline falhou sem expor configuração.${COLORS.reset}`);
      process.exit(1);
    });
}
