/**
 * Zelo.AI - Local Evidence Harness
 *
 * Performs checks selected by an explicit local evidence profile. The harness
 * is an evidence aggregator, not a production-readiness oracle.
 *
 * Checks available:
 * 1. Zelo Static Security & Guardrails Audit (SSRF, Prompt Injection, API Auth)
 * 2. ESLint Validation (npx eslint src/)
 * 3. TypeScript Type Compilation Check (npx tsc --noEmit)
 * 4. Anti-AI-Slop Visual & Code Quality Audit (Placeholders, HSL tokens, 4-State Components)
 * 5. Supabase Postgres Strict Database Type Contracts Audit (database.types.ts)
 * 6. Zelo.AI Exclusive Business Services Contracts Audit (WhatsApp SLA, Canvas $0 Overhead, LP Gate, Meta Webhook)
 * 7. Financial Margin & Tier Gate Protection Audit (Paid LLM Route Access Controls)
 * 8. Governance rule audit
 * 9. Offline environment preflight (no .env loading or network)
 * 10. Disposable PostgreSQL migration, RLS and concurrency proof
 * 11. Supabase CLI migration-ledger and controlled-baseline proof
 * 12. Playwright Unit Suite
 * 13. Provider contract fixtures with external credentials forcibly disabled
 * 14. Playwright E2E Infrastructure Sanity Check
 * 15. Full Playwright E2E Suite (explicit profile)
 * 16. Visual and textual layout audit
 * 
 * Flags:
 *  --quick     Runs Steps 1 to 7 (bypasses Playwright E2E for fast iteration)
 *  --security  Runs Step 1 only (Security & SSRF Guardrails Audit)
 *  --slop      Runs Step 4 only (Anti-AI-Slop Visual Audit)
 *  --services  Runs Step 6 & 7 only (Business Services & Tier Financial Audit)
 *  --e2e       Runs the Playwright E2E Infrastructure Sanity check only
 *  --e2e-full  Runs the complete local Playwright E2E suite only
 *  --database  Runs the disposable PostgreSQL integration/security proof only
 *  --providers Runs provider contract fixtures with real credentials disabled
 *  --preflight Runs the offline environment preflight only
 *  --visual    Runs Visual & Textual Layout Audit via Playwright
 *  --skip-e2e-sanity  Omits the E2E sanity subset when a following CI step
 *                     will run the complete E2E profile
 *  --fix       Runs ESLint with --fix flag before validation
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { auditEvolutionaryLearn } = require('./evolutionary-learn');
const { redactOutput, createEvidenceRun, writeOutputArtifact } = require('./evidence-output.cjs');
const { runOwnedNode } = require('./owned-node-process.cjs');

const REPOSITORY_ROOT = path.resolve(__dirname, '..');
const DEFAULT_REPORT_PATH = path.join(REPOSITORY_ROOT, 'artifacts', 'harness', 'latest.json');
const IMMUTABLE_REPORTS_DIR = path.join(REPOSITORY_ROOT, 'artifacts', 'harness', 'runs');
const HARNESS_SCHEMA_VERSION = 1;

const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

const args = process.argv.slice(2);
const isQuick = args.includes('--quick');
const isSecurityOnly = args.includes('--security');
const isSlopOnly = args.includes('--slop');
const isServicesOnly = args.includes('--services');
const isUnitOnly = args.includes('--unit');
const isE2EOnly = args.includes('--e2e');
const isE2EFullOnly = args.includes('--e2e-full');
const isVisualOnly = args.includes('--visual');
const isGovernanceOnly = args.includes('--governance');
const isDatabaseOnly = args.includes('--database');
const isProvidersOnly = args.includes('--providers');
const isPreflightOnly = args.includes('--preflight');
const skipE2ESanity = args.includes('--skip-e2e-sanity');
const isAutoFix = args.includes('--fix');

let activeCheck = null;
let commandEvidenceRun = null;
const evidenceChecks = [];

function getGitSnapshot() {
  const readGit = (gitArgs) => execSync(`git ${gitArgs.join(' ')}`, {
    cwd: REPOSITORY_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();

  try {
    return {
      available: true,
      branch: readGit(['rev-parse', '--abbrev-ref', 'HEAD']),
      head: readGit(['rev-parse', 'HEAD']),
      dirtyEntries: readGit(['status', '--porcelain=v1']).split(/\r?\n/).filter(Boolean).length,
    };
  } catch {
    return { available: false, branch: null, head: null, dirtyEntries: null };
  }
}

const CHECK_METADATA = Object.freeze({
  'static-security': { profile: 'local-static', evidenceLevel: 'estático', risk: 'P0', proof: 'inventário estático de políticas declaradas', limitations: ['Não prova autorização por objeto, tenant ou SSRF em runtime.'] },
  lint: { profile: 'local-static', evidenceLevel: 'estático', risk: 'P1', proof: 'ESLint local', limitations: ['Não prova comportamento de runtime.'] },
  i18n: { profile: 'local-static', evidenceLevel: 'estático', risk: 'P2', proof: 'paridade de chaves local', limitations: ['Não prova qualidade linguística ou copy comercial.'] },
  typescript: { profile: 'local-static', evidenceLevel: 'estático', risk: 'P1', proof: 'compilação TypeScript sem emissão', limitations: ['Não prova schema ou integração viva.'] },
  'anti-slop': { profile: 'local-static', evidenceLevel: 'estático', risk: 'P2', proof: 'inventário de placeholders e suppressions', limitations: ['Não substitui revisão funcional ou visual.'] },
  'db-types': { profile: 'local-static', evidenceLevel: 'estático', risk: 'P1', proof: 'presença de tabelas nos tipos gerados', limitations: ['Não prova replay de migration ou RLS.'] },
  'business-static': { profile: 'local-static', evidenceLevel: 'estático', risk: 'P1', proof: 'inventário estático de contratos de serviço', limitations: ['Não prova entrega, provider ou efeito externo.'] },
  'llm-gates-static': { profile: 'local-static', evidenceLevel: 'estático', risk: 'P0', proof: 'inventário estático de gates de LLM', limitations: ['Não prova custo, autorização ou margem em runtime.'] },
  governance: { profile: 'local-static', evidenceLevel: 'estático', risk: 'P1', proof: 'auditoria read-only de governança', limitations: ['Não prova que uma regra é respeitada pelo runtime.'] },
  'offline-preflight': { profile: 'local-static', evidenceLevel: 'estático', risk: 'P0', proof: 'inspeção de configuração sem env files ou rede', limitations: ['Não prova conectividade, autorização ou ambiente de provider.'] },
  'disposable-db': { profile: 'local-db', evidenceLevel: 'integração-local + segurança-local', risk: 'P0', proof: 'replay legado, RLS e concorrência em PostgreSQL descartável de loopback', limitations: ['Não usa ledger nem prova compatibilidade com Supabase CLI, Supabase Auth/API, staging ou produção.'] },
  'supabase-cli-migrations': { profile: 'local-db', evidenceLevel: 'integração-local + contrato-cli', risk: 'P1', proof: 'falha legada real, baseline controlado e reexecução pelo ledger Supabase CLI em PostgreSQL descartável', limitations: ['Baseline gerado apenas em workdir temporário; histórico remoto, Supabase Auth/API, staging e produção não foram consultados.'] },
  unit: { profile: 'local-security', evidenceLevel: 'unidade', risk: 'P0', proof: 'suite de unidades Playwright', limitations: ['Não prova integração de provider ou banco real.'] },
  providers: { profile: 'local-provider-fixture', evidenceLevel: 'contrato-fixture', risk: 'P0', proof: 'fixtures com credenciais externas desabilitadas', limitations: ['Não prova sandbox, entrega ou redelivery de provider.'] },
  'e2e-sanity': { profile: 'local-e2e-sanity', evidenceLevel: 'E2E-local', risk: 'P1', proof: 'sanidade de servidor, infraestrutura e i18n', limitations: ['Não é a suite E2E completa.'] },
  'e2e-full': { profile: 'local-e2e', evidenceLevel: 'E2E-local', risk: 'P0', proof: 'suite completa Playwright local', limitations: ['Não prova staging, produção ou entrega externa.'] },
  visual: { profile: 'local-e2e', evidenceLevel: 'E2E-local', risk: 'P1', proof: 'auditoria visual/textual local', limitations: ['Não prova acessibilidade completa ou dispositivos reais.'] },
});

function logStep(stepNum, totalSteps, title) {
  console.log(`\n${COLORS.bright}${COLORS.cyan}[Step ${stepNum}/${totalSteps}] ${title}${COLORS.reset}`);
}

function logSuccess(msg) {
  console.log(`  ${COLORS.green}✔ ${msg}${COLORS.reset}`);
}

function logError(msg) {
  console.log(`  ${COLORS.red}✖ ${msg}${COLORS.reset}`);
}

function extractTestCounts(output) {
  const text = String(output || '');
  const hasPlaywrightSummary = /\b\d+\s+passed\b/i.test(text);
  const readCount = (label) => {
    const matches = [...text.matchAll(new RegExp(`(\\d+)\\s+${label}`, 'gi'))];
    return matches.length > 0 ? Number(matches[matches.length - 1][1]) : null;
  };
  const readOutcomeCount = (label) => {
    const count = readCount(label);
    if (count !== null) return count;
    return hasPlaywrightSummary && ['failed', 'skipped', 'flaky'].includes(label) ? 0 : null;
  };
  return {
    passed: readCount('passed'),
    failed: readOutcomeCount('failed'),
    skipped: readOutcomeCount('skipped'),
    flaky: readOutcomeCount('flaky'),
    retryCount: readCount('retries?'),
  };
}

function isCleanPlaywrightResult(result) {
  if (!result.success || result.counts.passed === null) return false;
  return result.counts.failed === 0
    && result.counts.skipped === 0
    && result.counts.flaky === 0;
}

function extractFullE2ECounts(output) {
  const marker = '[full-e2e] Aggregate result';
  const index = String(output).lastIndexOf(marker);
  return extractTestCounts(index < 0 ? '' : String(output).slice(index));
}

function recordCommandResult(result) {
  if (!activeCheck) return;
  commandEvidenceRun ??= createEvidenceRun('harness-commands');
  const outputArtifact = writeOutputArtifact(commandEvidenceRun.directory,
    `${activeCheck.id}-${activeCheck.commands.length + 1}.log`, result.output);
  const redacted = redactOutput(result.output);
  activeCheck.commands.push({
    command: result.command,
    status: result.status,
    durationMs: result.durationMs,
    counts: result.counts,
    output: redacted.slice(-8000),
    outputTruncated: redacted.length > 8000,
    outputArtifact,
    lifecycle: result.lifecycle ?? null,
  });
}

function runCommand(command, options = {}) {
  const started = Date.now();
  let result;
  try {
    const output = execSync(command, {
      encoding: 'utf8',
      stdio: 'pipe',
      maxBuffer: 50 * 1024 * 1024,
      timeout: options.timeout ?? 300_000,
      ...options,
    });
    result = {
      success: true,
      status: 'passed',
      command,
      output,
      durationMs: Date.now() - started,
      counts: extractTestCounts(output),
    };
  } catch (err) {
    const output = [err.stdout, err.stderr, err.message]
      .filter((value) => value !== undefined && value !== null && String(value).length > 0)
      .map((value) => String(value))
      .join('\n');
    result = {
      success: false,
      status: 'failed',
      command,
      output,
      durationMs: Date.now() - started,
      counts: extractTestCounts(output),
    };
  }
  // A persistence failure is a harness failure, not a retry of the command.
  recordCommandResult(result);
  return result;
}

async function executeCheck(id, fn) {
  const metadata = CHECK_METADATA[id];
  if (!metadata) throw new Error(`Unknown harness check metadata: ${id}`);

  const startedAt = new Date().toISOString();
  const started = Date.now();
  const check = {
    id,
    ...metadata,
    status: 'running',
    startedAt,
    finishedAt: null,
    durationMs: null,
    commands: [],
    error: null,
  };

  activeCheck = check;
  let passed = false;
  try {
    passed = await fn() === true;
  } catch (error) {
    check.error = redactOutput(error instanceof Error ? error.stack || error.message : error);
    logError(`Unhandled harness check error (${id}).`);
  } finally {
    activeCheck = null;
  }

  check.status = passed ? 'passed' : 'failed';
  check.finishedAt = new Date().toISOString();
  check.durationMs = Date.now() - started;
  evidenceChecks.push(check);
  return passed;
}

function getProfile() {
  if (isE2EFullOnly) return 'local-e2e';
  if (isDatabaseOnly) return 'local-db';
  if (isProvidersOnly) return 'local-provider-fixture';
  if (isPreflightOnly) return 'local-static';
  if (isSecurityOnly || isSlopOnly || isServicesOnly || isGovernanceOnly || isQuick) return 'local-static';
  if (isUnitOnly) return 'local-security';
  if (isE2EOnly) return 'local-e2e-sanity';
  if (isVisualOnly) return 'local-e2e';
  return 'local-core';
}

function getProfileLimitations() {
  const selectedChecks = new Set(evidenceChecks.map((check) => check.id));
  const limitations = new Set([
    'Nenhuma execução local autoriza deploy, produção, SQL remoto ou efeito externo.',
    'Credenciais e saídas sensíveis não fazem parte do relatório.',
  ]);
  if (!isE2EFullOnly) {
    limitations.add('A suíte E2E completa não foi selecionada; use npm run harness:e2e.');
  }
  if (!selectedChecks.has('disposable-db')) {
    limitations.add('A prova de banco descartável não foi selecionada neste perfil.');
  }
  if (!selectedChecks.has('supabase-cli-migrations')) {
    limitations.add('A prova do ledger Supabase CLI e do baseline controlado não foi selecionada neste perfil.');
  }
  if (!selectedChecks.has('providers')) {
    limitations.add('As fixtures de contrato de provider não foram selecionadas neste perfil.');
  }
  if (!selectedChecks.has('e2e-sanity')) {
    limitations.add('A sanidade E2E não foi selecionada neste perfil; em CI ela deve ser coberta pelo perfil E2E completo executado em seguida.');
  }
  return [...limitations];
}

function writeEvidenceReport({ status, startedAt, finishedAt }) {
  const customReportPath = process.env.ZELO_HARNESS_REPORT_PATH;
  const reportPath = path.resolve(customReportPath || DEFAULT_REPORT_PATH);
  const relativeReportPath = path.relative(REPOSITORY_ROOT, reportPath);
  if (relativeReportPath.startsWith('..') || path.isAbsolute(relativeReportPath)) {
    logError('Evidence report path must remain inside the repository.');
    return false;
  }
  const commandResults = evidenceChecks.flatMap((check) => check.commands);
  const git = getGitSnapshot();
  const aggregateCount = (key) => {
    const values = commandResults
      .map((command) => command.counts?.[key])
      .filter((value) => Number.isInteger(value));
    return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) : null;
  };
  const runId = `${Date.now()}-${process.pid}`;
  const immutableReportPath = path.join(IMMUTABLE_REPORTS_DIR, `${runId}.json`);
  const report = {
    schemaVersion: HARNESS_SCHEMA_VERSION,
    harnessVersion: '2.1-immutable-runs',
    runId,
    profile: getProfile(),
    args,
    status,
    startedAt,
    finishedAt,
    evidenceLevels: [...new Set(evidenceChecks.map(check => check.evidenceLevel))],
    summary: {
      checks: {
        total: evidenceChecks.length,
        passed: evidenceChecks.filter((check) => check.status === 'passed').length,
        failed: evidenceChecks.filter((check) => check.status === 'failed').length,
      },
      tests: {
        passed: aggregateCount('passed'),
        failed: aggregateCount('failed'),
        skipped: aggregateCount('skipped'),
        flaky: aggregateCount('flaky'),
        retryCount: aggregateCount('retryCount'),
      },
    },
    checks: evidenceChecks,
    limitations: getProfileLimitations(),
    environment: {
      node: process.version,
      platform: process.platform,
      cwd: process.cwd(),
      externalEffects: 'disabled-by-profile',
      credentialsSerialized: false,
    },
    source: {
      git,
      note: 'Evidence is tied to this checkout snapshot; dirtyEntries greater than zero means the report is not a clean release commit.',
    },
  };

  try {
    fs.mkdirSync(IMMUTABLE_REPORTS_DIR, { recursive: true });
    fs.writeFileSync(immutableReportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(`  ${COLORS.cyan}Immutable evidence report: ${path.relative(REPOSITORY_ROOT, immutableReportPath)}${COLORS.reset}`);

    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(`  ${COLORS.cyan}Evidence report: ${path.relative(REPOSITORY_ROOT, reportPath) || reportPath}${COLORS.reset}`);
    return true;
  } catch (error) {
    if (customReportPath || !fs.existsSync(immutableReportPath)) {
      logError(`Could not write evidence report: ${redactOutput(error instanceof Error ? error.message : error)}`);
      return false;
    }

    console.warn(`  ${COLORS.yellow}Latest-report alias was not updated; immutable run evidence was preserved.${COLORS.reset}`);
    return true;
  }
}

// Recursively find files
function getFilesRecursively(dir, filterExt = '.ts') {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFilesRecursively(filePath, filterExt));
    } else if (filePath.endsWith(filterExt) || filePath.endsWith(filterExt + 'x')) {
      results.push(filePath);
    }
  });
  return results;
}

// -------------------------------------------------------------
// STEP 1: Static Security & Architectural Guardrails Audit
// -------------------------------------------------------------
function auditStaticSecurity(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Auditing Static Security & Architectural Guardrails');
  
  const apiDir = path.join(__dirname, '..', 'src', 'app', 'api');
  const apiFiles = getFilesRecursively(apiDir);
  
  let checkedRoutes = 0;
  let authGuardedRoutes = 0;
  let warnings = [];

  apiFiles.forEach(file => {
    if (file.endsWith('route.ts') || file.endsWith('route.js')) {
      checkedRoutes++;
      const content = fs.readFileSync(file, 'utf8');
      
      // Check authentication guards
      const hasAuthSession = content.includes('validateApiSession');
      const hasCronSecret = content.includes('validateCronSecret') || content.includes('CRON_SECRET') || content.includes('authorization');
      const hasWebhookSecret = content.includes('validateWebhookSecret') || content.includes('validateEvolutionSecret') || content.includes('validateGoogleAdsWebhookKey') || content.includes('x-evolution-secret') || content.includes('META_APP_SECRET') || content.includes('hub.verify_token') || content.includes('MERCADOPAGO_WEBHOOK_SECRET') || content.includes('ASAAS_WEBHOOK_SECRET');
      const publicPolicyPath = path.join(path.dirname(file), 'policy.ts');
      const publicPolicyContent = fs.existsSync(publicPolicyPath) ? fs.readFileSync(publicPolicyPath, 'utf8') : '';
      const hasPublicPolicy = publicPolicyContent.includes('definePublicApiPolicy')
        && publicPolicyContent.includes('publicApiPolicy');
      if (hasAuthSession || hasCronSecret || hasWebhookSecret || hasPublicPolicy) {
        authGuardedRoutes++;
      } else {
        warnings.push(`Route missing explicit auth/public policy marker: ${path.relative(process.cwd(), file)}`);
      }

      // SSRF Check if fetch is used
      if (content.includes('fetch(') && !content.includes('isSafeUrl')) {
        warnings.push(`Fetch call without an explicit SSRF policy marker in: ${path.relative(process.cwd(), file)}`);
      }
    }
  });

  logSuccess(`Scanned ${checkedRoutes} API route handlers (${authGuardedRoutes} declare a static auth, secret or validated public-policy contract).`);
  
  if (warnings.length > 0) {
    warnings.forEach(w => logError(w));
    logError('Static security audit failed. A marker is not behavioral proof, and missing policy cannot be waived by route name.');
    return false;
  } else {
    logSuccess('No missing static auth/secret/SSRF policy markers detected. Evidence level: static only.');
  }

  return true;
}

// -------------------------------------------------------------
// STEP 2: ESLint Linting Check
// -------------------------------------------------------------
function checkLint(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Running ESLint Validation');
  
  if (isAutoFix) {
    console.log(`  ${COLORS.cyan}Applying ESLint --fix...${COLORS.reset}`);
    runCommand('node --max-old-space-size=2048 ./node_modules/eslint/bin/eslint.js src/ --fix');
  }

  const res = runCommand('npx eslint src/ --max-warnings=300');
  if (res.success) {
    logSuccess('ESLint passed cleanly with 0 errors.');
    return true;
  } else {
    logError('ESLint found errors:');
    console.log(res.output);
    return false;
  }
}

// -------------------------------------------------------------
// STEP 3: i18n Multi-Locale Copy Parity Audit
// -------------------------------------------------------------
function auditI18nParity(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Auditing i18n & Multi-Locale Copy Consistency (6 Locales)');
  const res = runCommand('node scripts/audit-i18n.js');
  if (res.success) {
    logSuccess('The local i18n parity script completed successfully. Evidence level: static.');
    return true;
  } else {
    logError('i18n parity audit failed:');
    console.log(res.output);
    return false;
  }
}

// -------------------------------------------------------------
// STEP 3: TypeScript Compiler Check
// -------------------------------------------------------------
function checkTypeScript(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Checking TypeScript Strict Compilation (tsc --noEmit)');
  // Keep the proof independent of a mutable/in-use incremental cache (common
  // with OneDrive and concurrent Next dev servers).
  const res = runCommand('npx tsc --noEmit --incremental false');
  if (res.success) {
    logSuccess('TypeScript compiler checked cleanly with 0 type errors.');
    return true;
  } else {
    logError('TypeScript compiler reported errors:');
    console.log(res.output);
    return false;
  }
}

// -------------------------------------------------------------
// STEP 4: Anti-AI-Slop & Anti-Suppression Quality Audit
// -------------------------------------------------------------
function auditAntiAISlop(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Auditing Anti-AI-Slop Quality & Structural Error Suppressions');

  const srcDir = path.join(__dirname, '..', 'src');
  const sourceFiles = getFilesRecursively(srcDir, '.ts');
  
  const forbiddenPlaceholders = ['lorem ipsum', 'via.placeholder.com', 'sample text', 'texto de exemplo'];
  const forbiddenSuppressions = ['@ts-ignore', '@ts-nocheck', '@ts-expect-error'];
  
  let checkedFiles = 0;
  let slopWarnings = [];

  sourceFiles.forEach(file => {
    checkedFiles++;
    const content = fs.readFileSync(file, 'utf8');
    const lowerContent = content.toLowerCase();

    forbiddenPlaceholders.forEach(ph => {
      if (lowerContent.includes(ph)) {
        slopWarnings.push(`Forbidden placeholder '${ph}' detected in: ${path.relative(process.cwd(), file)}`);
      }
    });

    forbiddenSuppressions.forEach(sup => {
      if (content.includes(sup)) {
        slopWarnings.push(`Forbidden error suppression '${sup}' detected in: ${path.relative(process.cwd(), file)}`);
      }
    });
  });

  logSuccess(`Scanned ${checkedFiles} source files for AI Slop markers and structural error suppressions.`);

  if (slopWarnings.length > 0) {
    slopWarnings.forEach(w => logError(w));
    return false;
  } else {
    logSuccess('Zero AI Slop markers or structural error suppressions detected.');
    return true;
  }
}

// -------------------------------------------------------------
// STEP 5: Supabase Postgres Strict Database Type Contracts Audit
// -------------------------------------------------------------
function auditDBTypeContracts(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Auditing Supabase Postgres Strict Database Type Contracts');

  const typeFilePath = path.join(__dirname, '..', 'src', 'types', 'database.types.ts');
  
  if (!fs.existsSync(typeFilePath)) {
    logError('Database type contracts file src/types/database.types.ts is missing!');
    return false;
  }

  const content = fs.readFileSync(typeFilePath, 'utf8');
  const requiredTables = ['clients', 'calendar_events', 'chat_sessions', 'instagram_posts', 'landing_pages', 'faq_base', 'user_profiles'];
  let missingTables = [];

  requiredTables.forEach(tbl => {
    if (!content.includes(tbl)) {
      missingTables.push(tbl);
    }
  });

  if (missingTables.length > 0) {
    logError(`Database type contract missing definitions for table(s): ${missingTables.join(', ')}`);
    return false;
  }

  logSuccess('Expected table names were found in database.types.ts. This does not prove agreement with migrations or a live database.');
  return true;
}

// -------------------------------------------------------------
// STEP 6: Zelo.AI Exclusive Business Services Contracts Audit
// -------------------------------------------------------------
function auditZeloBusinessServices(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Auditing Zelo.AI Exclusive Business Services Contracts');

  let serviceErrors = [];

  // Service 1: WhatsApp Webhook & Lead Attribution Contract
  const waWebhookPath = path.join(__dirname, '..', 'src', 'app', 'api', 'whatsapp', 'webhook', 'route.ts');
  if (fs.existsSync(waWebhookPath)) {
    const content = fs.readFileSync(waWebhookPath, 'utf8');
    if (!content.includes('utm_source') || !content.includes('chat_sessions')) {
      serviceErrors.push('WhatsApp Webhook route missing UTM lead attribution tracking logic.');
    }
  } else {
    serviceErrors.push('WhatsApp Webhook route file missing!');
  }

  // Service 2: Instagram $0 Overhead Canvas Renderer Contract
  const canvasRendererPath = path.join(__dirname, '..', 'src', 'lib', 'client-renderer.ts');
  const contentRenderPath = path.join(__dirname, '..', 'src', 'app', 'api', 'content', 'render', 'route.ts');
  if (!fs.existsSync(canvasRendererPath)) {
    serviceErrors.push('Client-Side Canvas Renderer (src/lib/client-renderer.ts) is missing!');
  }
  if (fs.existsSync(contentRenderPath)) {
    const renderContent = fs.readFileSync(contentRenderPath, 'utf8');
    if (!renderContent.includes('rendered_slides')) {
      serviceErrors.push('Content render route missing cached Base64 slide serving logic.');
    }
  }

  // Service 3: Landing Page Addon Gate Contract
  const lpPagePath = path.join(__dirname, '..', 'src', 'app', 'lp', '[slug]', 'page.tsx');
  if (fs.existsSync(lpPagePath)) {
    const lpContent = fs.readFileSync(lpPagePath, 'utf8');
    if (!lpContent.includes('has_lp_addon') && !lpContent.includes('premium')) {
      serviceErrors.push('Landing Page route missing explicit has_lp_addon or premium tier gate check!');
    }
  }

  // Service 4: Meta Lead Ads Native Webhook Contract
  const metaWebhookPath = path.join(__dirname, '..', 'src', 'app', 'api', 'webhooks', 'meta-lead-ads', 'route.ts');
  if (fs.existsSync(metaWebhookPath)) {
    const metaContent = fs.readFileSync(metaWebhookPath, 'utf8');
    if (!metaContent.includes('x-hub-signature-256') || !metaContent.includes('hub.verify_token')) {
      serviceErrors.push('Meta Lead Ads webhook missing HMAC signature validation or verify token check!');
    }
  }

  if (serviceErrors.length > 0) {
    serviceErrors.forEach(err => logError(err));
    return false;
  }

  logSuccess('Expected service markers were found. Automatic memory writes are deliberately not required. Evidence level: static presence only.');
  return true;
}

// -------------------------------------------------------------
// STEP 7: Financial Margin & Tier Gate Protection Audit
// -------------------------------------------------------------
function auditFinancialTierGates(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Auditing Financial Margin & Paid LLM Tier Gates');

  const apiDir = path.join(__dirname, '..', 'src', 'app', 'api');
  const apiFiles = getFilesRecursively(apiDir);
  
  let llmRoutesChecked = 0;
  let ungatedLlmRoutes = [];

  apiFiles.forEach(file => {
    if (file.endsWith('route.ts') || file.endsWith('route.js')) {
      const content = fs.readFileSync(file, 'utf8');
      
      const usesLLM = content.includes('@google/generative-ai') || content.includes('generateContent') || content.includes('Gemini');
      if (usesLLM) {
        llmRoutesChecked++;
        const hasSessionAuth = content.includes('validateApiSession');
        const hasWebhookOrCron = content.includes('validateCronSecret') || content.includes('x-evolution-secret') || content.includes('META_APP_SECRET') || content.includes('hub.verify_token');
        const hasTierGate = content.includes('active_tier') || content.includes('has_lp_addon') || content.includes('has_traffic_addon') || content.includes('tier');
        const isExemptLlmRoute = file.includes('health') || file.includes('healthz') || file.includes('onboarding');

        if (!hasSessionAuth && !hasWebhookOrCron && !hasTierGate && !isExemptLlmRoute) {
          ungatedLlmRoutes.push(path.relative(process.cwd(), file));
        }
      }
    }
  });

  logSuccess(`Scanned ${llmRoutesChecked} API routes consuming Paid LLM services.`);

  if (ungatedLlmRoutes.length > 0) {
    ungatedLlmRoutes.forEach(r => logError(`LLM route missing tier or authentication gate (Financial Leak Risk): ${r}`));
    return false;
  }

  logSuccess('No missing LLM gate markers were found by the static heuristic. Cost, authorization behavior and margin remain unverified.');
  return true;
}

// -------------------------------------------------------------
// STEP 8: Playwright Unit Test Suite Check
// -------------------------------------------------------------
function checkUnitTests(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Playwright Unit Test Suite');
  const res = runCommand('node scripts/run-isolated-tests.cjs tests/unit --zelo-no-web-server');
  if (isCleanPlaywrightResult(res)) {
    logSuccess('Playwright unit test suite passed cleanly.');
    return true;
  } else {
    logError('Playwright unit test suite failed:');
    console.log(res.output);
    return false;
  }
}

// -------------------------------------------------------------
// Disposable native PostgreSQL migration/RLS/concurrency proof
// -------------------------------------------------------------
function checkDisposableDatabase(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Disposable PostgreSQL Migration, RLS & Concurrency Proof');
  const res = runCommand('node scripts/run-isolated-node.cjs tests/database/disposable-postgres.mjs');
  if (res.success) {
    logSuccess('Preserved legacy empty-schema replay, RLS matrix and real lock contention passed on loopback-only disposable PostgreSQL; Supabase CLI compatibility remains a separate blocked gate.');
    return true;
  }

  logError('Disposable PostgreSQL proof failed:');
  console.log(res.output);
  return false;
}

function checkSupabaseCliMigrations(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Supabase CLI Migration Ledger & Controlled Baseline Proof');
  const res = runCommand('node scripts/run-isolated-node.cjs tests/database/supabase-cli-migrations.mjs');
  if (res.success) {
    logSuccess('Supabase CLI reproduced the legacy version collision, applied the controlled baseline once, skipped it on reexecution and matched the legacy catalog.');
    return true;
  }

  logError('Supabase CLI migration proof failed:');
  console.log(res.output);
  return false;
}

// -------------------------------------------------------------
// Offline configuration preflight. It must not load env files or call providers.
// -------------------------------------------------------------
function checkOfflinePreflight(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Offline Environment Preflight');
  const res = runCommand('node scripts/run-isolated-node.cjs node_modules/tsx/dist/cli.mjs scripts/preflight-check.ts');
  if (res.success) {
    logSuccess('Offline preflight completed without loading env files or opening provider connections. Evidence level: static local.');
    return true;
  }

  logError('Offline preflight failed:');
  console.log(res.output);
  return false;
}

// -------------------------------------------------------------
// Provider contract fixtures. This deliberately proves no sandbox behavior.
// -------------------------------------------------------------
function checkProviderFixtureContracts(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Provider Contract Fixtures (External Credentials Disabled)');

  const command = [
    'node scripts/run-isolated-tests.cjs',
    'tests/unit/mercadopago-webhook.test.ts',
    'tests/unit/payment-provider.test.ts',
    'tests/unit/google-calendar.test.ts',
    'tests/unit/webhooks-resilience.test.ts',
    'tests/unit/agent-policy-memory.test.ts',
    'tests/unit/admin-notifier.test.ts',
    'tests/unit/preflight-offline.test.ts',
    'tests/unit/provider-sandbox.test.ts',
    '--zelo-no-web-server',
    '--reporter=list',
  ].join(' ');
  const res = runCommand(command);

  if (isCleanPlaywrightResult(res)) {
    logSuccess('Provider fixtures passed with provider, model and service credentials forcibly disabled. Evidence level: contract-fixture only.');
    return true;
  }

  logError('Provider contract fixtures failed:');
  console.log(res.output);
  return false;
}

// -------------------------------------------------------------
// STEP 9: Playwright E2E Infrastructure Sanity Check
// -------------------------------------------------------------
function checkPlaywrightSanity(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Playwright E2E Infrastructure & i18n Sanity Test');
  const res = runCommand('node scripts/run-isolated-tests.cjs tests/e2e/specs/infra-sanity.spec.ts tests/e2e/specs/i18n-language-switcher.spec.ts --reporter=list');
  if (isCleanPlaywrightResult(res)) {
    logSuccess('Playwright infra & i18n sanity suite passed cleanly.');
    return true;
  } else {
    logError('Playwright infra & i18n sanity test failed:');
    console.log(res.output);
    return false;
  }
}

// -------------------------------------------------------------
// Full local E2E profile. Deliberately separate from the default core profile
// so a green core run cannot be mistaken for full product-flow coverage.
// -------------------------------------------------------------
async function checkFullE2E(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Full Local Playwright E2E Suite');
  const started = Date.now();
  const owned = await runOwnedNode(path.join(__dirname, 'run-e2e-full.cjs'), [], {
    cwd: REPOSITORY_ROOT, timeoutMs: 3_600_000,
  });
  const res = {
    success: owned.success, status: owned.success ? 'passed' : 'failed',
    command: 'node scripts/run-e2e-full.cjs', output: owned.output,
    durationMs: Date.now() - started, counts: extractFullE2ECounts(owned.output),
    lifecycle: { code: owned.code, signal: owned.signal, reason: owned.reason, termination: owned.termination },
  };
  recordCommandResult(res);
  if (isCleanPlaywrightResult(res)) {
    const counts = res.counts;
    const summary = counts.passed === null ? 'test counts unavailable in reporter output' : `${counts.passed} passed`;
    logSuccess(`Full local E2E suite completed (${summary}). Evidence level: E2E-local.`);
    return true;
  }

  logError('Full local E2E suite failed:');
  console.log(res.output);
  return false;
}

// -------------------------------------------------------------
// STEP 11: Playwright Visual & Textual Layout Audit
// -------------------------------------------------------------
function checkVisualAudit(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Playwright Visual & Textual Layout Audit');
  const res = runCommand('node scripts/run-isolated-node.cjs tests/visual-audit.js', { timeout: 600_000 });
  if (res.success) {
    logSuccess('Playwright visual & textual audit passed cleanly.');
    return true;
  } else {
    logError('Playwright visual & textual audit failed:');
    console.log(res.output);
    return false;
  }
}

// -------------------------------------------------------------
// Main Harness Runner
// -------------------------------------------------------------
async function runHarness() {
  const startedAt = new Date().toISOString();
  console.log(`\n=================================================`);
  console.log(`${COLORS.bright}${COLORS.green}  Zelo.AI - Local Evidence Harness  ${COLORS.reset}`);
  console.log(`=================================================`);

  const results = [];
  const selectedChecks = [];
  const addCheck = (id, fn) => selectedChecks.push({ id, fn });
  
  if (isGovernanceOnly) {
    addCheck('governance', () => auditEvolutionaryLearn(1, 1));
  } else if (isDatabaseOnly) {
    addCheck('disposable-db', () => checkDisposableDatabase(1, 2));
    addCheck('supabase-cli-migrations', () => checkSupabaseCliMigrations(2, 2));
  } else if (isProvidersOnly) {
    addCheck('providers', () => checkProviderFixtureContracts(1, 1));
  } else if (isPreflightOnly) {
    addCheck('offline-preflight', () => checkOfflinePreflight(1, 1));
  } else if (isE2EFullOnly) {
    addCheck('e2e-full', () => checkFullE2E(1, 1));
  } else if (isSecurityOnly) {
    addCheck('static-security', () => auditStaticSecurity(1, 1));
  } else if (isSlopOnly) {
    addCheck('anti-slop', () => auditAntiAISlop(1, 1));
  } else if (isServicesOnly) {
    addCheck('business-static', () => auditZeloBusinessServices(1, 2));
    addCheck('llm-gates-static', () => auditFinancialTierGates(2, 2));
  } else if (isUnitOnly) {
    addCheck('unit', () => checkUnitTests(1, 1));
  } else if (isE2EOnly) {
    addCheck('e2e-sanity', () => checkPlaywrightSanity(1, 1));
  } else if (isVisualOnly) {
    addCheck('visual', () => checkVisualAudit(1, 1));
  } else if (isQuick) {
    addCheck('static-security', () => auditStaticSecurity(1, 9));
    addCheck('lint', () => checkLint(2, 9));
    addCheck('i18n', () => auditI18nParity(3, 9));
    addCheck('typescript', () => checkTypeScript(4, 9));
    addCheck('anti-slop', () => auditAntiAISlop(5, 9));
    addCheck('db-types', () => auditDBTypeContracts(6, 9));
    addCheck('business-static', () => auditZeloBusinessServices(7, 9));
    addCheck('llm-gates-static', () => auditFinancialTierGates(8, 9));
    addCheck('governance', () => auditEvolutionaryLearn(9, 9));
  } else {
    const totalSteps = skipE2ESanity ? 15 : 16;
    let step = 1;
    addCheck('static-security', () => auditStaticSecurity(step++, totalSteps));
    addCheck('lint', () => checkLint(step++, totalSteps));
    addCheck('i18n', () => auditI18nParity(step++, totalSteps));
    addCheck('typescript', () => checkTypeScript(step++, totalSteps));
    addCheck('anti-slop', () => auditAntiAISlop(step++, totalSteps));
    addCheck('db-types', () => auditDBTypeContracts(step++, totalSteps));
    addCheck('business-static', () => auditZeloBusinessServices(step++, totalSteps));
    addCheck('llm-gates-static', () => auditFinancialTierGates(step++, totalSteps));
    addCheck('governance', () => auditEvolutionaryLearn(step++, totalSteps));
    addCheck('offline-preflight', () => checkOfflinePreflight(step++, totalSteps));
    addCheck('disposable-db', () => checkDisposableDatabase(step++, totalSteps));
    addCheck('supabase-cli-migrations', () => checkSupabaseCliMigrations(step++, totalSteps));
    addCheck('unit', () => checkUnitTests(step++, totalSteps));
    addCheck('providers', () => checkProviderFixtureContracts(step++, totalSteps));
    if (!skipE2ESanity) {
      addCheck('e2e-sanity', () => checkPlaywrightSanity(step++, totalSteps));
    }
    addCheck('visual', () => checkVisualAudit(step++, totalSteps));
  }

  for (const check of selectedChecks) results.push(await executeCheck(check.id, check.fn));
  const allPassed = results.every(res => res === true);
  const finishedAt = new Date().toISOString();
  const reportWritten = writeEvidenceReport({
    status: allPassed ? 'passed' : 'failed',
    startedAt,
    finishedAt,
  });
  const finalPassed = allPassed && reportWritten;

  console.log(`\n-------------------------------------------------`);
  if (finalPassed) {
    console.log(`${COLORS.bright}${COLORS.green}✔ Selected local checks completed.${COLORS.reset}`);
    console.log(`${COLORS.yellow}Evidence is limited to the checks shown above. This is not staging, production, provider delivery, legal compliance or commercial validation.${COLORS.reset}\n`);
    process.exit(0);
  } else {
    console.log(`${COLORS.bright}${COLORS.red}✖ HARNESS AUDIT FAILED. Please review error output above.${COLORS.reset}\n`);
    process.exit(1);
  }
}

if (require.main === module) {
  runHarness();
}

module.exports = {
  extractTestCounts,
  extractFullE2ECounts,
  isCleanPlaywrightResult,
};
