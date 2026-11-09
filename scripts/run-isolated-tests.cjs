'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { createIsolatedAppCopy } = require('./isolated-app-copy.cjs');
const { redactOutput } = require('./evidence-output.cjs');
const {
  NETWORK_GUARD_PATH,
  REPOSITORY_ROOT,
  createIsolatedTestEnvironment,
} = require('./test-environment.cjs');

function runIsolatedTests(rawArgs, {
  execute = spawnSync, createCopy = createIsolatedAppCopy, report = console.error,
} = {}) {
const noWebServer = rawArgs.includes('--zelo-no-web-server');
const playwrightArgs = rawArgs.filter((arg) => arg !== '--zelo-no-web-server');
const allowLoopbackPorts = noWebServer ? [] : [3015];
const appCopy = noWebServer ? null : createCopy(REPOSITORY_ROOT);
const env = createIsolatedTestEnvironment({
  allowLoopbackPorts,
  overrides: {
    ZELO_PLAYWRIGHT_NO_WEB_SERVER: noWebServer ? '1' : undefined,
    ZELO_PLAYWRIGHT_APP_DIR: appCopy?.directory,
  },
});
const playwrightCli = path.join(REPOSITORY_ROOT, 'node_modules', '@playwright', 'test', 'cli.js');

let exitCode = 1;
try {
  const result = execute(
    process.execPath,
    ['--require', NETWORK_GUARD_PATH, playwrightCli, 'test', ...playwrightArgs],
    {
      cwd: REPOSITORY_ROOT,
      env,
      stdio: 'inherit',
      shell: false,
      windowsHide: true,
    },
  );
  // Record the child outcome before cleanup: a cleanup exception must not
  // replace the only evidence of a spawn failure, signal or test exit code.
  report(`[isolated-test-child] status=${result.status} signal=${result.signal ?? 'none'}`);
  if (result.error) report(`[isolated-test-bootstrap] ${redactOutput(result.error.message)}`);
  exitCode = result.error ? 1 : (result.status ?? 1);
} catch (error) {
  report(`[isolated-test-bootstrap] ${redactOutput(error.message)}`);
} finally {
  try { appCopy?.dispose(); } catch (error) {
    report(`[isolated-test-cleanup] ${redactOutput(error.message)}`);
    exitCode = exitCode || 1;
  }
}

return exitCode;
}

if (require.main === module) process.exit(runIsolatedTests(process.argv.slice(2)));
module.exports = { runIsolatedTests };
