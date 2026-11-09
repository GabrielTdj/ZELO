import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_MIGRATIONS_DIR = path.join(ROOT, 'supabase', 'migrations');
const DEFAULT_MANIFEST_PATH = path.join(ROOT, 'supabase', 'migration-history-manifest.json');
const DEFAULT_SNAPSHOT_PATH = path.join(ROOT, 'schema.sql');
const NUMERIC_MIGRATION = /^(\d+)_([^/]+)\.sql$/;
const GENERATED_TIMESTAMP_MIGRATION = /^\d{14}_[a-z0-9][a-z0-9_-]*\.sql$/;
const MIGRATION_VERSION = /^\d{14}$/;
const MIGRATION_NAME = /^[a-z0-9][a-z0-9_-]*$/;
const CONFIRMED_APPLICATION_STATES = new Set(['confirmed-none-applied', 'confirmed-reconciled']);

async function sha256(filePath) {
  const contents = await readFile(filePath);
  return createHash('sha256').update(contents).digest('hex').toUpperCase();
}

export async function inspectMigrationInventory({
  migrationsDir = DEFAULT_MIGRATIONS_DIR,
  manifestPath = DEFAULT_MANIFEST_PATH,
  snapshotPath = DEFAULT_SNAPSHOT_PATH,
} = {}) {
  const names = (await readdir(migrationsDir))
    .filter(name => name.endsWith('.sql'))
    .sort((left, right) => left.localeCompare(right, 'en'));
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const snapshotSha256 = await sha256(snapshotPath);
  const files = await Promise.all(names.map(async name => {
    const match = NUMERIC_MIGRATION.exec(name);
    return {
      name,
      sha256: await sha256(path.join(migrationsDir, name)),
      version: match?.[1] ?? null,
      generatedTimestampName: GENERATED_TIMESTAMP_MIGRATION.test(name),
    };
  }));

  const manifestFiles = Array.isArray(manifest.files) ? manifest.files : [];
  const controlledBaseline = manifest.supabaseCliVerification?.controlledBaseline;
  const controlledBaselineConfigured = typeof manifest.supabaseCliVerification?.version === 'string'
    && MIGRATION_VERSION.test(controlledBaseline?.version ?? '')
    && MIGRATION_NAME.test(controlledBaseline?.name ?? '')
    && controlledBaseline?.source === 'manifest-files-in-runner-order'
    && controlledBaseline?.deploymentStatus === 'disposable-candidate-only';
  const manifestByName = new Map(manifestFiles.map(file => [file.name, file.sha256]));
  const missingFromDisk = manifestFiles
    .filter(file => !names.includes(file.name))
    .map(file => file.name);
  const absentFromManifest = files
    .filter(file => !manifestByName.has(file.name))
    .map(file => file.name);
  const changedSinceManifest = files
    .filter(file => manifestByName.has(file.name) && manifestByName.get(file.name) !== file.sha256)
    .map(file => file.name);

  const versionGroups = new Map();
  for (const file of files) {
    if (!file.version) continue;
    const group = versionGroups.get(file.version) ?? [];
    group.push(file.name);
    versionGroups.set(file.version, group);
  }
  const duplicateVersions = [...versionGroups.entries()]
    .filter(([, group]) => group.length > 1)
    .map(([version, group]) => ({ version, files: group }));
  const nonNumericNames = files.filter(file => !file.version).map(file => file.name);
  const nonGeneratedTimestampNames = files
    .filter(file => file.version && !file.generatedTimestampName)
    .map(file => file.name);
  const snapshotMatches = manifest.snapshot?.name === 'schema.sql'
    && manifest.snapshot?.deploymentStatus === 'not-a-migration'
    && manifest.snapshot?.sha256 === snapshotSha256;
  const manifestFormatMatches = manifest.schemaVersion === 1 && manifest.runnerOrder === 'lexical-en';
  const manifestMatches = manifestFormatMatches
    && snapshotMatches
    && missingFromDisk.length === 0
    && absentFromManifest.length === 0
    && changedSinceManifest.length === 0;
  const applicationStateConfirmed = CONFIRMED_APPLICATION_STATES.has(manifest.applicationState);
  const supabaseGatePasses = manifestMatches
    && applicationStateConfirmed
    && nonNumericNames.length === 0
    && duplicateVersions.length === 0;

  return {
    manifest: {
      schemaVersion: manifest.schemaVersion,
      applicationState: manifest.applicationState,
      runnerOrder: manifest.runnerOrder,
      supabaseCliVersion: manifest.supabaseCliVerification?.version ?? null,
      controlledBaseline: controlledBaselineConfigured ? controlledBaseline : null,
      remoteObservation: manifest.remoteObservation ?? null,
      subsequentReadOnlyObservation: manifest.subsequentReadOnlyObservation ?? null,
      latestReadOnlyObservation: manifest.latestReadOnlyObservation ?? null,
    },
    files,
    manifestMatches,
    controlledBaselineConfigured,
    manifestFormatMatches,
    snapshotMatches,
    snapshotSha256,
    applicationStateConfirmed,
    missingFromDisk,
    absentFromManifest,
    changedSinceManifest,
    nonNumericNames,
    nonGeneratedTimestampNames,
    duplicateVersions,
    supabaseGatePasses,
  };
}

function printInventory(inventory) {
  console.log(`[migration-inventory] legacy runner order (${inventory.files.length} files):`);
  for (const [index, file] of inventory.files.entries()) {
    console.log(`  ${String(index + 1).padStart(2, '0')}. ${file.name} sha256=${file.sha256}`);
  }
  console.log(`[migration-inventory] manifest integrity: ${inventory.manifestMatches ? 'PASS' : 'FAIL'}`);
  console.log(`[migration-inventory] schema.sql snapshot integrity: ${inventory.snapshotMatches ? 'PASS' : 'FAIL'} sha256=${inventory.snapshotSha256}`);
  console.log(`[migration-inventory] recorded application state: ${inventory.manifest.applicationState}`);
  if (inventory.manifest.remoteObservation) {
    console.log(`[migration-inventory] historical observation date: ${inventory.manifest.remoteObservation.observedAt}`);
    console.log(`[migration-inventory] observed remote ledger: ${inventory.manifest.remoteObservation.migrationLedger}`);
    console.log(`[migration-inventory] observed remote schema: ${inventory.manifest.remoteObservation.publicTables?.length ?? 0} public tables; provenance ${inventory.manifest.remoteObservation.schemaProvenance}`);
    console.log(`[migration-inventory] observed remote backups: ${inventory.manifest.remoteObservation.scheduledBackups}`);
  }
  const subsequent = inventory.manifest.latestReadOnlyObservation ?? inventory.manifest.subsequentReadOnlyObservation;
  if (subsequent) {
    console.log(`[migration-inventory] subsequent read-only observation (${subsequent.observedAt}): ${subsequent.publicTableCount} public tables; ${subsequent.rlsEnabledTableCount} with RLS enabled; ledger ${subsequent.migrationLedger}`);
    console.log('[migration-inventory] dashboard observation does not reconcile individual migration files or promote the pipeline gate.');
  }
  console.log(`[migration-inventory] controlled CLI baseline candidate: ${inventory.controlledBaselineConfigured ? 'CONFIGURED' : 'INVALID'}`);
  console.log(`[migration-inventory] application state confirmed: ${inventory.applicationStateConfirmed ? 'YES' : 'NO'}`);
  console.log(`[migration-inventory] nonnumeric names: ${inventory.nonNumericNames.length}`);
  for (const name of inventory.nonNumericNames) console.log(`  - ${name}`);
  console.log(`[migration-inventory] duplicate numeric versions: ${inventory.duplicateVersions.length}`);
  for (const duplicate of inventory.duplicateVersions) {
    console.log(`  - ${duplicate.version}: ${duplicate.files.join(', ')}`);
  }
  console.log(`[migration-inventory] numeric names outside generated YYYYMMDDHHMMSS convention: ${inventory.nonGeneratedTimestampNames.length}`);
  console.log(`[migration-inventory] Supabase pipeline gate: ${inventory.supabaseGatePasses ? 'PASS' : 'BLOCKED'}`);
}

async function main() {
  const inventory = await inspectMigrationInventory();
  printInventory(inventory);
  if (!inventory.manifestMatches) {
    console.error('[migration-inventory] FAIL: legacy migration files changed without a reviewed manifest update.');
    process.exitCode = 1;
    return;
  }
  if (!inventory.supabaseGatePasses && !process.argv.includes('--allow-legacy')) {
    console.error('[migration-inventory] BLOCKED: do not use Supabase migration push/reset/list as proof until versions are unique and the applied history is confirmed.');
    process.exitCode = 2;
  }
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : null;
if (invokedPath === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(`[migration-inventory] FAIL: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
}
