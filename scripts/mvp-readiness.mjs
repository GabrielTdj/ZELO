import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = path.resolve(SCRIPT_DIR, '..');
const REPORT_DIR = path.join(REPOSITORY_ROOT, 'artifacts', 'mvp');
const REPORT_PATH = path.join(REPORT_DIR, 'mvp-readiness.json');
const STATE_CANDIDATES = [
  path.join(REPOSITORY_ROOT, 'MVP_EXECUTION_STATE.md'),
  path.join(REPOSITORY_ROOT, 'docs', 'handoffs', 'MVP_EXECUTION_STATE.md'),
];

const args = process.argv.slice(2);
const jsonOnly = args.includes('--json');
const strict = args.includes('--strict');
const runLocal = args.includes('--run-local');

function readText(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return '';
  }
}

function runGit(gitArgs) {
  try {
    return execFileSync('git', gitArgs, {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return '';
  }
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function latestJson(directory, predicate = () => true) {
  if (!fs.existsSync(directory)) return null;
  const candidates = fs.readdirSync(directory)
    .filter((name) => name.endsWith('.json'))
    .map((name) => {
      const filePath = path.join(directory, name);
      const data = readJson(filePath);
      if (!data || !predicate(data)) return null;
      return {
        filePath,
        data,
        sortKey: Date.parse(data.finishedAt || data.generatedAt || '') || fs.statSync(filePath).mtimeMs,
      };
    })
    .filter(Boolean)
    .sort((left, right) => right.sortKey - left.sortKey);
  return candidates[0] || null;
}

function latestHarnessReport(profile) {
  return latestJson(
    path.join(REPOSITORY_ROOT, 'artifacts', 'harness', 'runs'),
    (data) => data.profile === profile,
  );
}

function latestBuildReport() {
  const directory = path.join(REPOSITORY_ROOT, 'artifacts', 'build');
  if (!fs.existsSync(directory)) return null;
  const candidates = fs.readdirSync(directory)
    .map((name) => path.join(directory, name, 'summary.json'))
    .filter((filePath) => fs.existsSync(filePath))
    .map((filePath) => {
      const data = readJson(filePath);
      if (!data) return null;
      return {
        filePath,
        data,
        sortKey: Date.parse(data.finishedAt || '') || fs.statSync(filePath).mtimeMs,
      };
    })
    .filter(Boolean)
    .sort((left, right) => right.sortKey - left.sortKey);
  return candidates[0] || null;
}

function stateField(state, name) {
  for (const line of state.split(/\r?\n/)) {
    const match = line.match(/^\s*[-*]\s*`?([^`:\r\n]+)`?\s*:\s*`?([^`\r\n]+?)`?\s*$/);
    if (match && match[1].trim() === name) return match[2].trim();
  }
  return '';
}

function hasAny(text, patterns) {
  return patterns.some((pattern) => pattern.test(text));
}

function statusCode(name, value) {
  return `${name.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase().replace(/^_/, '')}_${value}`;
}

function inferredGate(state, fieldName, patterns) {
  return stateField(state, fieldName) || (hasAny(state, patterns) ? 'WAITING_EXTERNAL' : 'UNKNOWN');
}

function runLocalProfiles() {
  const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const commands = [
    ['harness:ci-core', ['run', 'harness:ci-core']],
    ['build:isolated', ['run', 'build:isolated']],
    ['harness:e2e', ['run', 'harness:e2e']],
  ];
  const results = [];

  for (const [name, commandArgs] of commands) {
    try {
      execFileSync(npmCommand, commandArgs, {
        cwd: REPOSITORY_ROOT,
        stdio: 'inherit',
        shell: process.platform === 'win32',
      });
      results.push({ name, status: 'passed' });
    } catch (error) {
      results.push({
        name,
        status: 'failed',
        exitCode: Number.isInteger(error?.status) ? error.status : 1,
        reason: error?.code || 'command_failed',
      });
    }
  }

  return results;
}

function evidenceSummary(currentHead, localRunResults = []) {
  const core = latestHarnessReport('local-core');
  const e2e = latestHarnessReport('local-e2e');
  const standaloneDatabase = latestHarnessReport('local-db');
  const currentStandaloneDatabase = standaloneDatabase?.data?.source?.git?.head === currentHead
    ? standaloneDatabase
    : null;
  const coreHasDatabaseChecks = core?.data?.checks?.some((check) =>
    check.id === 'disposable-db' || check.id === 'supabase-cli-migrations',
  );
  const database = currentStandaloneDatabase || (coreHasDatabaseChecks ? core : standaloneDatabase);
  const build = latestBuildReport();
  const reports = [core, e2e, database, build].filter(Boolean);
  const freshness = reports.length === 0
    ? 'MISSING'
    : reports.every((report) => report.data?.source?.git?.head === currentHead)
      ? 'FRESH_CURRENT_HEAD'
      : 'UNVERIFIED_LEGACY_REPORTS';
  const checks = {
    core: core?.data?.status === 'passed' ? 'PASS' : core ? 'FAIL' : 'MISSING',
    e2e: e2e?.data?.status === 'passed' ? 'PASS' : e2e ? 'FAIL' : 'MISSING',
    database: database?.data?.status === 'passed' ? 'PASS' : database ? 'FAIL' : 'MISSING',
    build: build?.data?.status === 'passed' ? 'PASS' : build ? 'FAIL' : 'MISSING',
  };
  const reportStatus = Object.values(checks).every((value) => value === 'PASS') ? 'PASS' : 'NOT_READY';
  const localRunFailed = localRunResults.some((result) => result.status !== 'passed');
  const localStatus = localRunFailed ? 'NOT_READY' : reportStatus;
  return {
    status: localStatus,
    freshness,
    checks,
    reports: {
      core: core ? path.relative(REPOSITORY_ROOT, core.filePath) : null,
      e2e: e2e ? path.relative(REPOSITORY_ROOT, e2e.filePath) : null,
      database: database ? path.relative(REPOSITORY_ROOT, database.filePath) : null,
      build: build ? path.relative(REPOSITORY_ROOT, build.filePath) : null,
    },
    localRun: localRunResults,
  };
}

function buildReadiness(localRunResults = []) {
  const statePath = STATE_CANDIDATES.find((candidate) => fs.existsSync(candidate)) || null;
  const state = statePath ? readText(statePath) : '';
  const branch = runGit(['rev-parse', '--abbrev-ref', 'HEAD']);
  const head = runGit(['rev-parse', 'HEAD']);
  const statusLines = runGit(['status', '--porcelain=v1']).split(/\r?\n/).filter(Boolean);
  const evidence = evidenceSummary(head, localRunResults);
  const requiredProvider = stateField(state, 'requiredProvider') || 'UNKNOWN';
  const mvpRealFlow = stateField(state, 'mvpRealFlow') || (hasAny(state, [/MVP REAL FLOW.*PASS/i, /mvpRealFlow.*PASS/i]) ? 'PASS' : 'NOT_RUN');
  const externalGates = {
    supabaseRemote: inferredGate(state, 'supabaseRemote', [
      /applicationState:\s*unknown/i,
      /hist[oó]rico remoto.*(?:desconhecido|unknown|n[aã]o reconciliado)/i,
      /reconcilia(?:ç|c)[aã]o remota.*pendente/i,
    ]),
    authManaged: inferredGate(state, 'authManaged', [
      /Auth\/?Supabase gerenciado.*pendente/i,
      /Auth gerenciado.*(?:pendente|n[aã]o comprovado)/i,
    ]),
    providerSandbox: inferredGate(state, 'providerSandbox', [
      /provider Evolution.*(?:n[aã]o tem|sem).*sandbox/i,
      /provider.*sandbox.*(?:n[aã]o|fora|pendente)/i,
      /sandbox.*(?:n[aã]o.*atestado|pendente)/i,
    ]),
    staging: inferredGate(state, 'staging', [
      /staging.*(?:pendente|n[aã]o.*comprovado)/i,
      /Gates externos.*staging/i,
    ]),
  };
  const releaseStatus = stateField(state, 'releaseStatus') || (statusLines.length === 0 ? 'CANDIDATE' : 'NOT_CANDIDATE');
  const productionStatus = stateField(state, 'productionStatus') || 'NOT_AUTHORIZED';
  const externalPass = Object.values(externalGates).every((value) => value === 'PASS' || value === 'NOT_REQUIRED');
  const localPass = evidence.status === 'PASS';
  const mvpStatus = localPass && mvpRealFlow === 'PASS' && externalPass
    ? 'MVP_GO'
    : localPass
      ? 'WAITING_EXTERNAL'
      : 'LOCAL_NOT_READY';
  const blockingGates = [];

  if (evidence.status !== 'PASS') blockingGates.push('LOCAL_EVIDENCE_INCOMPLETE');
  if (releaseStatus !== 'CANDIDATE') blockingGates.push('RELEASE_TREE_NOT_CANDIDATE');
  if (mvpRealFlow !== 'PASS') blockingGates.push('MVP_REAL_FLOW_NOT_RUN');
  for (const [name, value] of Object.entries(externalGates)) {
    if (value !== 'PASS' && value !== 'NOT_REQUIRED') blockingGates.push(statusCode(name, value));
  }

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    workspace: REPOSITORY_ROOT,
    stateFile: statePath ? path.relative(REPOSITORY_ROOT, statePath) : null,
    branch,
    head,
    dirtyEntries: statusLines.length,
    statuses: {
      actionStatus: stateField(state, 'actionStatus') || (localPass ? 'DONE' : 'IN_PROGRESS'),
      localEvidence: evidence.status,
      releaseStatus,
      mvpStatus,
      productionStatus,
    },
    localEvidence: evidence,
    externalGates,
    requiredProvider,
    mvpRealFlow,
    blockingGates,
    safety: {
      networkAccessByThisCommand: 'none',
      credentialsReadByThisCommand: false,
      remoteMutationByThisCommand: false,
    },
  };
}

function writeReport(report) {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
}

function printHuman(report, localRunResults) {
  console.log('MVP READINESS');
  console.log(`ACTION_STATUS=${report.statuses.actionStatus}`);
  console.log(`LOCAL_EVIDENCE=${report.statuses.localEvidence}`);
  console.log(`EVIDENCE_FRESHNESS=${report.localEvidence.freshness}`);
  console.log(`RELEASE_STATUS=${report.statuses.releaseStatus}`);
  console.log(`MVP_STATUS=${report.statuses.mvpStatus}`);
  console.log(`PRODUCTION_STATUS=${report.statuses.productionStatus}`);
  console.log(`BRANCH=${report.branch}`);
  console.log(`HEAD=${report.head}`);
  console.log(`DIRTY_ENTRIES=${report.dirtyEntries}`);
  console.log(`BLOCKING_GATES=${report.blockingGates.length ? report.blockingGates.join(',') : 'NONE'}`);
  console.log(`REPORT=${path.relative(REPOSITORY_ROOT, REPORT_PATH)}`);
  if (localRunResults?.length) {
    console.log(`LOCAL_RUN=${localRunResults.map((result) => `${result.name}:${result.status}`).join(',')}`);
  }
}

let localRunResults = [];
if (runLocal) localRunResults = runLocalProfiles();

const report = buildReadiness(localRunResults);
writeReport(report);

if (jsonOnly) {
  console.log(JSON.stringify({ ...report, localRun: localRunResults }, null, 2));
} else {
  printHuman(report, localRunResults);
}

if (strict) {
  if (report.statuses.localEvidence !== 'PASS') process.exitCode = 1;
  else if (report.statuses.mvpStatus !== 'MVP_GO') process.exitCode = 2;
} else if (localRunResults.some((result) => result.status !== 'passed')) {
  process.exitCode = 1;
}
