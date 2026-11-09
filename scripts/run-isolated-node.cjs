'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */

const { spawnSync } = require('node:child_process');
const path = require('node:path');
const {
  NETWORK_GUARD_PATH,
  REPOSITORY_ROOT,
  createIsolatedTestEnvironment,
} = require('./test-environment.cjs');

const [script, ...scriptArgs] = process.argv.slice(2);
if (!script) {
  console.error('[isolated-node-bootstrap] A repository-local script is required.');
  process.exit(1);
}

const absoluteScript = path.resolve(REPOSITORY_ROOT, script);
const relativeScript = path.relative(REPOSITORY_ROOT, absoluteScript);
if (relativeScript.startsWith('..') || path.isAbsolute(relativeScript)) {
  console.error('[isolated-node-bootstrap] The script must remain inside the repository.');
  process.exit(1);
}

const result = spawnSync(
  process.execPath,
  ['--require', NETWORK_GUARD_PATH, absoluteScript, ...scriptArgs],
  {
    cwd: REPOSITORY_ROOT,
    env: createIsolatedTestEnvironment(),
    stdio: 'inherit',
    shell: false,
    windowsHide: true,
  },
);

if (result.error) {
  console.error(`[isolated-node-bootstrap] ${result.error.message}`);
  process.exit(1);
}
if (result.signal) console.error(`[isolated-node-bootstrap] Child terminated by ${result.signal}.`);
process.exit(result.status ?? 1);
