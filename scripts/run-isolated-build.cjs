'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */

const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { runOwnedNode } = require('./owned-node-process.cjs');
const { createEvidenceRun, writeOutputArtifact, redactOutput } = require('./evidence-output.cjs');
const { createIsolatedAppCopy } = require('./isolated-app-copy.cjs');
const {
  NETWORK_GUARD_PATH,
  REPOSITORY_ROOT,
  createIsolatedBuildEnvironment,
} = require('./test-environment.cjs');

function getGitSnapshot() {
  const readGit = (args) => execFileSync('git', args, {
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

async function main() {
const nextCli = path.join(REPOSITORY_ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
// The same tested allowlist as E2E: do not copy docs/backups/scratch or merely
// rely on filtering .env files from an otherwise unrestricted checkout clone.
const appCopy = createIsolatedAppCopy(REPOSITORY_ROOT);
const temporaryRoot = appCopy.directory;
const environment = createIsolatedBuildEnvironment();
let status = 1;
const evidence = createEvidenceRun('build');
const git = getGitSnapshot();

try {
  const result = await runOwnedNode(
    '--require',
    [NETWORK_GUARD_PATH, nextCli, 'build', temporaryRoot, '--webpack'],
    {
      cwd: temporaryRoot,
      env: environment,
      timeoutMs: 600000,
    },
  );
  const outputArtifact = writeOutputArtifact(evidence.directory, 'build.log', result.output);
  console.log(redactOutput(result.output));
  status = result.success ? 0 : 1;
  writeOutputArtifact(evidence.directory, 'summary.json', JSON.stringify({
    status: result.success ? 'passed' : 'failed', evidenceLevel: 'build-local',
    node: process.version, platform: process.platform, finishedAt: new Date().toISOString(),
    code: result.code, reason: result.reason, termination: result.termination, outputArtifact,
    externalNetwork: 'blocked', mocks: 'disabled', envFiles: 'excluded',
    source: { git, note: 'Build evidence is tied to the source checkout snapshot.' },
  }, null, 2));
} finally {
  appCopy.dispose();
}

if (status === 0) {
  console.log('[isolated-build] PASS: production-mode build completed from an env-free temporary copy with external network blocked.');
}
process.exit(status);
}

main().catch((error) => { console.error(redactOutput(error.message)); process.exitCode = 1; });
