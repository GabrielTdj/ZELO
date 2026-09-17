import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const rpc = (connection, { key = randomUUID(), name = 'Empresa de teste', slug = `empresa-${randomUUID()}`, accepted = true, terms = 'terms-2026-07-26-v1', privacy = 'privacy-2026-07-26-v1' } = {}) => connection.query(
  'SELECT * FROM public.provision_first_company($1, $2, $3, $4, $5, $6)',
  [key, name, slug, accepted, terms, privacy],
);

export async function testCompanyProvisioning(postgres, admin) {
  const connections = [];
  const connect = async (role, id) => {
    assert(['anon', 'authenticated', 'service_role'].includes(role));
    const client = postgres.getPgClient();
    await client.connect();
    connections.push(client);
    await client.query(`SET ROLE ${role}`);
    if (id) await client.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [id]);
    return client;
  };
  const account = async (role = 'admin') => {
    const id = randomUUID();
    await admin.query('INSERT INTO auth.users (id) VALUES ($1)', [id]);
    await admin.query('UPDATE public.user_profiles SET role = $2 WHERE id = $1', [id, role]);
    return { id, connection: await connect('authenticated', id) };
  };
  const denied = (operation, code) => assert.rejects(operation, error => error.code === code);
  const counts = async () => (await admin.query(`SELECT
    (SELECT count(*)::int FROM public.clients) AS companies,
    (SELECT count(*)::int FROM public.company_provisioning_requests) AS receipts`)).rows[0];

  try {
    const a = await account();
    const b = await account();
    const regular = await account('user');
    const anon = await connect('anon');
    const service = await connect('service_role', a.id);
    const missing = await connect('authenticated', randomUUID());
    const initial = await counts();
    for (const client of [anon, service, missing, regular.connection, await connect('authenticated')]) {
      await denied(() => rpc(client), '42501');
    }
    await denied(() => a.connection.query("INSERT INTO public.clients (name, slug) VALUES ('Forged', 'forged')"), '42501');
    for (const input of [{ accepted: false }, { accepted: null }, { terms: 'old' }, { privacy: null }, { name: ' ' }, { slug: 'bad/slug' }, { name: 'a'.repeat(121) }, { name: 'Name\nInjected' }, { key: null }]) {
      await denied(() => rpc(a.connection, input), '22023');
    }
    assert.deepEqual(await counts(), initial, 'denials must not create company or receipt');

    const input = { key: randomUUID(), name: 'Company A', slug: 'company-provision-a' };
    const created = (await rpc(a.connection, input)).rows[0];
    assert.equal(created.replayed, false);
    const company = (await admin.query('SELECT * FROM public.clients WHERE id = $1', [created.client_id])).rows[0];
    assert.equal(company.active_tier, 'pending');
    for (const flag of ['has_lp_addon', 'has_traffic_addon', 'has_whatsapp_bot', 'weekly_report_enabled']) assert.equal(company[flag], false);
    assert.deepEqual(company.financial_params, {});
    assert.equal(company.payment_gateway, 'none');
    assert.equal(company.gateway_api_key, null);
    const receipt = (await a.connection.query('SELECT * FROM public.company_provisioning_requests')).rows[0];
    const profile = (await admin.query('SELECT * FROM public.user_profiles WHERE id = $1', [a.id])).rows[0];
    assert.equal(receipt.actor_id, a.id);
    assert.equal(receipt.client_id, profile.client_id);
    assert.equal(receipt.accepted_at.toISOString(), profile.accepted_terms_at.toISOString());
    assert.equal(receipt.terms_version, profile.accepted_terms_version);
    assert.equal(receipt.privacy_version, 'privacy-2026-07-26-v1');
    assert.equal(profile.accepted_ip, null, 'never fabricate IP');
    assert.deepEqual((await rpc(a.connection, input)).rows, [{ ...created, replayed: true }]);
    for (const changed of [{ ...input, name: 'Altered' }, { ...input, key: randomUUID() }]) await denied(() => rpc(a.connection, changed), '23505');
    assert.equal((await b.connection.query('SELECT * FROM public.company_provisioning_requests WHERE request_id = $1', [input.key])).rowCount, 0);
    assert.equal((await b.connection.query('SELECT id FROM public.clients WHERE id = $1', [created.client_id])).rowCount, 0);
    assert.equal((await a.connection.query('SELECT * FROM public.company_provisioning_requests WHERE request_id = $1', [randomUUID()])).rowCount, 0);
    await denied(() => anon.query('SELECT * FROM public.company_provisioning_requests'), '42501');
    for (const sql of ['DELETE FROM public.company_provisioning_requests', "UPDATE public.company_provisioning_requests SET terms_version = 'forged'", `INSERT INTO public.company_provisioning_requests SELECT * FROM public.company_provisioning_requests`]) await denied(() => a.connection.query(sql), '42501');

    const afterSuccess = await counts();
    // Existing request key collides after the company INSERT. All writes must roll back.
    await denied(() => rpc(b.connection, { ...input, slug: 'must-rollback' }), '23505');
    await denied(() => rpc(b.connection, { ...input, key: randomUUID() }), '23505');
    assert.deepEqual(await counts(), afterSuccess);
    assert.equal((await admin.query('SELECT client_id FROM public.user_profiles WHERE id = $1', [b.id])).rows[0].client_id, null);

    // Hold a successful transaction open, prove the second request waits on its lock.
    const concurrent = await account();
    const second = await connect('authenticated', concurrent.id);
    const concurrentInput = { key: randomUUID(), slug: 'concurrent-first-company' };
    await concurrent.connection.query('BEGIN');
    const first = (await rpc(concurrent.connection, concurrentInput)).rows[0];
    const secondPid = (await second.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    const waiting = rpc(second, concurrentInput);
    let locked = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      locked = (await admin.query("SELECT wait_event_type = 'Lock' AS locked FROM pg_stat_activity WHERE pid = $1", [secondPid])).rows[0]?.locked;
      if (locked) break;
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.equal(locked, true, 'competing request must actually contend on the account lock');
    await concurrent.connection.query('COMMIT');
    assert.deepEqual((await waiting).rows, [{ ...first, replayed: true }]);

    const different = await account();
    const other = await connect('authenticated', different.id);
    const results = await Promise.allSettled([rpc(different.connection, { slug: 'concurrent-key-one' }), rpc(other, { slug: 'concurrent-key-two' })]);
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(results.find(result => result.status === 'rejected').reason.code, '23505');
    for (const table of ['landing_pages', 'payment_checkout_intents', 'outbound_delivery_effects']) {
      const effects = await admin.query(`SELECT count(*)::int AS count FROM public.${table} WHERE client_id = $1`, [created.client_id]);
      assert.equal(effects.rows[0].count, 0, `${table}: provisioning must not activate business effects`);
    }
    // Account deletion cascades only personal profile/receipt. Business data and
    // the other actor remain intact; a stale JWT's auth.uid grants no former access.
    const otherProfile = (await admin.query('SELECT * FROM public.user_profiles WHERE id = $1', [b.id])).rows;
    await admin.query('DELETE FROM auth.users WHERE id = $1', [a.id]);
    assert.equal((await admin.query('SELECT * FROM public.company_provisioning_requests WHERE actor_id = $1', [a.id])).rowCount, 0);
    assert.equal((await admin.query('SELECT * FROM public.user_profiles WHERE id = $1', [a.id])).rowCount, 0);
    assert.deepEqual((await admin.query('SELECT * FROM public.clients WHERE id = $1', [created.client_id])).rows, [company]);
    assert.deepEqual((await admin.query('SELECT * FROM public.user_profiles WHERE id = $1', [b.id])).rows, otherProfile);
    await denied(() => a.connection.query('SELECT * FROM public.clients WHERE id = $1', [created.client_id]), '42501');
    assert.equal((await a.connection.query('SELECT id FROM public.clients WHERE id = $1', [created.client_id])).rowCount, 0);
    assert.equal((await a.connection.query('SELECT * FROM public.company_provisioning_requests')).rowCount, 0);
    assert.equal((await admin.query('DELETE FROM auth.users WHERE id = $1', [a.id])).rowCount, 0, 'repeat is a no-op');
    await denied(() => rpc(a.connection), '42501');
    console.log('[db-provisioning] PASS: atomic company/profile/consent, pending entitlements, deny matrix, cross-tenant receipts, replay, rollback, same/different-key concurrency; deletion cascades profile/receipt, preserves company/other actor and denies stale actor.');
  } finally {
    // An assertion inside the lock test must not leave another connection hanging.
    for (const connection of connections) await connection.query('ROLLBACK').catch(() => {});
    await Promise.all(connections.map(connection => connection.end()));
  }
}
