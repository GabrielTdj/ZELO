
const {default:assert}=await import('node:assert/strict');
const {readFile,writeFile,mkdir,mkdtemp,rm}=await import('node:fs/promises');
const {spawn}=await import('node:child_process');
const {default:path}=await import('node:path');
const {default:os}=await import('node:os');
const {default:net}=await import('node:net');
const {createHash}=await import('node:crypto');
const {default:EmbeddedPostgres}=await import('./postgres17-local.mjs');
const {default:guard}=await import('../../../scripts/test-network-guard.cjs');
const {readApplicationCatalog}=await import('../../../tests/database/disposable-postgres.mjs');
const out=path.join(process.cwd(),'docs/handoffs/production-2026-09-10');
const backupDirectory='<LOCAL_APPDATA>\\ZeloBackups\\before-production-20260909-182722';
const toolDirectory='<LOCAL_APPDATA>\\ZeloReleaseTools\\postgresql-17.11';
const archive=path.join(backupDirectory,'database.dump');
const backup=JSON.parse((await readFile(path.join(backupDirectory,'backup-metadata.json'),'utf8')).replace(/^\uFEFF/,''));
assert.equal(createHash('sha256').update(await readFile(archive)).digest('hex'),backup.database_sha256.toLowerCase());
const roles=JSON.parse(await readFile(path.join(backupDirectory,'roles-catalog.stdout'),'utf8'));
const port=await new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
guard.allowLoopbackPort(port);
const directory=await mkdtemp(path.join(backupDirectory,'restore-check-'));
const pg=new EmbeddedPostgres({databaseDir:path.join(directory,'pg'),user:'postgres',password:'local-restoration-only',port,persistent:false,postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
const qi=x=>'"'+x.replaceAll('"','""')+'"';
let c;
try {
 await pg.initialise();await pg.start();await pg.createDatabase('zelo_restore_check');
 c=pg.getPgClient('zelo_restore_check','127.0.0.1');await c.connect();
 for(const r of roles.roles){
  if(r.name==='postgres'||r.name.startsWith('pg_'))continue;
  await c.query(`CREATE ROLE ${qi(r.name)} NOLOGIN ${r.bypass_rls?'BYPASSRLS':'NOBYPASSRLS'} ${r.inherit?'INHERIT':'NOINHERIT'}`);
 }
 // Only known bundled, offline extensions required by Auth/application defaults.
 await c.query('CREATE SCHEMA auth; CREATE SCHEMA private; CREATE SCHEMA extensions; CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions; CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;');
 const result=await new Promise((resolve,reject)=>{
  const child=spawn(path.join(toolDirectory,'pgsql/bin/pg_restore.exe'),['--host=127.0.0.1','--port='+port,'--username=postgres','--dbname=postgresql://postgres:local-restoration-only@127.0.0.1:'+port+'/zelo_restore_check?sslmode=disable','--no-password','--no-owner','--exit-on-error','--single-transaction','--schema=public','--schema=private','--schema=auth',archive],{shell:false,windowsHide:true,env:{...process.env,PGPASSWORD:'local-restoration-only',PGSSLMODE:'disable'}});
  let stdout='',stderr='';child.stdout.on('data',x=>stdout+=x);child.stderr.on('data',x=>stderr+=x);child.once('error',reject);child.once('close',code=>resolve({code,stdout,stderr}));
 });
 await writeFile(path.join(backupDirectory,'restore-private.log'),result.stderr);
 if(result.code!==0){console.log(JSON.stringify({status:'restore_failed',exitCode:result.code,diagnosticFile:'private restore log; no data output'}));throw new Error("restore utility failed; private diagnostic retained");}
 const before=await readApplicationCatalog(c);
 const countTables=(await c.query("SELECT schemaname,tablename FROM pg_tables WHERE schemaname IN ('public','private','auth') ORDER BY schemaname,tablename")).rows;
 const signatures=[];
 for(const t of countTables){
  // Digest rows inside PostgreSQL without returning their contents to the model/log.
  const fields=(await c.query("SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name=$2 ORDER BY ordinal_position",[t.schemaname,t.tablename])).rows.map(x=>x.column_name);
  const projection=fields.map(x=>qi(x)).join(',');
  const sql=`SELECT count(*)::text count, md5(coalesce(string_agg(md5(row_to_json(t)::text),'' ORDER BY md5(row_to_json(t)::text)),'')) digest FROM (SELECT ${projection} FROM ${qi(t.schemaname)}.${qi(t.tablename)}) t`;
  signatures.push({sql,value:(await c.query(sql)).rows[0]});
 }
 const candidate=await readFile(path.join(out,'candidate.sql'),'utf8');
 await c.query(candidate);
 const first=await readApplicationCatalog(c);
 await c.query(candidate);
 assert.deepEqual(await readApplicationCatalog(c),first,'repeat preserves restored database catalog');
 for(const s of signatures)assert.deepEqual((await c.query(s.sql)).rows[0],s.value,'pre-existing rows changed in local restore');
 const expected=JSON.parse(await readFile(path.join(out,'desired-catalog.json'),'utf8'));
 for(const key of ['tablesAndRls','columns','constraints','indexes','policies','tablePrivileges','columnPrivileges','privateFunctions'])assert.deepEqual(first[key],expected[key],key);
 const evidence={at:new Date().toISOString(),level:'integracao-local sobre backup real',sqlSha256:createHash('sha256').update(candidate).digest('hex'),backupSha256:backup.database_sha256.toLowerCase(),restoreScope:['public','private','auth'],checks:['archive checksum verified','selected application and Auth schemas restored without errors','candidate applies to actual backup copy','candidate repeat unchanged','existing rows preserved by in-database digests','8 application catalog surfaces equal desired schema'],limitations:['local PostgreSQL 17.11, source 17.6','local roles are NOLOGIN; database ownership mapped to local postgres','managed Supabase schemas outside public/private/auth and Storage objects were not restored','not a full Supabase service restore, Auth/API smoke or production validation','remote roles exported as metadata without password hashes; pg_dumpall crashed'],remoteWrites:false};
 await writeFile(path.join(out,'backup-restore-verification-pg17.json'),JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify(evidence));
 } catch(error) {
 await writeFile(path.join(backupDirectory,'restore-verification-private-error.json'),JSON.stringify(error,Object.getOwnPropertyNames(error),2));
 console.log(JSON.stringify({status:'verification_failed',code:error.code||'ASSERT_OR_RUNTIME',constraint:error.constraint||null,table:error.table||null}));
 process.exitCode=1;
} finally {
 if(c)await c.end().catch(()=>{});await pg.stop().catch(()=>{});
 const resolved=path.resolve(directory);assert(resolved.startsWith(path.resolve(backupDirectory)+path.sep));assert(path.basename(resolved).startsWith('restore-check-'));await rm(resolved,{recursive:true,force:true});
}

