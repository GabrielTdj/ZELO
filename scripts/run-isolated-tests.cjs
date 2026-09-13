'use strict';

const { spawnSync } = require('node:child_process');
const path = require('node:path');
const {
  NETWORK_GUARD_PATH,
  REPOSITORY_ROOT,
  createIsolatedTestEnvironment,
} = require('./test-environment.cjs');

const rawArgs = process.argv.slice(2);
const noWebServer = rawArgs.includes('--zelo-no-web-server');
const playwrightArgs = rawArgs.filter((arg) => arg !== '--zelo-no-web-server');
const allowLoopbackPorts = noWebServer ? [] : [3015];
const env = createIsolatedTestEnvironment({
  allowLoopbackPorts,
  overrides: {
    ZELO_PLAYWRIGHT_NO_WEB_SERVER: noWebServer ? '1' : undefined,
  },
});
const playwrightCli = path.join(REPOSITORY_ROOT, 'node_modules', '@playwright', 'test', 'cli.js');

const result = spawnSync(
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

if (result.error) {
  console.error(`[isolated-test-bootstrap] ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
