
const {default:assert}=await import('node:assert/strict');
const {readFile,writeFile,mkdtemp,rm}=await import('node:fs/promises');
const {createHash}=await import('node:crypto');
const {default:net}=await import('node:net');
const {default:os}=await import('node:os');
const {default:path}=await import('node:path');
const {default:EmbeddedPostgres}=await import('./postgres17-local.mjs');
const {default:guard}=await import('../../../scripts/test-network-guard.cjs');
const {bootstrapSupabaseDatabase,applyMigrations,readApplicationCatalog}=await import('../../../tests/database/disposable-postgres.mjs');
const out=path.join(process.cwd(),'docs/handoffs/production-2026-09-10');
await rm(path.join(out,'local-verification.json'),{force:true});
const remote=JSON.parse(await readFile(path.join(out,'remote-catalog.json'),'utf8'));
const q=x=>'"'+x.replaceAll('"','""')+'"',lit=x=>"'"+x.replaceAll("'","''")+"'",fq=x=>'public.'+q(x);
const port=await new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
guard.allowLoopbackPort(port);
const directory=await mkdtemp(path.join(os.tmpdir(),'zelo-production-plan-'));
const pg=new EmbeddedPostgres({databaseDir:path.join(directory,'pg'),user:'postgres',password:'local-fixture-only',port,persistent:false,postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
const connections=[];
async function db(name,createRoles=false){await pg.createDatabase(name);const c=pg.getPgClient(name,'127.0.0.1');await c.connect();connections.push(c);await bootstrapSupabaseDatabase(c,{createRoles});return c;}
const catalogSql=`SELECT c.relname name,c.relrowsecurity rls,(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped) columns FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' ORDER BY c.relname`;
const constraintsSql=`SELECT c.relname AS "table",x.conname name,x.contype type,pg_get_constraintdef(x.oid) definition FROM pg_constraint x JOIN pg_class c ON c.oid=x.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' ORDER BY CASE x.contype WHEN 'p' THEN 0 WHEN 'u' THEN 1 WHEN 'f' THEN 3 ELSE 2 END,c.relname,x.conname`;
const functionsSql=`SELECT p.proname name,pg_get_functiondef(p.oid) definition FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='private' AND p.prokind='f' ORDER BY p.proname`;
const policySql=p=>`CREATE POLICY ${q(p.policyname)} ON ${fq(p.tablename)} AS ${p.permissive} FOR ${p.cmd} TO ${p.roles.map(q).join(', ')}${p.qual?' USING ('+p.qual+')':''}${p.with_check?' WITH CHECK ('+p.with_check+')':''};`;
const colSql=c=>`${q(c.name)} ${c.type}${c.default?' DEFAULT '+c.default:''}${c.not_null?' NOT NULL':''}`;
try {
 await pg.initialise();await pg.start();
 const target=await db('target',true);await applyMigrations(target);
 const tables=(await target.query(catalogSql)).rows,constraints=(await target.query(constraintsSql)).rows;
 const policies=(await target.query("SELECT *, roles::text[] AS roles FROM pg_policies WHERE schemaname='public' ORDER BY tablename,policyname")).rows;
 const functions=(await target.query(functionsSql)).rows;
 const indexes=(await target.query("SELECT * FROM pg_indexes WHERE schemaname='public' ORDER BY tablename,indexname")).rows;
 const targetCatalog=await readApplicationCatalog(target);
 await writeFile(path.join(out,'desired-catalog.json'),JSON.stringify(targetCatalog,null,2)+'\n');
 const oldTables=new Map(remote.tables.map(t=>[t.name,t]));
 const additions=[],changed=[],replacedConstraints=[];
 const sql=['-- REVIEW CANDIDATE ONLY. Target: <SUPABASE_PROD_PROJECT_REF>. No remote execution by this script.',
 '-- Derived from observed catalog and preserved migrations. No business row updates or deletes.',
 '-- Requires reviewed comparison, backup/recovery and data constraint compatibility.',
 'BEGIN;', "SET LOCAL lock_timeout = '5s';", "SET LOCAL statement_timeout = '60s';",
 "SELECT pg_advisory_xact_lock(hashtextextended('zelo-production-reconciliation-2026-09-09',0));",
 'CREATE SCHEMA IF NOT EXISTS private;','GRANT USAGE ON SCHEMA private TO authenticated, service_role;','REVOKE ALL ON SCHEMA private FROM anon;'];
 for(const t of tables){
  const old=oldTables.get(t.name);
  if(!old){sql.push(`CREATE TABLE IF NOT EXISTS ${fq(t.name)} (\n ${t.columns.map(colSql).join(',\n ')}\n);`);additions.push({table:t.name,kind:'table'});continue;}
  for(const c of t.columns){const before=old.columns.find(x=>x.name===c.name);if(!before){sql.push(`ALTER TABLE ${fq(t.name)} ADD COLUMN IF NOT EXISTS ${colSql(c)};`);additions.push({table:t.name,column:c.name,kind:'column'});}else{assert.equal(before.type,c.type,'type drift '+t.name+'.'+c.name);if(before.default!==c.default||before.not_null!==c.not_null)changed.push({table:t.name,column:c.name,before,after:c});}}
 }
 for(const fn of functions)sql.push(fn.definition.trimEnd()+';');
 sql.push('REVOKE EXECUTE ON FUNCTION private.handle_new_user(), private.restrict_client_update() FROM PUBLIC, anon, authenticated;');
 for(const c of constraints){
   const before=remote.constraints.find(x=>x.table===c.table&&x.name===c.name);
   if(before&&before.definition===c.definition)continue;
   if(before){sql.push(`ALTER TABLE ${fq(c.table)} DROP CONSTRAINT IF EXISTS ${q(c.name)};`);replacedConstraints.push({before,after:c});}
   sql.push(`DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid=${lit('public.'+c.table)}::regclass AND conname=${lit(c.name)}) THEN ALTER TABLE ${fq(c.table)} ADD CONSTRAINT ${q(c.name)} ${c.definition}; END IF; END $zelo$;`);
 }
 const extraConstraints=remote.constraints.filter(c=>!constraints.some(x=>x.table===c.table&&x.name===c.name));
 for(const extra of extraConstraints){
   assert.equal(extra.table+':'+extra.name,'chat_sessions:chat_sessions_client_id_lead_phone_key','unreviewed legacy constraint');
   assert(constraints.some(c=>c.table==='chat_sessions'&&c.definition==='UNIQUE (client_id, lead_phone, channel)'),'channel-aware unique must precede removal');
   sql.push('ALTER TABLE public.chat_sessions DROP CONSTRAINT IF EXISTS chat_sessions_client_id_lead_phone_key;');
 }
 for(const idx of indexes){
   if(constraints.some(c=>c.table===idx.tablename&&c.name===idx.indexname&&['p','u'].includes(c.type)))continue;
   const before=remote.indexes.find(x=>x.indexname===idx.indexname);
   if(before){assert.equal(before.indexdef,idx.indexdef,'index drift '+idx.indexname);continue;}
   sql.push(idx.indexdef.replace('INDEX ','INDEX IF NOT EXISTS ')+';');
 }
 const policyKeys=new Map([...remote.policies,...policies].map(p=>[p.tablename+':'+p.policyname,p]));
 for(const p of policyKeys.values())sql.push(`DROP POLICY IF EXISTS ${q(p.policyname)} ON ${fq(p.tablename)};`);
 for(const p of policies)sql.push(policySql(p));
 for(const t of tables)sql.push(`ALTER TABLE ${fq(t.name)} ENABLE ROW LEVEL SECURITY;`);
 for(const t of tables)sql.push(`REVOKE ALL ON TABLE ${fq(t.name)} FROM anon, authenticated;`);
 for(const g of targetCatalog.tablePrivileges)if(g.grantee!=='service_role')sql.push(`GRANT ${g.privilege_type} ON TABLE ${fq(g.table_name)} TO ${q(g.grantee)};`);
 for(const t of tables)sql.push(`GRANT ALL ON TABLE ${fq(t.name)} TO service_role;`);
 for(const g of targetCatalog.columnPrivileges){
  if(g.grantee==='service_role'||targetCatalog.tablePrivileges.some(p=>p.table_name===g.table_name&&p.grantee===g.grantee&&p.privilege_type===g.privilege_type))continue;
  sql.push(`GRANT ${g.privilege_type} (${q(g.column_name)}) ON TABLE ${fq(g.table_name)} TO ${q(g.grantee)};`);
 }
 for(const tr of targetCatalog.triggers)sql.push(tr.definition.replace('CREATE TRIGGER','CREATE OR REPLACE TRIGGER')+';');
 sql.push("NOTIFY pgrst, 'reload schema';",'COMMIT;');
 const candidate=sql.join('\n\n')+'\n';
 await writeFile(path.join(out,'candidate.sql'),candidate);
 await writeFile(path.join(out,'delta.json'),JSON.stringify({additions,changedColumns:changed,replacedConstraints,extraLegacyConstraints:extraConstraints,missingTables:additions.filter(x=>x.kind==='table').length,missingColumns:additions.filter(x=>x.kind==='column').length,remoteTables:remote.tables.length,desiredTables:tables.length,sqlSha256:createHash('sha256').update(candidate).digest('hex')},null,2)+'\n');
 // Catalog fixture, not a backup. Remote function bodies were not read; local desired functions stand in.
 const fixture=await db('observed_fixture');
 await fixture.query('CREATE SCHEMA private;GRANT USAGE ON SCHEMA private TO authenticated, service_role;');
 for(const t of remote.tables)await fixture.query(`CREATE TABLE ${fq(t.name)} (${t.columns.map(colSql).join(', ')});`);
 for(const fn of functions)await fixture.query(fn.definition);
 const rank=d=>d.startsWith('PRIMARY')?0:d.startsWith('UNIQUE')?1:d.startsWith('FOREIGN')?3:2;
 const fixtureConstraints=[...remote.constraints].sort((a,b)=>rank(a.definition)-rank(b.definition));
 for(const c of fixtureConstraints)await fixture.query(`ALTER TABLE ${fq(c.table)} ADD CONSTRAINT ${q(c.name)} ${c.definition};`);
 for(const p of remote.policies)await fixture.query(policySql(p));
 for(const t of remote.tables)if(t.rls)await fixture.query(`ALTER TABLE ${fq(t.name)} ENABLE ROW LEVEL SECURITY;`);
 for(const g of remote.table_privileges)await fixture.query(`GRANT ${g.privilege_type} ON TABLE ${fq(g.table_name)} TO ${q(g.grantee)};`);
 for(const i of remote.indexes)if(!fixtureConstraints.some(c=>c.name===i.indexname&&c.table===i.tablename))await fixture.query(i.indexdef);
 for(const t of remote.triggers)await fixture.query(t.definition);
 const ids={a:'10000000-0000-4000-8000-000000000001',b:'10000000-0000-4000-8000-000000000002',u:'20000000-0000-4000-8000-000000000001'};
 await fixture.query("INSERT INTO clients(id,name,slug) VALUES($1,'Fixture A','fixture-a'),($2,'Fixture B','fixture-b')",[ids.a,ids.b]);
 await fixture.query("INSERT INTO auth.users(id,email) VALUES($1,'local@example.invalid')",[ids.u]);
 await fixture.query("UPDATE user_profiles SET client_id=$1 WHERE id=$2",[ids.a,ids.u]);
 const beforeRows=(await fixture.query('SELECT id,name,slug FROM clients ORDER BY id')).rows;
 await fixture.query("INSERT INTO landing_pages(client_id,headline,subheadline,cta_destination,is_published) VALUES($1,'Local fixture','Local fixture','https://example.invalid',true)",[ids.a]);
 await assert.rejects(fixture.query(candidate),e=>e.code==='23514','unreviewed publication must abort the transaction');
 await fixture.query('ROLLBACK');
 assert.equal((await fixture.query("SELECT to_regclass('public.payment_checkout_intents') present")).rows[0].present,null,'failed transaction left no new tables');
 await fixture.query('UPDATE landing_pages SET is_published=false'); // Local fixture only.
 await fixture.query(candidate);
 const firstCatalog=await readApplicationCatalog(fixture);
 await fixture.query(candidate);
 const secondCatalog=await readApplicationCatalog(fixture);
 assert.deepEqual(firstCatalog,secondCatalog,'repeat preserves catalog');
 assert.deepEqual((await fixture.query('SELECT id,name,slug FROM clients ORDER BY id')).rows,beforeRows,'fixture rows preserved');
 for(const surface of ['tablesAndRls','policies','tablePrivileges','columnPrivileges','triggers','privateFunctions'])assert.deepEqual(secondCatalog[surface],targetCatalog[surface],surface);
 assert.deepEqual(secondCatalog,targetCatalog,'complete application catalog matches desired schema');
 await fixture.query("INSERT INTO chat_sessions(client_id,lead_phone,channel) VALUES($1,'fixture-phone','whatsapp'),($1,'fixture-phone','instagram')",[ids.a]);
 assert.equal((await fixture.query("SELECT id FROM chat_sessions WHERE client_id=$1",[ids.a])).rowCount,2,'same lead can use two channels');
 await fixture.query('BEGIN');await fixture.query('SET LOCAL ROLE authenticated');await fixture.query("SELECT set_config('request.jwt.claim.sub',$1,true)",[ids.u]);
 assert.deepEqual((await fixture.query('SELECT id FROM clients')).rows,[{id:ids.a}]);
 assert.equal((await fixture.query('SELECT id FROM clients WHERE id=$1',[ids.b])).rowCount,0);
 assert.equal((await fixture.query("UPDATE user_profiles SET role='admin' WHERE id=$1 RETURNING id",[ids.u])).rowCount,0);
 await fixture.query('ROLLBACK');
 await fixture.query('BEGIN');await fixture.query('SET LOCAL ROLE anon');
 assert.equal((await fixture.query('SELECT id FROM user_profiles')).rowCount,0);
 await fixture.query('ROLLBACK');
 await fixture.query('BEGIN');await fixture.query('SET LOCAL ROLE authenticated');await fixture.query("SELECT set_config('request.jwt.claim.sub',$1,true)",[ids.u]);
 await assert.rejects(fixture.query('SELECT gateway_api_key FROM clients'),e=>e.code==='42501','browser cannot read provider secret');
 await fixture.query('ROLLBACK');
 const evidence={sqlSha256:createHash('sha256').update(candidate).digest('hex'),at:new Date().toISOString(),level:'integracao-local + seguranca-local',database:'disposable PostgreSQL catalog fixture, not Supabase Auth/API',checks:['candidate applied to reconstructed 13-table catalog','second apply catalog unchanged','fixture tenant rows preserved','complete application catalog equals desired schema on 9 surfaces','tenant A reads A; cannot read B','self role escalation changes 0 rows','anonymous profile read returns 0 rows','provider secret column permission denied','same lead supports WhatsApp and Instagram','incompatible existing publication rolls back entire candidate'],limitations:['remote function bodies not collected; local desired bodies used in fixture','remote business rows not read; constraint data validation pending','existing defaults/nullability/extra constraints reported separately','no remote SQL mutation, backup or deploy']};
 await writeFile(path.join(out,'local-verification.json'),JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify({missingTables:tables.length-remote.tables.length,missingColumns:additions.filter(a=>a.kind==='column').length,changedColumns:changed.length,extraConstraints:extraConstraints.map(x=>x.name),checks:evidence.checks},null,2));
} finally {
 for(const c of connections)await c.end().catch(()=>{});
 await pg.stop().catch(()=>{});
 const resolved=path.resolve(directory);assert(resolved.startsWith(path.resolve(os.tmpdir())+path.sep));assert(path.basename(resolved).startsWith('zelo-production-plan-'));await rm(resolved,{recursive:true,force:true});
}

