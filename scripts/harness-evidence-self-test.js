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
const { extractTestCounts, extractFullE2ECounts, isCleanPlaywrightResult } = require(harness);
const { createHash } = require('node:crypto');
const { createEvidenceRun, writeOutputArtifact, redactOutput } = require('./evidence-output.cjs');
const { runSpecs } = require('./run-e2e-full.cjs');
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
assert.equal(extractFullE2ECounts('6 passed\n[full-e2e 11/22] interrupted').passed, null);
assert.deepEqual(extractFullE2ECounts('6 passed\n[full-e2e] Aggregate result\n133 passed\n0 failed\n0 skipped\n0 flaky'), extractTestCounts('133 passed'));

const evidence = createEvidenceRun('harness-self-test');
const longOutput = 'EARLY_FAILURE_SENTINEL\nAuthorization: Bearer synthetic-bearer\n'
  + '"access_token": "synthetic-access", password=synthetic-password\n'
  + 'Cookie: synthetic-cookie\nemail: synthetic@example.invalid\nphone: +5511999999999\n'
  + 'https://synthetic-user:synthetic-password@example.invalid/?code=synthetic-code&sig=synthetic-signature\n'
  + 'later test passed\n'.repeat(1000);
const fullArtifact = writeOutputArtifact(evidence.directory, 'early-failure.log', longOutput);
const fullText = fs.readFileSync(path.join(root, fullArtifact.path), 'utf8');
assert.ok(fullText.length > 8000);
assert.match(fullText, /EARLY_FAILURE_SENTINEL/);
assert.doesNotMatch(fullText.slice(-8000), /EARLY_FAILURE_SENTINEL/);
assert.doesNotMatch(fullText, /synthetic-(?:bearer|access|password|code|signature)/);
assert.doesNotMatch(fullText, /synthetic-cookie|synthetic@example|5511999999999/);
assert.equal(fullArtifact.bytes, Buffer.byteLength(fullText));
assert.equal(fullArtifact.sha256, createHash('sha256').update(fullText).digest('hex'));
assert.throws(() => writeOutputArtifact(evidence.directory, 'early-failure.log', 'overwrite'), /EEXIST/);
assert.throws(() => writeOutputArtifact(evidence.directory, '../outside.log', 'escape'), /remain inside/);
assert.throws(() => writeOutputArtifact(os.tmpdir(), 'outside.log', 'escape'), /remain inside/);
assert.throws(() => createEvidenceRun('../outside'), /Unsupported/);
assert.equal(redactOutput('refresh_token=synthetic-refresh'), 'refresh_token=[REDACTED]');
if (process.platform === 'win32') {
  const caseArtifact = writeOutputArtifact(evidence.directory.toLowerCase(), 'case-insensitive.log', 'case-insensitive path');
  assert.equal(caseArtifact.bytes, Buffer.byteLength('case-insensitive path'));
}
const redirectedDirectory = path.join(evidence.directory, 'redirected');
fs.symlinkSync(evidence.directory, redirectedDirectory, 'junction');
assert.throws(() => writeOutputArtifact(redirectedDirectory, 'redirected.log', 'redirected'), /symlink/);
fs.unlinkSync(redirectedDirectory);

// A later spec simulates Playwright clearing its own output directory. Earlier
// failure evidence must survive, and nonzero/no-summary cannot turn green.
const artifactDirectories = [];
let invocation = 0;
const fakeRun = runSpecs(['early.spec.ts', 'later.spec.ts', 'startup.spec.ts'].map((name) => path.join(root, 'tests', 'e2e', name)), {
  log: () => {},
  execute: (_executable, args) => {
    assert.ok(args.includes('--retries=0'));
    const directory = args.find((arg) => arg.startsWith('--output=')).slice('--output='.length);
    assert.ok(directory.startsWith(path.join(root, 'artifacts', 'harness-self-test') + path.sep));
    assert.equal(fs.existsSync(directory), false, 'Every spec must receive a new output directory');
    fs.mkdirSync(directory);
    fs.writeFileSync(path.join(directory, 'synthetic-error-context.txt'), `spec ${invocation}`);
    artifactDirectories.push(directory);
    invocation += 1;
    if (invocation === 1) return { status: 1, stdout: `${longOutput}\n1 failed\n2 passed` };
    if (invocation === 2) return { status: 0, stdout: '50 passed' };
    return { status: null, error: new Error('synthetic startup failure'), signal: 'SIGTERM' };
  },
});
assert.equal(fakeRun.clean, false);
assert.equal(fakeRun.summary.executionMode, 'synthetic-runner-self-test');
assert.deepEqual(fakeRun.summary.totals, { passed: 52, failed: 1, skipped: 0, flaky: 0 });
assert.deepEqual(fakeRun.summary.specs.map((spec) => spec.status), ['failed', 'passed', 'failed']);
assert.equal(new Set(artifactDirectories).size, 3);
assert.equal(fs.readFileSync(path.join(artifactDirectories[0], 'synthetic-error-context.txt'), 'utf8'), 'spec 0');
assert.match(fs.readFileSync(path.join(root, fakeRun.summary.specs[0].outputArtifact.path), 'utf8'), /EARLY_FAILURE_SENTINEL/);
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(fakeRun.directory, 'summary.json'), 'utf8')), fakeRun.summary);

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

console.log('[Harness evidence self-test] contract, complete redacted output, immutable per-spec artifacts, failed startup and outside-path negatives passed.');
