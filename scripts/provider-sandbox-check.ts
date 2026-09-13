/**
 * Explicit provider sandbox gate.
 *
 * Reads only .env.sandbox.local, never .env/.env.local. Without
 * --execute-readonly it validates configuration and performs no network call.
 */

import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import {
  buildSandboxProbe,
  executeSandboxProbe,
  type SandboxProvider,
} from '../src/lib/provider-sandbox';

const allowedProviders = new Set<SandboxProvider>([
  'asaas',
  'mercadopago',
  'meta',
  'evolution',
  'google-calendar',
  'gemini',
]);

function selectedProvider(argv: string[]): SandboxProvider | null {
  const raw = argv.find((arg) => arg.startsWith('--provider='))?.slice('--provider='.length);
  return raw && allowedProviders.has(raw as SandboxProvider) ? raw as SandboxProvider : null;
}

async function main() {
  const provider = selectedProvider(process.argv.slice(2));
  const executeReadonly = process.argv.includes('--execute-readonly');
  if (!provider) {
    console.error('Select exactly one provider with --provider=asaas|mercadopago|meta|evolution|google-calendar|gemini.');
    process.exit(1);
  }

  const sandboxFile = path.resolve(process.cwd(), '.env.sandbox.local');
  if (!fs.existsSync(sandboxFile)) {
    console.error('.env.sandbox.local is absent. Copy .env.sandbox.example and add only dedicated test credentials.');
    process.exit(1);
  }

  const parsed = dotenv.parse(fs.readFileSync(sandboxFile));
  const sandboxEnv = {
    ...parsed,
    NODE_ENV: process.env.NODE_ENV || parsed.NODE_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV || parsed.VERCEL_ENV,
  };
  const gate = buildSandboxProbe(provider, sandboxEnv);
  if (!gate.ready) {
    console.error(`Sandbox gate blocked ${provider}:`);
    gate.reasons.forEach((reason) => console.error(`- ${reason}`));
    process.exit(1);
  }

  console.log(`Sandbox configuration accepted for ${provider}.`);
  console.log(`Boundary: ${gate.probe.method} only, host ${gate.probe.expectedHost}, redirects disabled, response capped.`);
  if (!executeReadonly) {
    console.log('Dry-run only: no network call was made. Add --execute-readonly after reviewing this gate.');
    process.exit(0);
  }

  const result = await executeSandboxProbe(gate.probe);
  if (result.status === 'passed') {
    console.log(`PASS ${provider}: ${result.evidence}. Evidence level: provider-sandbox-readonly.`);
    process.exit(0);
  }

  console.error(`FAIL ${provider}: ${result.reason || 'sandbox contract rejected'}.`);
  process.exit(1);
}

main().catch(() => {
  console.error('Sandbox runner failed without exposing credentials or response bodies.');
  process.exit(1);
});
