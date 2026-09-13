'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const repositoryRoot = path.resolve(__dirname, '..');
const e2eRoot = path.join(repositoryRoot, 'tests', 'e2e');
const isolatedRunner = path.join(repositoryRoot, 'scripts', 'run-isolated-tests.cjs');

function collectSpecs(directory) {
  return fs.readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) return collectSpecs(absolute);
      return entry.isFile() && entry.name.endsWith('.spec.ts') ? [absolute] : [];
    })
    .sort((left, right) => left.localeCompare(right));
}

function readLastCount(output, label) {
  const matches = [...output.matchAll(new RegExp(`(\\d+)\\s+${label}`, 'gi'))];
  return matches.length > 0 ? Number(matches[matches.length - 1][1]) : 0;
}

const specs = collectSpecs(e2eRoot);
if (specs.length === 0) {
  console.error('[full-e2e] No E2E spec files were found.');
  process.exit(1);
}

const totals = { passed: 0, failed: 0, skipped: 0, flaky: 0 };
let clean = true;

console.log(`[full-e2e] Running ${specs.length} spec files in isolated sequential runtimes.`);

for (const [index, absoluteSpec] of specs.entries()) {
  const relativeSpec = path.relative(repositoryRoot, absoluteSpec).split(path.sep).join('/');
  console.log(`\n[full-e2e ${index + 1}/${specs.length}] ${relativeSpec}`);

  const result = spawnSync(
    process.execPath,
    [isolatedRunner, relativeSpec, '--reporter=list', '--retries=0'],
    {
      cwd: repositoryRoot,
      env: process.env,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
      shell: false,
      windowsHide: true,
    },
  );

  const output = `${result.stdout || ''}${result.stderr || ''}`;
  process.stdout.write(output);

  const counts = {
    passed: readLastCount(output, 'passed'),
    failed: readLastCount(output, 'failed'),
    skipped: readLastCount(output, 'skipped') + readLastCount(output, 'did not run'),
    flaky: readLastCount(output, 'flaky'),
  };
  totals.passed += counts.passed;
  totals.failed += counts.failed;
  totals.skipped += counts.skipped;
  totals.flaky += counts.flaky;

  if (result.error || result.status !== 0 || counts.passed === 0 || counts.failed > 0 || counts.skipped > 0 || counts.flaky > 0) {
    clean = false;
    if (result.error) console.error(`[full-e2e] ${result.error.message}`);
    if (result.status !== 0 && counts.failed === 0) totals.failed += 1;
  }
}

console.log('\n[full-e2e] Aggregate result');
console.log(`${totals.passed} passed`);
console.log(`${totals.failed} failed`);
console.log(`${totals.skipped} skipped`);
console.log(`${totals.flaky} flaky`);

process.exit(clean ? 0 : 1);
