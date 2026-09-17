'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { redactOutput, createEvidenceRun, writeOutputArtifact } = require('./evidence-output.cjs');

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

function runSpecs(specs, { execute = spawnSync, log = console.log } = {}) {
if (specs.length === 0) {
  throw new Error('[full-e2e] No E2E spec files were found.');
}

const totals = { passed: 0, failed: 0, skipped: 0, flaky: 0 };
let clean = true;
const executionMode = execute === spawnSync ? 'isolated-playwright' : 'synthetic-runner-self-test';
const evidence = createEvidenceRun(execute === spawnSync ? 'e2e' : 'harness-self-test');
const results = [];
const startedAt = new Date().toISOString();
writeOutputArtifact(evidence.directory, 'started.json', JSON.stringify({
  startedAt, executionMode, status: 'running', specs: specs.map((spec) => path.relative(repositoryRoot, spec)),
}, null, 2));

log(`[full-e2e] Evidence directory: ${path.relative(repositoryRoot, evidence.directory)}`);
log(`[full-e2e] Running ${specs.length} spec files in isolated sequential runtimes.`);

for (const [index, absoluteSpec] of specs.entries()) {
  const relativeSpec = path.relative(repositoryRoot, absoluteSpec).split(path.sep).join('/');
  log(`\n[full-e2e ${index + 1}/${specs.length}] ${relativeSpec}`);
  const prefix = `${String(index + 1).padStart(2, '0')}-${path.basename(absoluteSpec, '.spec.ts')}`;
  const outputDirectory = path.join(evidence.directory, `${prefix}-artifacts`);

  const result = execute(
    process.execPath,
    [isolatedRunner, relativeSpec, '--reporter=list', '--retries=0', `--output=${outputDirectory}`],
    {
      cwd: repositoryRoot,
      env: process.env,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
      shell: false,
      windowsHide: true,
    },
  );

  const output = `${result.stdout || ''}${result.stderr || ''}${result.error ? `\n${result.error.message}` : ''}`;
  const outputArtifact = writeOutputArtifact(evidence.directory, `${prefix}.log`, output);
  log(redactOutput(output));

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

  const failed = Boolean(result.error) || result.status !== 0 || counts.passed === 0 || counts.failed > 0 || counts.skipped > 0 || counts.flaky > 0;
  const entry = {
    spec: relativeSpec, status: failed ? 'failed' : 'passed', exitCode: result.status,
    signal: result.signal ?? null, executionError: result.error ? redactOutput(result.error.message) : null,
    counts, outputArtifact, outputDirectory: path.relative(repositoryRoot, outputDirectory),
  };
  results.push(entry);
  writeOutputArtifact(evidence.directory, `${prefix}.json`, JSON.stringify(entry, null, 2));
  if (failed) {
    clean = false;
  }
}

const summary = {
  schemaVersion: 1, executionMode, startedAt, finishedAt: new Date().toISOString(),
  status: clean ? 'passed' : 'failed', totals, specs: results,
};
writeOutputArtifact(evidence.directory, 'summary.json', JSON.stringify(summary, null, 2));
log('\n[full-e2e] Aggregate result');
log(`${totals.passed} passed`);
log(`${totals.failed} failed`);
log(`${totals.skipped} skipped`);
log(`${totals.flaky} flaky`);
return { clean, summary, directory: evidence.directory };
}

if (require.main === module) {
  process.exit(runSpecs(collectSpecs(e2eRoot)).clean ? 0 : 1);
}

module.exports = { runSpecs };
