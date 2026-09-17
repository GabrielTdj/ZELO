import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runOwnedNode } from './owned-node-process.cjs';
import { createEvidenceRun, writeOutputArtifact } from './evidence-output.cjs';
import { createIsolatedTestEnvironment } from './test-environment.cjs';

// Bounded, sequential validation of the first-company increment. Durable results
// survive loss of the observing terminal; no remote credentials or commands.
async function main() {
  const cwd = fileURLToPath(new URL('..', import.meta.url));
  const evidence = createEvidenceRun('harness-commands');
  const startedAt = new Date().toISOString();
  if (process.argv.slice(2).some(arg => arg !== '--browser-only')) throw new Error('Unknown evidence selection');
  const browserOnly = process.argv.includes('--browser-only');
  const profile = browserOnly ? 'company-browser-types' : 'company-local-increment';
  const specs = ['tests/e2e/specs/company-provisioning.spec.ts', 'tests/e2e/specs/onboarding.spec.ts'];
  const allCommands = [
    ['units', 'scripts/run-isolated-tests.cjs', ['tests/unit/company-provisioning.test.ts', 'tests/unit/request-session.test.ts', '--zelo-no-web-server', '--retries=0', '--reporter=list'], 120000],
    ['database', 'scripts/run-isolated-node.cjs', ['tests/database/disposable-postgres.mjs'], 180000],
    ['cli', 'scripts/run-isolated-node.cjs', ['tests/database/supabase-cli-migrations.mjs'], 180000],
    ['browser', 'scripts/run-isolated-tests.cjs', [...specs, '--retries=0', '--reporter=list', '--output=' + path.join(evidence.directory, 'browser-artifacts')], 600000],
    ['types', 'node_modules/typescript/bin/tsc', ['--noEmit', '--incremental', 'false'], 120000],
  ];
  const commands = browserOnly ? allCommands.filter(([name]) => name === 'browser' || name === 'types') : allCommands;
  console.log('[company-evidence] ' + path.relative(cwd, evidence.directory));
  writeOutputArtifact(evidence.directory, 'started.json', JSON.stringify({ startedAt, profile, status: 'running', commands, evidence: 'local-only' }, null, 2));
  const results = [];
  for (const [name, script, args, timeoutMs] of commands) {
    const result = await runOwnedNode(path.join(cwd, script), args, { cwd, env: createIsolatedTestEnvironment({ allowLoopbackPorts: name === 'browser' ? [3015] : [] }), timeoutMs });
    const outputArtifact = writeOutputArtifact(evidence.directory, name + '.log', result.output);
    const entry = { name, success: result.success, code: result.code, reason: result.reason, termination: result.termination, outputArtifact };
    results.push(entry);
    writeOutputArtifact(evidence.directory, name + '.json', JSON.stringify(entry, null, 2));
    console.log('[company-evidence] ' + name + ': ' + (result.success ? 'PASS' : 'FAIL'));
    if (!result.success) break;
  }
  const passed = results.length === commands.length && results.every(result => result.success);
  writeOutputArtifact(evidence.directory, 'summary.json', JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), profile, status: passed ? 'passed' : 'failed', results, externalEffects: false }, null, 2));
  process.exitCode = passed ? 0 : 1;
}

main().catch(() => { console.error('[company-evidence] Runner failed; no completion claimed.'); process.exitCode = 1; });
