import { expect, test } from '@playwright/test';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { runIsolatedTests } = require('../../scripts/run-isolated-tests.cjs') as {
  runIsolatedTests(args: string[], dependencies: {
    execute: () => { status: number | null; signal?: string; error?: Error };
    createCopy: () => { directory: string; dispose(): void };
    report: (message: string) => void;
  }): number;
};

for (const scenario of [
  { name: 'success', status: 0, cleanupFails: false, expected: 0 },
  { name: 'persistent cleanup error rejects successful tests', status: 0, cleanupFails: true, expected: 1 },
  { name: 'test failure survives cleanup failure', status: 7, cleanupFails: true, expected: 7 },
  { name: 'spawn failure survives cleanup failure', status: null, cleanupFails: true, expected: 1, error: new Error('spawn EACCES') },
  { name: 'signal without exit status fails closed', status: null, cleanupFails: false, expected: 1, signal: 'SIGTERM' },
]) {
  test(`isolated lifecycle: ${scenario.name}`, () => {
    const events: string[] = [];
    const exit = runIsolatedTests(['synthetic.spec.ts'], {
      execute: () => ({ status: scenario.status, error: scenario.error, signal: scenario.signal }),
      createCopy: () => ({ directory: 'synthetic-not-used-by-executor', dispose() {
        events.push('dispose');
        if (scenario.cleanupFails) throw new Error('EPERM synthetic cleanup');
      } }),
      report: message => { events.push(message); },
    });
    expect(exit).toBe(scenario.expected);
    expect(events[0]).toContain(`[isolated-test-child] status=${scenario.status}`);
    expect(events.filter(event => event === 'dispose')).toHaveLength(1);
    if (scenario.error) expect(events.indexOf('[isolated-test-bootstrap] spawn EACCES')).toBeLessThan(events.indexOf('dispose'));
    expect(events.some(event => event.includes('[isolated-test-cleanup]'))).toBe(scenario.cleanupFails);
  });
}

test('thrown execution error is redacted and cleanup still runs once', () => {
  const events: string[] = [];
  expect(runIsolatedTests([], {
    execute() { throw new Error('token=synthetic-sensitive-value'); },
    createCopy: () => ({ directory: 'synthetic', dispose() { events.push('dispose'); } }),
    report: message => { events.push(message); },
  })).toBe(1);
  expect(events).toEqual(['[isolated-test-bootstrap] token=[REDACTED]', 'dispose']);
});
