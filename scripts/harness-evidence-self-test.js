/**
 * Negative/contract self-test for the local evidence harness.
 * It never starts Next, opens a provider connection or writes outside the repo.
 */

const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const harness = path.join(root, 'scripts', 'harness-check.js');
const { extractTestCounts, isCleanPlaywrightResult } = require(harness);
const report = path.join(root, 'artifacts', 'harness', 'latest.json');
const runsDir = path.join(root, 'artifacts', 'harness', 'runs');
const runsBefore = new Set(fs.existsSync(runsDir) ? fs.readdirSync(runsDir) : []);

const cleanCounts = extractTestCounts('123 passed (7.5m)');
assert.deepEqual(cleanCounts, { passed: 123, failed: 0, skipped: 0, flaky: 0, retryCount: null });
assert.equal(isCleanPlaywrightResult({ success: true, counts: cleanCounts }), true);

const flakyCounts = extractTestCounts('122 passed\n1 flaky');
assert.equal(flakyCounts.passed, 122);
assert.equal(flakyCounts.flaky, 1);
assert.equal(isCleanPlaywrightResult({ success: true, counts: flakyCounts }), false);

const skippedCounts = extractTestCounts('122 passed\n1 skipped');
assert.equal(skippedCounts.skipped, 1);
assert.equal(isCleanPlaywrightResult({ success: true, counts: skippedCounts }), false);
assert.equal(isCleanPlaywrightResult({ success: true, counts: extractTestCounts('no summary') }), false);

const output = execFileSync(process.execPath, [harness, '--governance'], {
  cwd: root,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, ZELO_HARNESS_REPORT_PATH: report },
});
assert.match(output, /Evidence report: artifacts[\\/]harness[\\/]latest\.json/);

const parsed = JSON.parse(fs.readFileSync(report, 'utf8'));
assert.equal(parsed.schemaVersion, 1);
assert.equal(parsed.harnessVersion, '2.1-immutable-runs');
assert.equal(parsed.profile, 'local-static');
assert.equal(parsed.status, 'passed');
assert.equal(parsed.environment.credentialsSerialized, false);
assert.deepEqual(parsed.summary.checks, { total: 1, passed: 1, failed: 0 });
assert.equal(parsed.checks.length, 1);
assert.equal(parsed.checks[0].id, 'governance');
assert.equal(parsed.checks[0].status, 'passed');

const newRunFiles = fs.readdirSync(runsDir).filter((name) => !runsBefore.has(name));
assert.ok(newRunFiles.includes(`${parsed.runId}.json`));
assert.deepEqual(
  JSON.parse(fs.readFileSync(path.join(runsDir, `${parsed.runId}.json`), 'utf8')),
  parsed,
);

const outsideReport = path.join(os.tmpdir(), `zelo-harness-outside-${process.pid}.json`);
const negative = spawnSync(process.execPath, [harness, '--governance'], {
  cwd: root,
  encoding: 'utf8',
  env: { ...process.env, ZELO_HARNESS_REPORT_PATH: outsideReport },
});
assert.notEqual(negative.status, 0);
assert.match(`${negative.stdout}\n${negative.stderr}`, /must remain inside the repository/i);
assert.equal(fs.existsSync(outsideReport), false);

console.log('[Harness evidence self-test] contract and outside-path negative passed.');
