import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runOwnedNode } from './owned-node-process.cjs';
import { createEvidenceRun, writeOutputArtifact } from './evidence-output.cjs';
import { createIsolatedTestEnvironment } from './test-environment.cjs';

async function main() {
  if (process.argv.slice(2).some(arg => arg !== '--lint-only')) throw new Error('Unsupported evidence profile');
  const lintOnly = process.argv.includes('--lint-only');
  const profile = lintOnly ? 'recovery-lint-only' : 'recovery-local';
  const cwd = fileURLToPath(new URL('..', import.meta.url));
  const evidence = createEvidenceRun('harness-commands');
  const startedAt = new Date().toISOString();
  const commands = [
    ['units', 'scripts/run-isolated-tests.cjs', ['tests/unit/password-recovery.test.ts', 'tests/unit/password-recovery-sdk.test.ts', 'tests/unit/oauth-boundary.test.ts', 'tests/unit/oauth-sdk-contract.test.ts', 'tests/unit/request-session.test.ts', '--zelo-no-web-server', '--retries=0', '--reporter=list'], 120000],
    ['browser', 'scripts/run-isolated-tests.cjs', ['tests/e2e/specs/password-recovery.spec.ts', 'tests/e2e/specs/auth.spec.ts', '--retries=0', '--max-failures=1', '--reporter=list', '--output=' + path.join(evidence.directory, 'browser-artifacts')], 600000],
    ['types', 'node_modules/typescript/bin/tsc', ['--noEmit', '--incremental', 'false'], 120000],
    ['lint', 'node_modules/eslint/bin/eslint.js', ['src/lib/password-recovery.ts', 'src/lib/password-recovery-sdk.ts', 'src/lib/password-recovery-browser.ts', 'src/lib/password-recovery-mock.ts', 'src/components/password-recovery.tsx', 'src/app/auth/layout.tsx', 'src/app/auth/forgot-password/page.tsx', 'src/app/auth/reset-password/page.tsx', 'tests/unit/password-recovery.test.ts', 'tests/unit/password-recovery-sdk.test.ts', 'tests/e2e/specs/password-recovery.spec.ts', 'scripts/run-recovery-evidence.mjs', '--no-ignore', '--max-warnings=0'], 120000],
  ];
  const selected = lintOnly ? commands.filter(([name]) => name === 'lint') : commands;
  console.log('[recovery-evidence] ' + path.relative(cwd, evidence.directory));
  writeOutputArtifact(evidence.directory, 'started.json', JSON.stringify({ startedAt, profile, status: 'running', commands: selected }, null, 2));
  const results = [];
  for (const [name, script, args, timeoutMs] of selected) {
    const result = await runOwnedNode(path.join(cwd, script), args, { cwd, env: createIsolatedTestEnvironment({ allowLoopbackPorts: name === 'browser' ? [3015] : [] }), timeoutMs });
    const outputArtifact = writeOutputArtifact(evidence.directory, name + '.log', result.output);
    const entry = { name, success: result.success, code: result.code, reason: result.reason, outputArtifact };
    results.push(entry);
    writeOutputArtifact(evidence.directory, name + '.json', JSON.stringify(entry, null, 2));
    if (!result.success) break;
  }
  const passed = results.length === selected.length && results.every(result => result.success);
  writeOutputArtifact(evidence.directory, 'summary.json', JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), profile, status: passed ? 'passed' : 'failed', results, externalEffects: false }, null, 2));
  process.exitCode = passed ? 0 : 1;
}
main().catch(() => { console.error('[recovery-evidence] Runner failed; no completion claimed.'); process.exitCode = 1; });
