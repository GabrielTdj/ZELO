'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const {
  NETWORK_GUARD_PATH,
  REPOSITORY_ROOT,
  createIsolatedBuildEnvironment,
} = require('./test-environment.cjs');

const nextCli = path.join(REPOSITORY_ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'zelo-isolated-build-'));
const resolvedTemp = path.resolve(os.tmpdir());
if (
  !path.basename(temporaryRoot).startsWith('zelo-isolated-build-')
  || !temporaryRoot.startsWith(`${resolvedTemp}${path.sep}`)
) {
  console.error('[isolated-build] Refusing a temporary directory outside the operating-system temp boundary.');
  process.exit(1);
}
const nodeModulesLink = path.join(temporaryRoot, 'node_modules');
const excludedRoots = new Set([
  '.git',
  '.vercel',
  'artifacts',
  'node_modules',
  'playwright-report',
  'screenshots',
  'test-results',
]);
const shouldCopy = (source) => {
  const relative = path.relative(REPOSITORY_ROOT, source);
  if (!relative) return true;
  const segments = relative.split(path.sep);
  if (excludedRoots.has(segments[0]) || segments[0].startsWith('.next')) return false;
  return !segments.some((segment) => segment.startsWith('.env'));
};
const environment = createIsolatedBuildEnvironment();
let status = 1;

try {
  fs.cpSync(REPOSITORY_ROOT, temporaryRoot, { recursive: true, filter: shouldCopy });
  fs.symlinkSync(path.join(REPOSITORY_ROOT, 'node_modules'), nodeModulesLink, process.platform === 'win32' ? 'junction' : 'dir');
  const result = spawnSync(
    process.execPath,
    ['--require', NETWORK_GUARD_PATH, nextCli, 'build', temporaryRoot, '--webpack'],
    {
      cwd: temporaryRoot,
      env: environment,
      stdio: 'inherit',
      shell: false,
      windowsHide: true,
    },
  );
  if (result.error) {
    console.error(`[isolated-build] ${result.error.message}`);
  }
  status = result.status ?? 1;
} finally {
  if (fs.existsSync(nodeModulesLink)) fs.unlinkSync(nodeModulesLink);
  fs.rmSync(temporaryRoot, { recursive: true, force: true });
}

if (status === 0) {
  console.log('[isolated-build] PASS: production-mode build completed from an env-free temporary copy with external network blocked.');
}
process.exit(status);
