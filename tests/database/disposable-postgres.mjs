import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import networkGuard from '../../scripts/test-network-guard.cjs';
import { inspectMigrationInventory } from '../../scripts/migration-inventory.mjs';
import { testCompanyProvisioning } from './company-provisioning.mjs';

const TEST_PREFIX = 'zelo-disposable-pg-';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MIGRATIONS_DIR = path.join(ROOT, 'supabase', 'migrations');

const IDS = Object.freeze({
  clientA: '10000000-0000-4000-8000-000000000001',
  clientB: '10000000-0000-4000-8000-000000000002',
  ownerA: '20000000-0000-4000-8000-000000000001',
  ownerB: '20000000-0000-4000-8000-000000000002',
  browserAdmin: '20000000-0000-4000-8000-000000000003',
});

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      assert(address && typeof address === 'object' && address.address === '127.0.0.1');
      server.close(error => error ? reject(error) : resolve(address.port));
    });
  });
}

async function removeDisposableDirectory(directory) {
  const resolvedDirectory = path.resolve(directory);
  const resolvedTemp = path.resolve(os.tmpdir());
  assert.equal(path.basename(resolvedDirectory).startsWith(TEST_PREFIX), true);
  assert.equal(resolvedDirectory.startsWith(`${resolvedTemp}${path.sep}`), true);
  await rm(resolvedDirectory, { recursive: true, force: true });
}

export async function bootstrapSupabaseDatabase(client, { createRoles = true } = {}) {
  if (createRoles) {
    await client.query(`
    CREATE ROLE anon NOLOGIN;
    CREATE ROLE authenticated NOLOGIN;
    CREATE ROLE service_role NOLOGIN BYPASSRLS;
    `);
  }

  await client.query(`
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (
      id UUID PRIMARY KEY,
      email TEXT,
      raw_user_meta_data JSONB NOT NULL DEFAULT '{}'::jsonb
    );

    CREATE OR REPLACE FUNCTION auth.uid()
    RETURNS UUID
    LANGUAGE sql
    STABLE
    AS $$
      SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;

    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO anon, authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      GRANT ALL ON TABLES TO service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      GRANT USAGE, SELECT ON SEQUENCES TO anon, authenticated, service_role;
  `);
}

async function replaySchemaSnapshot(postgres) {
  const databaseName = 'zelo_schema_snapshot';
  await postgres.createDatabase(databaseName);
  const snapshot = postgres.getPgClient(databaseName, '127.0.0.1');
  await snapshot.connect();
  try {
    await bootstrapSupabaseDatabase(snapshot, { createRoles: false });
    const sql = await readFile(path.join(ROOT, 'schema.sql'), 'utf8');
    await snapshot.query('BEGIN');
    try {
      await snapshot.query(sql);
      await snapshot.query('COMMIT');
    } catch (error) {
      await snapshot.query('ROLLBACK');
      throw error;
    }
    await testCatalogHardening(snapshot);
    return await readApplicationCatalog(snapshot);
  } finally {
    await snapshot.end();
  }
}

export async function readApplicationCatalog(client) {
  const queries = {
    provisioningFunction: `
      SELECT pg_get_functiondef(p.oid) AS definition, p.proconfig, p.proacl::text AS privileges
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = 'provision_first_company'
    `,
    tablesAndRls: `
      SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS rls_forced
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
      ORDER BY c.relname
    `,
    columns: `
      SELECT table_name, column_name, data_type, udt_name, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
      ORDER BY table_name, column_name
    `,
    constraints: `
      SELECT relation.relname AS table_name, constraint_record.conname AS constraint_name,
             constraint_record.contype AS constraint_type,
             pg_get_constraintdef(constraint_record.oid, true) AS definition
      FROM pg_constraint constraint_record
      JOIN pg_class relation ON relation.oid = constraint_record.conrelid
      JOIN pg_namespace namespace_record ON namespace_record.oid = relation.relnamespace
      WHERE namespace_record.nspname = 'public'
      ORDER BY relation.relname, constraint_record.conname
    `,
    indexes: `
      SELECT tablename AS table_name, indexname AS index_name, indexdef AS definition
      FROM pg_indexes
      WHERE schemaname = 'public'
      ORDER BY tablename, indexname
    `,
    policies: `
      SELECT tablename AS table_name, policyname AS policy_name, permissive, roles, cmd, qual, with_check
      FROM pg_policies
      WHERE schemaname = 'public'
      ORDER BY tablename, policyname
    `,
    tablePrivileges: `
      SELECT table_name, grantee, privilege_type, is_grantable
      FROM information_schema.table_privileges
      WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'service_role')
      ORDER BY table_name, grantee, privilege_type
    `,
    columnPrivileges: `
      SELECT table_name, column_name, grantee, privilege_type, is_grantable
      FROM information_schema.column_privileges
      WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'service_role')
      ORDER BY table_name, column_name, grantee, privilege_type
    `,
    triggers: `
      SELECT relation.relname AS table_name, trigger_record.tgname AS trigger_name,
             pg_get_triggerdef(trigger_record.oid, true) AS definition
      FROM pg_trigger trigger_record
      JOIN pg_class relation ON relation.oid = trigger_record.tgrelid
      JOIN pg_namespace namespace_record ON namespace_record.oid = relation.relnamespace
      WHERE namespace_record.nspname IN ('public', 'auth') AND NOT trigger_record.tgisinternal
      ORDER BY namespace_record.nspname, relation.relname, trigger_record.tgname
    `,
    privateFunctions: `
      SELECT procedure_record.proname AS function_name,
             pg_get_function_identity_arguments(procedure_record.oid) AS arguments,
             language_record.lanname AS language,
             procedure_record.prosecdef AS security_definer,
             procedure_record.provolatile AS volatility
      FROM pg_proc procedure_record
      JOIN pg_namespace namespace_record ON namespace_record.oid = procedure_record.pronamespace
      JOIN pg_language language_record ON language_record.oid = procedure_record.prolang
      WHERE namespace_record.nspname = 'private'
      ORDER BY procedure_record.proname, arguments
    `,
  };

  const catalog = {};
  for (const [name, query] of Object.entries(queries)) {
    let rows = (await client.query(query)).rows;
    if (name === 'policies') {
      rows = rows.map(({ policy_name: _policyName, ...policy }) => policy);
      const uniquePolicies = new Map(rows.map(policy => [JSON.stringify(policy), policy]));
      rows = [...uniquePolicies.values()].sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right), 'en'));
    }
    catalog[name] = rows;
  }
  return catalog;
}

export async function applyMigrations(client) {
  const inventory = await inspectMigrationInventory();
  assert.equal(inventory.manifestMatches, true, 'legacy migration files must match the preservation manifest');
  const files = (await readdir(MIGRATIONS_DIR))
    .filter(file => file.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b, 'en'));
  assert.deepEqual(files, inventory.files.map(file => file.name));

  for (const file of files) {
    const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`Migration replay failed at ${file}: ${detail}`);
    }
  }

  return inventory;
}

async function seedTenantMatrix(client) {
  await client.query(
    `INSERT INTO public.clients (id, name, slug, gateway_api_key)
     VALUES ($1, 'Tenant A', 'tenant-a', 'sandbox-secret-a'),
            ($2, 'Tenant B', 'tenant-b', 'sandbox-secret-b')`,
    [IDS.clientA, IDS.clientB],
  );
  await client.query(
    `INSERT INTO auth.users (id, email)
     VALUES ($1, 'owner-a@example.invalid'),
            ($2, 'owner-b@example.invalid'),
            ($3, 'admin@example.invalid')`,
    [IDS.ownerA, IDS.ownerB, IDS.browserAdmin],
  );
  await client.query(
    `UPDATE public.user_profiles
     SET client_id = CASE id
       WHEN $1::uuid THEN $4::uuid
       WHEN $2::uuid THEN $5::uuid
       WHEN $3::uuid THEN $4::uuid
     END,
     role = CASE WHEN id = $3::uuid THEN 'admin' ELSE 'user' END
     WHERE id IN ($1::uuid, $2::uuid, $3::uuid)`,
    [IDS.ownerA, IDS.ownerB, IDS.browserAdmin, IDS.clientA, IDS.clientB],
  );

  await client.query(
    `INSERT INTO public.calendar_events (client_id, lead_name, start_time, end_time)
     VALUES ($1, 'Lead A', now() + interval '1 day', now() + interval '1 day 1 hour'),
            ($2, 'Lead B', now() + interval '2 days', now() + interval '2 days 1 hour')`,
    [IDS.clientA, IDS.clientB],
  );
  await client.query(
    `INSERT INTO public.failed_webhooks_dlq (client_id, channel, payload, severity)
     VALUES ($1, 'whatsapp', '{}'::jsonb, 'P1'),
            ($2, 'whatsapp', '{}'::jsonb, 'P1'),
            (NULL, 'system', '{}'::jsonb, 'P0')`,
    [IDS.clientA, IDS.clientB],
  );
  await client.query(
    `INSERT INTO public.memory_review_queue
       (client_id, candidate_type, source, content, candidate_hash)
     VALUES ($1, 'faq', 'sandbox', '{}'::jsonb, 'candidate-a'),
            ($2, 'faq', 'sandbox', '{}'::jsonb, 'candidate-b')`,
    [IDS.clientA, IDS.clientB],
  );
  await client.query(
    `INSERT INTO public.inbound_webhook_events (provider, client_id, event_key)
     VALUES ('evolution', $1, 'evt-a'), ('evolution', $2, 'evt-b')`,
    [IDS.clientA, IDS.clientB],
  );
}

async function connectAs(postgres, role, userId = null) {
  const client = postgres.getPgClient();
  await client.connect();
  await client.query(`SET ROLE ${role}`);
  if (userId) {
    await client.query(`SELECT set_config('request.jwt.claim.sub', $1, false)`, [userId]);
  }
  return client;
}

async function expectPostgresError(operation, expectedCode, label) {
  try {
    await operation();
  } catch (error) {
    assert.equal(error?.code, expectedCode, `${label}: unexpected PostgreSQL error ${error?.code}`);
    return;
  }
  assert.fail(`${label}: operation unexpectedly succeeded`);
}

async function testRlsMatrix(postgres) {
  const anon = await connectAs(postgres, 'anon');
  const ownerA = await connectAs(postgres, 'authenticated', IDS.ownerA);
  const ownerB = await connectAs(postgres, 'authenticated', IDS.ownerB);
  const browserAdmin = await connectAs(postgres, 'authenticated', IDS.browserAdmin);
  const service = await connectAs(postgres, 'service_role');

  try {
    await expectPostgresError(
      () => anon.query('SELECT id FROM public.clients'),
      '42501',
      'anonymous client access',
    );

    const ownerAClients = await ownerA.query('SELECT id FROM public.clients ORDER BY id');
    assert.deepEqual(ownerAClients.rows.map(row => row.id), [IDS.clientA]);
    const ownerBCalendar = await ownerB.query('SELECT client_id FROM public.calendar_events ORDER BY client_id');
    assert.deepEqual(ownerBCalendar.rows.map(row => row.client_id), [IDS.clientB]);
    const crossTenant = await ownerA.query('SELECT id FROM public.calendar_events WHERE client_id = $1', [IDS.clientB]);
    assert.equal(crossTenant.rowCount, 0);
    const missingObject = await ownerA.query(
      `SELECT id FROM public.calendar_events WHERE id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'`,
    );
    assert.equal(missingObject.rowCount, 0);

    const browserAdminRows = await browserAdmin.query('SELECT id FROM public.clients ORDER BY id');
    assert.deepEqual(browserAdminRows.rows.map(row => row.id), [IDS.clientA]);
    await expectPostgresError(
      () => ownerA.query('SELECT gateway_api_key FROM public.clients'),
      '42501',
      'browser secret-column access',
    );
    await expectPostgresError(
      () => ownerA.query(`UPDATE public.clients SET active_tier = 'premium' WHERE id = $1`, [IDS.clientA]),
      '42501',
      'browser tier escalation',
    );
    const allowedUpdate = await ownerA.query(
      `UPDATE public.clients SET name = 'Tenant A Updated' WHERE id = $1 RETURNING id`,
      [IDS.clientA],
    );
    assert.equal(allowedUpdate.rowCount, 1);

    const ownerDlq = await ownerA.query('SELECT client_id FROM public.failed_webhooks_dlq ORDER BY client_id NULLS LAST');
    assert.deepEqual(ownerDlq.rows.map(row => row.client_id), [IDS.clientA]);
    const ownerMemory = await ownerA.query('SELECT client_id FROM public.memory_review_queue ORDER BY client_id');
    assert.deepEqual(ownerMemory.rows.map(row => row.client_id), [IDS.clientA]);
    const forbiddenMemoryUpdate = await ownerA.query(
      `UPDATE public.memory_review_queue SET status = 'approved' WHERE client_id = $1`,
      [IDS.clientA],
    );
    assert.equal(forbiddenMemoryUpdate.rowCount, 0);
    await expectPostgresError(
      () => ownerA.query('SELECT event_key FROM public.inbound_webhook_events'),
      '42501',
      'browser inbound-ledger access',
    );

    const serviceClients = await service.query('SELECT id FROM public.clients ORDER BY id');
    assert.deepEqual(serviceClients.rows.map(row => row.id), [IDS.clientA, IDS.clientB]);
    const serviceDlq = await service.query('SELECT client_id FROM public.failed_webhooks_dlq ORDER BY client_id NULLS LAST');
    assert.equal(serviceDlq.rowCount, 3);

    await expectPostgresError(
      () => ownerA.query(
        `INSERT INTO public.calendar_events (client_id, lead_name, start_time, end_time)
         VALUES ($1, 'Cross tenant', now(), now() + interval '1 hour')`,
        [IDS.clientB],
      ),
      '42501',
      'cross-tenant insert',
    );
  } finally {
    await Promise.all([anon.end(), ownerA.end(), ownerB.end(), browserAdmin.end(), service.end()]);
  }
}

async function waitForLock(observer, applicationName) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const result = await observer.query(
      `SELECT wait_event_type
       FROM pg_stat_activity
       WHERE application_name = $1 AND wait_event_type = 'Lock'`,
      [applicationName],
    );
    if (result.rowCount === 1) return;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  assert.fail(`Concurrent contender ${applicationName} never waited on a PostgreSQL lock`);
}

async function testUniqueRace(postgres, { label, insertSql, firstParams, secondParams }) {
  const first = postgres.getPgClient();
  const second = postgres.getPgClient();
  const observer = postgres.getPgClient();
  const applicationName = `zelo-${label}-contender`;
  await Promise.all([first.connect(), second.connect(), observer.connect()]);

  try {
    await first.query('BEGIN');
    await second.query('BEGIN');
    await second.query(`SET application_name = '${applicationName}'`);
    await first.query(insertSql, firstParams);
    const contender = second.query(insertSql, secondParams);
    await waitForLock(observer, applicationName);
    await first.query('COMMIT');
    await expectPostgresError(() => contender, '23505', `${label} duplicate race`);
    await second.query('ROLLBACK');
  } finally {
    await Promise.allSettled([
      first.query('ROLLBACK'),
      second.query('ROLLBACK'),
    ]);
    await Promise.all([first.end(), second.end(), observer.end()]);
  }
}

async function testConcurrency(postgres) {
  await testUniqueRace(postgres, {
    label: 'payment-event',
    insertSql: `INSERT INTO public.payment_webhook_events
      (provider, event_key, resource_id, client_id, request_id)
      VALUES ('mercadopago', $1, $2, $3, $4)`,
    firstParams: ['race-payment', 'resource-1', IDS.clientA, 'request-1'],
    secondParams: ['race-payment', 'resource-1', IDS.clientB, 'request-2'],
  });

  await testUniqueRace(postgres, {
    label: 'agent-action',
    insertSql: `INSERT INTO public.agent_action_effects
      (client_id, action_key, action_type)
      VALUES ($1, $2, 'create_booking')`,
    firstParams: [IDS.clientA, 'race-booking'],
    secondParams: [IDS.clientA, 'race-booking'],
  });
}

async function testConstraints(admin) {
  await expectPostgresError(
    () => admin.query(
      `INSERT INTO public.landing_pages
        (client_id, headline, subheadline, cta_destination, is_published, claim_review_status)
       VALUES ($1, 'Claim', 'Unreviewed', 'https://example.invalid', true, 'pending')`,
      [IDS.clientA],
    ),
    '23514',
    'unreviewed public claim',
  );

  await expectPostgresError(
    () => admin.query(
      `INSERT INTO public.privacy_requests
        (client_id, request_key, request_type, status)
       VALUES ($1, 'bad-type', 'delete_everything', 'processing')`,
      [IDS.clientA],
    ),
    '23514',
    'unsupported privacy request type',
  );
}

async function testCatalogHardening(admin) {
  const unprotected = await admin.query(`
    SELECT relname
    FROM pg_class
    JOIN pg_namespace ON pg_namespace.oid = pg_class.relnamespace
    WHERE pg_namespace.nspname = 'public'
      AND pg_class.relkind = 'r'
      AND NOT pg_class.relrowsecurity
    ORDER BY relname
  `);
  assert.deepEqual(unprotected.rows, [], 'every public application table must have RLS enabled');

  const broadPolicies = await admin.query(`
    SELECT tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        COALESCE(qual, '') ILIKE '%client_id IS NULL%'
        OR COALESCE(with_check, '') ILIKE '%client_id IS NULL%'
        OR policyname ILIKE '%admin%'
        OR COALESCE(qual, '') ILIKE '%is_admin%'
        OR COALESCE(with_check, '') ILIKE '%is_admin%'
      )
    ORDER BY tablename, policyname
  `);
  assert.deepEqual(broadPolicies.rows, [], 'browser policies must not expose global or admin bypasses');

  const secretPrivilege = await admin.query(`
    SELECT privilege_type
    FROM information_schema.column_privileges
    WHERE table_schema = 'public'
      AND table_name = 'clients'
      AND column_name = 'gateway_api_key'
      AND grantee IN ('anon', 'authenticated')
  `);
  assert.deepEqual(secretPrivilege.rows, [], 'browser roles must not have provider-secret column privileges');

  const uniqueLedgers = await admin.query(`
    SELECT DISTINCT table_name
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND constraint_type = 'UNIQUE'
      AND table_name = ANY($1::text[])
    ORDER BY table_name
  `, [[
    'agent_action_effects',
    'inbound_webhook_events',
    'memory_review_queue',
    'outbound_delivery_effects',
    'payment_webhook_events',
    'privacy_requests',
  ]]);
  assert.deepEqual(uniqueLedgers.rows.map(row => row.table_name), [
    'agent_action_effects',
    'inbound_webhook_events',
    'memory_review_queue',
    'outbound_delivery_effects',
    'payment_webhook_events',
    'privacy_requests',
  ]);

  const catalogTables = await admin.query(`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `);
  const snapshotSql = await readFile(path.join(ROOT, 'schema.sql'), 'utf8');
  const snapshotTables = [...snapshotSql.matchAll(/CREATE TABLE IF NOT EXISTS (?:public\.)?([a-z_]+)/gi)]
    .map(match => match[1])
    .sort();
  assert.deepEqual(
    snapshotTables,
    catalogTables.rows.map(row => row.tablename),
    'schema.sql table inventory must match the canonical migration replay',
  );
}

async function main() {
  const directory = await mkdtemp(path.join(os.tmpdir(), TEST_PREFIX));
  const port = await getAvailablePort();
  networkGuard.allowLoopbackPort(port);
  const postgres = new EmbeddedPostgres({
    databaseDir: directory,
    user: 'postgres',
    password: 'zelo-local-disposable-only',
    port,
    persistent: false,
    postgresFlags: ['-c', 'listen_addresses=127.0.0.1'],
    onLog: () => {},
    onError: () => {},
  });

  let admin;
  try {
    await postgres.initialise();
    await postgres.start();
    console.log('[db-disposable] Started owned PostgreSQL; checking migrations and security.');
    admin = postgres.getPgClient();
    await admin.connect();
    const endpoint = await admin.query(`SELECT inet_server_addr()::text AS address, current_setting('server_version') AS version`);
    assert.equal(endpoint.rows[0].address, '127.0.0.1/32');

    await bootstrapSupabaseDatabase(admin);
    const migrationInventory = await applyMigrations(admin);
    await seedTenantMatrix(admin);
    await testRlsMatrix(postgres);
    await testConcurrency(postgres);
    await testConstraints(admin);
    console.log('[db-disposable] Legacy checks passed; testing first-company transaction.');
    await testCompanyProvisioning(postgres, admin);
    await testCatalogHardening(admin);
    const legacyCatalog = await readApplicationCatalog(admin);
    const snapshotCatalog = await replaySchemaSnapshot(postgres);
    assert.deepEqual(
      snapshotCatalog,
      legacyCatalog,
      'schema.sql must match the legacy replay for columns, constraints, RLS, policies, indexes, grants, triggers and private functions',
    );

    console.log(`[db-disposable] PASS: PostgreSQL ${endpoint.rows[0].version} on loopback only.`);
    console.log(`[db-disposable] PASS: ${migrationInventory.files.length} SQL files (preserved legacy plus additive candidates) replayed lexically from an empty application schema.`);
    console.log('[db-disposable] PASS: anonymous, A->A, A->B, browser-admin, service-role and global-row RLS matrix.');
    console.log('[db-disposable] PASS: real lock contention and unique-ledger rejection for payment and agent actions.');
    console.log('[db-disposable] PASS: RLS/catalog/column-grant hardening and schema snapshot inventory.');
    console.log(`[db-disposable] PASS: schema.sql independently replayed and matched the catalog across ${Object.keys(legacyCatalog).length} semantic surfaces, including the provisioning RPC definition/privileges.`);
    console.log(`[db-disposable] LIMITATION: this runner has no migration ledger; ${migrationInventory.nonNumericNames.length} filenames are nonnumeric and version ${migrationInventory.duplicateVersions[0]?.version ?? '<none>'} is duplicated.`);
    console.log('[db-disposable] Evidence: integration-local/security-local on disposable native PostgreSQL; not a Supabase CLI pipeline, Supabase Auth/API, staging or production.');
  } finally {
    if (admin) await admin.end().catch(() => {});
    await postgres.stop().catch(() => {});
    await removeDisposableDirectory(directory);
  }
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : null;
if (invokedPath === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[db-disposable] FAIL: ${message}`);
    process.exit(1);
  });
}
