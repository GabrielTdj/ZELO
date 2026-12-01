'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT_FILES = new Set([
  'package.json', 'package-lock.json', 'next.config.ts', 'postcss.config.mjs',
  'tailwind.config.ts', 'tsconfig.json', 'tsconfig.next-test.json', 'AGENTS.md',
  'sentry.client.config.ts', 'sentry.server.config.ts', 'sentry.edge.config.ts',
]);
const PREFIX = 'zelo-isolated-e2e-';

function allowedAppPath(relative) {
  const parts = relative.split(/[\\/]/);
  if (parts.some(part => part.toLowerCase().startsWith('.env') || part === '..')) return false;
  if (ROOT_FILES.has(relative)) return true;
  return ['src', 'public', 'scripts'].includes(parts[0]) ||
    (parts[0] === 'tests' && (parts.length === 1 || parts[1] === 'fixtures'));
}

function validateAppDirectory(candidate) {
  if (typeof candidate !== 'string' || !path.isAbsolute(candidate)) throw new Error('Isolated app directory required. Use scripts/run-isolated-tests.cjs.');
  const resolved = path.resolve(candidate);
  if (path.dirname(resolved) !== path.resolve(os.tmpdir()) || !path.basename(resolved).startsWith(PREFIX) ||
      !fs.existsSync(resolved) || fs.lstatSync(resolved).isSymbolicLink()) {
    throw new Error('Invalid isolated app directory.');
  }
  return resolved;
}

function createIsolatedAppCopy(repositoryRoot) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), PREFIX));
  const nodeModules = path.join(directory, 'node_modules');
  const dispose = () => {
    validateAppDirectory(directory);
    // Unlink our dependency junction before recursive cleanup; never traverse it.
    if (fs.existsSync(nodeModules)) fs.unlinkSync(nodeModules);
    // Windows may retain a just-exited server's file handles briefly. Retry
    // only filesystem cleanup; never rerun tests or hide persistent failure.
    fs.rmSync(directory, { recursive: true, force: true, maxRetries: 15, retryDelay: 250 });
  };
  try {
    fs.cpSync(repositoryRoot, directory, {
      recursive: true,
      filter: source => {
        const relative = path.relative(repositoryRoot, source);
        if (!relative) return true;
        return allowedAppPath(relative) && !fs.lstatSync(source).isSymbolicLink();
      },
    });
    fs.symlinkSync(path.join(repositoryRoot, 'node_modules'), nodeModules, process.platform === 'win32' ? 'junction' : 'dir');
    return { directory, dispose };
  } catch (error) {
    try { dispose(); } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Application snapshot creation and cleanup both failed.');
    }
    throw error;
  }
}

module.exports = { allowedAppPath, createIsolatedAppCopy, validateAppDirectory };
