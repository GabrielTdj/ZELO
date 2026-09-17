import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runOwnedNode } from './owned-node-process.cjs';
import { createEvidenceRun, writeOutputArtifact } from './evidence-output.cjs';
import { createIsolatedTestEnvironment } from './test-environment.cjs';

async function main() {
  const cwd = fileURLToPath(new URL('..', import.meta.url));
  const evidence = createEvidenceRun('harness-commands');
  const startedAt = new Date().toISOString();
  const commands = [
    ['units', 'scripts/run-isolated-tests.cjs', ['tests/unit/account-deletion.test.ts', 'tests/unit/request-session.test.ts', '--zelo-no-web-server', '--retries=0', '--reporter=list'], 120000],
    ['browser', 'scripts/run-isolated-tests.cjs', ['tests/e2e/specs/account-deletion.spec.ts', '--retries=0', '--max-failures=1', '--reporter=list', '--output=' + path.join(evidence.directory, 'browser-artifacts')], 600000],
    ['types', 'node_modules/typescript/bin/tsc', ['--noEmit', '--incremental', 'false'], 120000],
    ['lint', 'node_modules/eslint/bin/eslint.js', ['src/app/account/page.tsx', 'src/app/api/user/delete/route.ts', 'src/lib/account-deletion.ts', 'src/lib/account-deletion-contract.ts', 'src/lib/account-deletion-supabase.ts', 'src/lib/account-deletion-mock.ts', 'src/lib/supabase-admin.ts', 'scripts/run-account-evidence.mjs', '--max-warnings=0'], 120000],
  ];
  console.log('[account-evidence] ' + path.relative(cwd, evidence.directory));
  writeOutputArtifact(evidence.directory, 'started.json', JSON.stringify({ startedAt, profile: 'account-local', status: 'running', commands }, null, 2));
  const results = [];
  for (const [name, script, args, timeoutMs] of commands) {
    const result = await runOwnedNode(path.join(cwd, script), args, { cwd, env: createIsolatedTestEnvironment({ allowLoopbackPorts: name === 'browser' ? [3015] : [] }), timeoutMs });
    const outputArtifact = writeOutputArtifact(evidence.directory, name + '.log', result.output);
    const entry = { name, success: result.success, code: result.code, reason: result.reason, outputArtifact };
    results.push(entry);
    writeOutputArtifact(evidence.directory, name + '.json', JSON.stringify(entry, null, 2));
    if (!result.success) break;
  }
  const passed = results.length === commands.length && results.every(result => result.success);
  writeOutputArtifact(evidence.directory, 'summary.json', JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), profile: 'account-local', status: passed ? 'passed' : 'failed', results, externalEffects: false }, null, 2));
  process.exitCode = passed ? 0 : 1;
}
main().catch(() => { console.error('[account-evidence] Runner failed; no completion claimed.'); process.exitCode = 1; });
