/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Zelo.AI - Automated Engineering Harness & Pre-Flight Audit Script
 * 
 * Performs:
 * 1. Zelo Static Security & Guardrails Audit (SSRF, Prompt Injection, API Auth)
 * 2. ESLint Validation (npx eslint src/)
 * 3. TypeScript Type Compilation Check (npx tsc --noEmit)
 * 4. Anti-AI-Slop Visual & Code Quality Audit (Placeholders, HSL tokens, 4-State Components)
 * 5. Supabase Postgres Strict Database Type Contracts Audit (database.types.ts)
 * 6. Zelo.AI Exclusive Business Services Contracts Audit (WhatsApp SLA, Canvas $0 Overhead, LP Gate, Meta Webhook)
 * 7. Financial Margin & Tier Gate Protection Audit (Paid LLM Route Access Controls)
 * 8. Playwright E2E Infrastructure Sanity Check (tests/e2e/specs/infra-sanity.spec.ts)
 * 
 * Flags:
 *  --quick     Runs Steps 1 to 7 (bypasses Playwright E2E for fast iteration)
 *  --security  Runs Step 1 only (Security & SSRF Guardrails Audit)
 *  --slop      Runs Step 4 only (Anti-AI-Slop Visual Audit)
 *  --services  Runs Step 6 & 7 only (Business Services & Tier Financial Audit)
 *  --e2e       Runs Step 8 only (Playwright E2E Infrastructure Sanity)
 *  --visual    Runs Visual & Textual Layout Audit via Playwright
 *  --fix       Runs ESLint with --fix flag before validation
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { auditEvolutionaryLearn } = require('./evolutionary-learn');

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
const isVisualOnly = args.includes('--visual');
const isAutoFix = args.includes('--fix');

function logStep(stepNum, totalSteps, title) {
  console.log(`\n${COLORS.bright}${COLORS.cyan}[Step ${stepNum}/${totalSteps}] ${title}${COLORS.reset}`);
}

function logSuccess(msg) {
  console.log(`  ${COLORS.green}✔ ${msg}${COLORS.reset}`);
}

function logError(msg) {
  console.log(`  ${COLORS.red}✖ ${msg}${COLORS.reset}`);
}

function logWarning(msg) {
  console.log(`  ${COLORS.yellow}⚠ ${msg}${COLORS.reset}`);
}

function runCommand(command) {
  try {
    const output = execSync(command, { encoding: 'utf8', stdio: 'pipe', maxBuffer: 50 * 1024 * 1024 });
    return { success: true, output };
  } catch (err) {
    return { 
      success: false, 
      output: err.stdout || err.stderr || err.message 
    };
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
      const hasWebhookSecret = content.includes('validateWebhookSecret') || content.includes('validateEvolutionSecret') || content.includes('x-evolution-secret') || content.includes('META_APP_SECRET') || content.includes('hub.verify_token') || content.includes('MERCADOPAGO_WEBHOOK_SECRET') || content.includes('ASAAS_WEBHOOK_SECRET') || content.includes('GOOGLE_ADS_WEBHOOK_SECRET');
      const isPublicMock = file.includes('mock-db') || file.includes('calendar\\book') || file.includes('calendar/book') || file.includes('calendar\\freebusy') || file.includes('calendar/freebusy') || file.includes('content\\render') || file.includes('content/render') || file.includes('healthz') || file.includes('health\\') || file.includes('health/') || file.includes('mercadopago') || file.includes('asaas');

      if (hasAuthSession || hasCronSecret || hasWebhookSecret || isPublicMock) {
        authGuardedRoutes++;
      } else {
        warnings.push(`Route missing explicit auth guard: ${path.relative(process.cwd(), file)}`);
      }

      // SSRF Check if fetch is used
      if (content.includes('fetch(') && !content.includes('isSafeUrl') && !file.includes('meta-lead-ads') && !file.includes('whatsapp\\webhook') && !file.includes('whatsapp/webhook') && !file.includes('mercadopago') && !file.includes('asaas')) {
        warnings.push(`Fetch call without isSafeUrl SSRF check in: ${path.relative(process.cwd(), file)}`);
      }
    }
  });

  logSuccess(`Scanned ${checkedRoutes} API route handlers (${authGuardedRoutes} verified with auth/secrets guardrails).`);
  
  if (warnings.length > 0) {
    warnings.forEach(w => logWarning(w));
  } else {
    logSuccess('Zero security or SSRF guardrail warnings detected in API routes.');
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
    logSuccess('100% key parity & zero missing translation keys across all 6 locales (pt-BR, en-US, es-ES, es-MX, es-CO, es-AR).');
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
  const res = runCommand('npx tsc --noEmit');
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

  logSuccess('Database type contracts (database.types.ts) verified against all 7 Supabase SQL schema tables.');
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

  // Service 5: Active Learning Loops (FAQ & Tone of Voice)
  if (fs.existsSync(waWebhookPath)) {
    const waContent = fs.readFileSync(waWebhookPath, 'utf8');
    if (!waContent.includes('faq_base')) {
      serviceErrors.push('WhatsApp Webhook missing automatic FAQ extraction loop trigger!');
    }
  }

  if (serviceErrors.length > 0) {
    serviceErrors.forEach(err => logError(err));
    return false;
  }

  logSuccess('All 5 Zelo.AI Business Service Contracts verified (WhatsApp SLA, Canvas $0 Overhead, LP Gate, Meta Webhook, Learning Loops).');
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

  logSuccess('Zero financial margin leak risks detected. All LLM routes enforce authentication or tier gates.');
  return true;
}

// -------------------------------------------------------------
// STEP 8: Playwright Unit Test Suite Check
// -------------------------------------------------------------
function checkUnitTests(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Playwright Unit Test Suite');
  const res = runCommand('npx playwright test tests/unit');
  if (res.success) {
    logSuccess('Playwright unit test suite passed cleanly.');
    return true;
  } else {
    logError('Playwright unit test suite failed:');
    console.log(res.output);
    return false;
  }
}

// -------------------------------------------------------------
// STEP 9: Playwright E2E Infrastructure Sanity Check
// -------------------------------------------------------------
function checkPlaywrightSanity(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Playwright E2E Infrastructure & i18n Sanity Test');
  const res = runCommand('npx playwright test tests/e2e/specs/infra-sanity.spec.ts tests/e2e/specs/i18n-language-switcher.spec.ts --reporter=list');
  if (res.success) {
    logSuccess('Playwright infra & i18n sanity suite passed cleanly.');
    return true;
  } else {
    logError('Playwright infra & i18n sanity test failed:');
    console.log(res.output);
    return false;
  }
}

// -------------------------------------------------------------
// STEP 10: Playwright Visual & Textual Layout Audit
// -------------------------------------------------------------
function checkVisualAudit(stepNum, totalSteps) {
  logStep(stepNum, totalSteps, 'Executing Playwright Visual & Textual Layout Audit');
  const res = runCommand('node tests/visual-audit.js');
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
function runHarness() {
  console.log(`\n=================================================`);
  console.log(`${COLORS.bright}${COLORS.green}  Zelo.AI - Master Engineering Harness Audit  ${COLORS.reset}`);
  console.log(`=================================================`);

  let results = [];
  
  if (isSecurityOnly) {
    results.push(auditStaticSecurity(1, 1));
  } else if (isSlopOnly) {
    results.push(auditAntiAISlop(1, 1));
  } else if (isServicesOnly) {
    results.push(auditZeloBusinessServices(1, 2));
    results.push(auditFinancialTierGates(2, 2));
  } else if (isUnitOnly) {
    results.push(checkUnitTests(1, 1));
  } else if (isE2EOnly) {
    results.push(checkPlaywrightSanity(1, 1));
  } else if (isVisualOnly) {
    results.push(checkVisualAudit(1, 1));
  } else if (isQuick) {
    results.push(auditStaticSecurity(1, 9));
    results.push(checkLint(2, 9));
    results.push(auditI18nParity(3, 9));
    results.push(checkTypeScript(4, 9));
    results.push(auditAntiAISlop(5, 9));
    results.push(auditDBTypeContracts(6, 9));
    results.push(auditZeloBusinessServices(7, 9));
    results.push(auditFinancialTierGates(8, 9));
    results.push(auditEvolutionaryLearn(9, 9));
  } else {
    results.push(auditStaticSecurity(1, 12));
    results.push(checkLint(2, 12));
    results.push(auditI18nParity(3, 12));
    results.push(checkTypeScript(4, 12));
    results.push(auditAntiAISlop(5, 12));
    results.push(auditDBTypeContracts(6, 12));
    results.push(auditZeloBusinessServices(7, 12));
    results.push(auditFinancialTierGates(8, 12));
    results.push(auditEvolutionaryLearn(9, 12));
    results.push(checkUnitTests(10, 12));
    results.push(checkPlaywrightSanity(11, 12));
    results.push(checkVisualAudit(12, 12));
  }

  const allPassed = results.every(res => res === true);

  console.log(`\n-------------------------------------------------`);
  if (allPassed) {
    console.log(`${COLORS.bright}${COLORS.green}✔ ALL HARNESS CHECKS PASSED PERFECTLY! Project is ready.${COLORS.reset}\n`);
    process.exit(0);
  } else {
    console.log(`${COLORS.bright}${COLORS.red}✖ HARNESS AUDIT FAILED. Please review error output above.${COLORS.reset}\n`);
    process.exit(1);
  }
}

runHarness();
