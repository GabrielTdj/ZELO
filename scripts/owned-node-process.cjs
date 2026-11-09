'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const { spawn, execFile } = require('node:child_process');
const path = require('node:path');

// Own the actual Node process, not a cmd.exe wrapper. Timeout/cancellation must
// stop its descendants before the harness reports a terminal result.
function runOwnedNode(script, args = [], {
  cwd, env, timeoutMs, maxOutputBytes = 50 * 1024 * 1024, signal,
} = {}) {
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) throw new Error('A finite positive process deadline is required');
  return new Promise((resolve) => {
    let output = '';
    let bytes = 0;
    let reason = null;
    let executionError = null;
    let stopping = null;
    let exited = false;
    const child = spawn(process.execPath, [script, ...args], {
      cwd, env, shell: false, windowsHide: true,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const stop = (cause) => {
      if (stopping) return stopping;
      reason = cause;
      stopping = new Promise((done) => {
        if (!child.pid || exited) return done('already-exited');
        if (process.platform === 'win32') {
          // Only the PID returned by this spawn; never match names or all Node.
          const taskkill = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe');
          execFile(taskkill, ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 15000 }, (error) => {
            if (error && !exited) executionError = 'Owned process tree termination failed';
            done(error ? 'termination-error' : 'tree-terminated');
          });
        } else {
          try {
            process.kill(-child.pid, 'SIGKILL');
            done('group-terminated');
          } catch (error) {
            if (error.code !== 'ESRCH') executionError = 'Owned process group termination failed';
            done(error.code === 'ESRCH' ? 'already-exited' : 'termination-error');
          }
        }
      });
      return stopping;
    };
    const receive = (chunk) => {
      const remaining = maxOutputBytes - bytes;
      if (remaining > 0) output += chunk.subarray(0, remaining).toString('utf8');
      bytes += chunk.length;
      if (bytes > maxOutputBytes) void stop('output-limit');
    };
    child.stdout.on('data', receive);
    child.stderr.on('data', receive);
    child.once('error', (error) => { executionError = error.code || 'spawn-error'; });
    child.once('exit', () => { exited = true; });
    const deadline = setTimeout(() => { void stop('timeout'); }, timeoutMs);
    const cancel = () => { void stop('cancelled'); };
    const interrupt = () => { void stop('interrupted'); };
    signal?.addEventListener('abort', cancel, { once: true });
    process.once('SIGINT', interrupt);
    process.once('SIGTERM', interrupt);
    if (signal?.aborted) cancel();
    child.once('close', async (code, exitSignal) => {
      clearTimeout(deadline);
      signal?.removeEventListener('abort', cancel);
      process.removeListener('SIGINT', interrupt);
      process.removeListener('SIGTERM', interrupt);
      const termination = stopping ? await stopping : null;
      if (reason) output += `\n[owned-process] ${reason}; ${termination}\n`;
      if (executionError) output += `\n[owned-process] ${executionError}\n`;
      resolve({
        success: code === 0 && !reason && !executionError,
        code, signal: exitSignal, reason, termination, executionError, output,
      });
    });
  });
}

module.exports = { runOwnedNode };
