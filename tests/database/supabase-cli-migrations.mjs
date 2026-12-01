import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import { inspectMigrationInventory } from '../../scripts/migration-inventory.mjs';
import networkGuard from '../../scripts/test-network-guard.cjs';
import {
  applyMigrations,
  bootstrapSupabaseDatabase,
  readApplicationCatalog,
} from './disposable-postgres.mjs';

const TEST_PREFIX = 'zelo-supabase-cli-pg-';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MIGRATIONS_DIR = path.join(ROOT, 'supabase', 'migrations');
const CLI_ENTRYPOINT = path.join(ROOT, 'node_modules', 'supabase', 'dist', 'supabase.js');
function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      assert(address && typeof address === 'object');
      server.close(error => error ? reject(error) : resolve(address.port));
    });
  });
}

function runCli(args, workdir = ROOT) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI_ENTRYPOINT, ...args], {
      cwd: ROOT,
      env: { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1' },
      shell: false,
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.once('error', reject);
    child.once('close', code => resolve({ code, stdout, stderr, workdir }));
  });
}

function migrationUpArgs(databaseUrl, workdir) {
  return [
    'migration',
    'up',
    '--db-url',
    databaseUrl,
    '--include-all',
    '--workdir',
    workdir,
  ];
}

async function readMigrationHistory(client) {
  const exists = await client.query(`
    SELECT to_regclass('supabase_migrations.schema_migrations') IS NOT NULL AS present
  `);
  if (!exists.rows[0].present) return [];
  return (await client.query(`
    SELECT version, name
    FROM supabase_migrations.schema_migrations
    ORDER BY version, name
  `)).rows;
}

async function createBaselineWorkdir(parentDirectory, inventory) {
  const baselineConfig = inventory.manifest.controlledBaseline;
  assert(baselineConfig, 'controlled baseline candidate must be configured in the preservation manifest');
  const workdir = path.join(parentDirectory, 'baseline-workdir');
  const migrationDirectory = path.join(workdir, 'supabase', 'migrations');
  await mkdir(migrationDirectory, { recursive: true });
  await writeFile(
    path.join(workdir, 'supabase', 'config.toml'),
    'project_id = "zelo-cli-baseline-verification"\n',
    'utf8',
  );

  const sections = [];
  for (const file of inventory.files) {
    const sql = await readFile(path.join(MIGRATIONS_DIR, file.name), 'utf8');
    sections.push(`-- BEGIN preserved legacy file: ${file.name}\n${sql.trimEnd()}\n-- END preserved legacy file: ${file.name}`);
  }
  const baselinePath = path.join(
    migrationDirectory,
    `${baselineConfig.version}_${baselineConfig.name}.sql`,
  );
  await writeFile(baselinePath, `${sections.join('\n\n')}\n`, 'utf8');
  return workdir;
}

async function connectDatabase(postgres, name, createRoles) {
  await postgres.createDatabase(name);
  const client = postgres.getPgClient(name, '127.0.0.1');
  await client.connect();
  await bootstrapSupabaseDatabase(client, { createRoles });
  return client;
}

async function main() {
  const inventory = await inspectMigrationInventory();
  assert.equal(inventory.manifestMatches, true, 'legacy migration bytes must match the preservation manifest');
  assert.equal(inventory.files.length, 17, '15 preserved migrations plus additive provisioning and instagram inbound candidates');
  assert(inventory.files.some(file => file.name === '20260915180000_first_company_provisioning.sql'));
  assert.equal(inventory.nonNumericNames.length, 4);
  assert.equal(inventory.duplicateVersions.some(group => group.version === '20260820'), true);
  assert.equal(inventory.controlledBaselineConfigured, true);
  const baselineConfig = inventory.manifest.controlledBaseline;
  assert(baselineConfig);

  const directory = await mkdtemp(path.join(os.tmpdir(), TEST_PREFIX));
  const databaseDirectory = path.join(directory, 'postgres');
  const port = await getAvailablePort();
  networkGuard.allowLoopbackPort(port);
  const password = 'zelo-local-disposable-only';
  const postgres = new EmbeddedPostgres({
    databaseDir: databaseDirectory,
    user: 'postgres',
    password,
    port,
    persistent: false,
    postgresFlags: ['-c', 'listen_addresses=127.0.0.1'],
    onLog: () => {},
    onError: () => {},
  });

  const clients = [];
  try {
    await postgres.initialise();
    await postgres.start();

    const legacyCli = await connectDatabase(postgres, 'zelo_legacy_cli', true);
    clients.push(legacyCli);
    const runner = await connectDatabase(postgres, 'zelo_legacy_runner', false);
    clients.push(runner);
    const baseline = await connectDatabase(postgres, 'zelo_cli_baseline', false);
    clients.push(baseline);

    const urlFor = name => `postgresql://postgres:${password}@127.0.0.1:${port}/${name}?sslmode=disable`;

    const versionResult = await runCli(['--version']);
    assert.equal(versionResult.code, 0);
    assert.equal(versionResult.stdout.trim(), inventory.manifest.supabaseCliVersion);

    const legacyResult = await runCli(migrationUpArgs(urlFor('zelo_legacy_cli'), ROOT));
    assert.equal(legacyResult.code, 1, 'the preserved folder must remain blocked as a direct Supabase migration pipeline');
    const legacyOutput = `${legacyResult.stderr}\n${legacyResult.stdout}`;
    assert.match(legacyOutput, /duplicate key value violates unique constraint "schema_migrations_pkey"/i);
    assert.match(legacyOutput, /Key \(version\)=\(20260820\) already exists/i);
    for (const name of inventory.nonNumericNames) {
      assert.match(legacyResult.stderr, new RegExp(`Skipping migration ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
    }
    assert.deepEqual(await readMigrationHistory(legacyCli), [
      { version: '20260801', name: 'initial_schema_baseline' },
      { version: '20260807', name: 'growth_engine_schema' },
      { version: '20260808', name: 'fix_pacing_history_rls_and_indexes' },
      { version: '20260820', name: 'agent_action_and_memory_quarantine' },
    ]);

    await applyMigrations(runner);
    const runnerCatalog = await readApplicationCatalog(runner);

    const baselineWorkdir = await createBaselineWorkdir(directory, inventory);
    const first = await runCli(migrationUpArgs(urlFor('zelo_cli_baseline'), baselineWorkdir), baselineWorkdir);
    assert.equal(first.code, 0, `controlled baseline first apply failed:\n${first.stderr}\n${first.stdout}`);
    assert.match(first.stderr, new RegExp(`Applying migration ${baselineConfig.version}_${baselineConfig.name}\\.sql`));

    const second = await runCli(migrationUpArgs(urlFor('zelo_cli_baseline'), baselineWorkdir), baselineWorkdir);
    assert.equal(second.code, 0, `controlled baseline second apply failed:\n${second.stderr}\n${second.stdout}`);
    assert.match(`${second.stderr}\n${second.stdout}`, /database is up to date/i);
    assert.deepEqual(await readMigrationHistory(baseline), [
      { version: baselineConfig.version, name: baselineConfig.name },
    ]);

    const baselineCatalog = await readApplicationCatalog(baseline);
    assert.deepEqual(
      baselineCatalog,
      runnerCatalog,
      'Supabase CLI controlled baseline must match the legacy lexical runner across all catalog surfaces',
    );

    console.log(`[supabase-cli] PASS: CLI ${inventory.manifest.supabaseCliVersion} reproduced the direct legacy-folder failure on an isolated loopback PostgreSQL database.`);
    console.log('[supabase-cli] PASS: four nonnumeric files were skipped and duplicate version 20260820 was rejected by the real migration ledger.');
    console.log(`[supabase-cli] PASS: controlled baseline ${baselineConfig.version} applied once to an empty database; the second run had no pending migrations.`);
    console.log('[supabase-cli] PASS: controlled baseline and lexical runner catalogs match across tables/RLS, columns, constraints, indexes, policies, table grants, column grants, triggers, private functions and provisioning RPC definition/privileges.');
    console.log('[supabase-cli] LIMITATION: the baseline is generated only in a disposable workdir; remote applied history remains unknown and no link, reset, repair, push or remote SQL was executed.');
  } finally {
    await Promise.allSettled(clients.map(client => client.end()));
    await postgres.stop().catch(() => {});
    const resolvedDirectory = path.resolve(directory);
    const resolvedTemp = path.resolve(os.tmpdir());
    assert.equal(path.basename(resolvedDirectory).startsWith(TEST_PREFIX), true);
    assert.equal(resolvedDirectory.startsWith(`${resolvedTemp}${path.sep}`), true);
    await rm(resolvedDirectory, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(`[supabase-cli] FAIL: ${error instanceof Error ? error.stack : String(error)}`);
  process.exit(1);
});
