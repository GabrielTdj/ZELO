'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const net = require('node:net');
const { runOwnedNode } = require('./owned-node-process.cjs');
const { createEvidenceRun, writeOutputArtifact } = require('./evidence-output.cjs');

const fixture = path.join(__dirname, '..', 'tests', 'fixtures', 'owned-process-tree.cjs');
const root = path.resolve(__dirname, '..');
function ready(output) {
  const match = output.match(/OWNED_FIXTURE_READY (\{[^\r\n]+\})/);
  assert.ok(match, 'Fixture must start before the cancellation test');
  return JSON.parse(match[1]);
}
function isListening(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    socket.setTimeout(1000);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => { socket.destroy(); resolve(false); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
  });
}

async function main() {
  const evidence = createEvidenceRun('harness-self-test');
  const sentinel = spawn(process.execPath, [fixture, '0'], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let sentinelText = '';
  const sentinelReady = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Sentinel startup failed')), 10000);
    sentinel.stdout.on('data', (chunk) => {
      sentinelText += chunk;
      if (sentinelText.includes('OWNED_FIXTURE_READY')) { clearTimeout(timer); resolve(ready(sentinelText)); }
    });
    sentinel.once('error', reject);
  });
  try {
    const timeout = await runOwnedNode(fixture, ['2'], { cwd: root, timeoutMs: 5000 });
    assert.equal(timeout.success, false);
    assert.equal(timeout.reason, 'timeout');
    assert.match(timeout.termination, /(?:tree|group)-terminated/);
    const formerLeaf = ready(timeout.output);
    assert.equal(await isListening(formerLeaf.port), false, 'Grandchild listener must not survive timeout');
    assert.equal(await isListening(sentinelReady.port), true, 'Unrelated listener must survive');
    writeOutputArtifact(evidence.directory, 'timeout.log', timeout.output);

    const controller = new AbortController();
    const abortTimer = setTimeout(() => controller.abort(), 5000);
    const cancelled = await runOwnedNode(fixture, ['2'], { cwd: root, timeoutMs: 15000, signal: controller.signal });
    clearTimeout(abortTimer);
    assert.equal(cancelled.success, false);
    assert.equal(cancelled.reason, 'cancelled');
    assert.equal(await isListening(ready(cancelled.output).port), false);
    assert.equal(await isListening(sentinelReady.port), true);
    writeOutputArtifact(evidence.directory, 'cancelled.log', cancelled.output);

    const normal = await runOwnedNode('-e', ['console.log("1 passed")'], { timeoutMs: 10000 });
    assert.equal(normal.success, true);
    assert.equal(normal.reason, null);
    const failure = await runOwnedNode('-e', ['process.exit(7)'], { timeoutMs: 10000 });
    assert.equal(failure.success, false);
    assert.equal(failure.code, 7);
    const limited = await runOwnedNode('-e', ['console.log("x".repeat(20000)); setInterval(()=>{},1000)'], { timeoutMs: 10000, maxOutputBytes: 1000 });
    assert.equal(limited.success, false);
    assert.equal(limited.reason, 'output-limit');
    writeOutputArtifact(evidence.directory, 'summary.json', JSON.stringify({
      evidenceLevel: 'segurança-local', executionMode: 'synthetic-process-fixture',
      status: 'passed', scenarios: ['timeout-stops-grandchild', 'unrelated-process-preserved', 'abort-stops-grandchild', 'normal-exit', 'nonzero-exit', 'output-limit'],
      platform: process.platform, node: process.version,
    }, null, 2));
    console.log('[Owned process self-test] PASS: timeout/cancel stop descendants and preserve unrelated processes; exit/output-limit controls passed.');
    console.log(`[Owned process self-test] Evidence: ${path.relative(root, evidence.directory)}`);
  } finally {
    sentinel.kill();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
