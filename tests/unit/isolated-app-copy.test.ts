import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { allowedAppPath, createIsolatedAppCopy, validateAppDirectory } = require('../../scripts/isolated-app-copy.cjs') as {
  allowedAppPath: (relative: string) => boolean;
  createIsolatedAppCopy: (root: string) => { directory: string; dispose(): void };
  validateAppDirectory: (candidate?: string) => string;
};

test('application snapshot allowlist excludes env files, runtime outputs and unrelated local data', () => {
  for (const name of ['.env.local', 'src/.env.production', 'src/.ENV.production', 'tests/fixtures/.env', 'scratch/private.json', '.git/config', '.vercel/project.json', 'next-env.d.ts', 'tsconfig.tsbuildinfo', '.next/cache', '../src/escape']) {
    expect(allowedAppPath(name), name).toBe(false);
  }
  for (const name of ['src/app/login/page.tsx', 'public/logo.svg', 'next.config.ts', 'tests/fixtures/local-font.woff2', 'scripts/test-environment.cjs']) expect(allowedAppPath(name), name).toBe(true);
  expect(() => validateAppDirectory()).toThrow();
  expect(() => validateAppDirectory(path.resolve('.'))).toThrow();
  expect(() => validateAppDirectory(os.tmpdir())).toThrow();
});

test('app copy omits synthetic secrets and generated files, and cleanup preserves the source and dependencies', () => {
  const source = fs.mkdtempSync(path.join(os.tmpdir(), 'zelo-app-copy-fixture-'));
  try {
    fs.mkdirSync(path.join(source, 'src'));
    fs.mkdirSync(path.join(source, 'node_modules'));
    fs.writeFileSync(path.join(source, 'src', 'fixture.ts'), 'export const fixture = true;');
    fs.writeFileSync(path.join(source, 'src', '.env.fixture'), 'SYNTHETIC=must-not-copy');
    fs.writeFileSync(path.join(source, '.env.local'), 'SYNTHETIC=must-not-copy');
    fs.writeFileSync(path.join(source, 'next-env.d.ts'), '// checkout generated file');
    fs.writeFileSync(path.join(source, 'node_modules', 'sentinel'), 'preserve');
    const copy = createIsolatedAppCopy(source);
    try {
      expect(validateAppDirectory(copy.directory)).toBe(copy.directory);
      expect(fs.existsSync(path.join(copy.directory, '.env.local'))).toBe(false);
      expect(fs.existsSync(path.join(copy.directory, 'src', '.env.fixture'))).toBe(false);
      expect(fs.existsSync(path.join(copy.directory, 'next-env.d.ts'))).toBe(false);
      expect(fs.readFileSync(path.join(copy.directory, 'src', 'fixture.ts'), 'utf8')).toContain('fixture');
      fs.writeFileSync(path.join(copy.directory, 'next-env.d.ts'), '// temp generated file');
    } finally { copy.dispose(); }
    expect(fs.existsSync(copy.directory)).toBe(false);
    expect(fs.readFileSync(path.join(source, 'next-env.d.ts'), 'utf8')).toBe('// checkout generated file');
    expect(fs.readFileSync(path.join(source, 'node_modules', 'sentinel'), 'utf8')).toBe('preserve');
  } finally {
    if (path.dirname(source) !== path.resolve(os.tmpdir()) || !path.basename(source).startsWith('zelo-app-copy-fixture-')) throw new Error('Unsafe fixture cleanup');
    fs.rmSync(source, { recursive: true, force: true });
  }
});
