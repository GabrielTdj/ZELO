await (async function remoteMaintenance() {
 const {readFile,writeFile}=await import('node:fs/promises');
 const {createHash}=await import('node:crypto');
 const {spawn}=await import('node:child_process');
 const {default:path}=await import('node:path');
 const {default:assert}=await import('node:assert/strict');
 const {default:pg}=await import('pg');
 const {readApplicationCatalog}=await import('./read-catalog.mjs');
 const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1'));
 const priv='<LOCAL_APPDATA>/ZeloBackups/before-production-20260909-182722';
 const tool='<LOCAL_APPDATA>/ZeloReleaseTools/postgresql-17.11';
 const password=process.env.ZELO_OWNER_DB_PASSWORD;
 delete process.env.ZELO_OWNER_DB_PASSWORD;
 const mode=process.argv[2];
 assert(['inspect','apply'].includes(mode));assert(password);
 const hash=x=>createHash('sha256').update(x).digest('hex');
 const expectedHash='42929eda271a5bce54099d95db24b6f76d87346dbded2b59028794a29caf1724';
 const candidate=await readFile(path.join(out,'candidate.sql'),'utf8');
 assert.equal(hash(candidate),expectedHash);
 const proof=JSON.parse(await readFile(path.join(out,'backup-restore-verification-pg17.json'),'utf8'));
 assert.equal(proof.sqlSha256,expectedHash);assert.equal(proof.remoteWrites,false);
 const original=JSON.parse(await readFile(path.join(out,'remote-catalog.json'),'utf8'));
 const expected=JSON.parse(await readFile(path.join(out,'desired-catalog.json'),'utf8'));
 const qi=x=>'"'+x.replaceAll('"','""')+'"';
 const canon=x=>JSON.stringify(normal(x));
 function normal(x){if(Array.isArray(x))return x.map(normal).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b),'en'));if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,normal(x[k])]));return x;}
 const client=new pg.Client({host:'<SUPABASE_POOLER_HOST>',port:5432,database:'postgres',user:'postgres.<SUPABASE_PROD_PROJECT_REF>',password,ssl:{rejectUnauthorized:true,ca:await readFile(path.join(tool,'supabase-ca.crt'),'utf8')},connectionTimeoutMillis:15000,statement_timeout:60000,application_name:'zelo-owner-production-reconciliation'});
 const queries={
 tables:`SELECT c.relname name,c.relrowsecurity rls,c.relforcerowsecurity force_rls,(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped) columns FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' ORDER BY c.relname`,
 constraints:`SELECT c.relname AS "table",x.conname name,pg_get_constraintdef(x.oid) definition FROM pg_constraint x JOIN pg_class c ON c.oid=x.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' ORDER BY c.relname,x.conname`,
 indexes:`SELECT * FROM pg_indexes WHERE schemaname='public' ORDER BY tablename,indexname`,
 policies:`SELECT *,roles::text[] AS roles FROM pg_policies WHERE schemaname='public' ORDER BY tablename,policyname`,
 table_privileges:`SELECT * FROM information_schema.table_privileges WHERE table_schema='public' AND grantee IN ('anon','authenticated','service_role') ORDER BY table_name,grantee,privilege_type`,
 triggers:`SELECT n.nspname schema,c.relname AS "table",t.tgname name,t.tgenabled enabled,pg_get_triggerdef(t.oid,false) definition FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('public','auth') AND NOT t.tgisinternal ORDER BY n.nspname,c.relname,t.tgname`,
 functions:`SELECT n.nspname schema,p.proname name,pg_get_function_identity_arguments(p.oid) args,pg_get_function_result(p.oid) result,p.prosecdef security_definer,p.proconfig config,p.proacl::text acl,md5(pg_get_functiondef(p.oid)) definition_md5 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='private' ORDER BY p.proname`
 };
 let committed=false;
 async function checkDrift(){
  const observed={};const differences=[];
  for(const [name,sql]of Object.entries(queries)){observed[name]=(await client.query(sql)).rows;if(canon(observed[name])!==canon(original[name]))differences.push(name);}
  const acl=(await client.query("SELECT count(*)::int n FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND a.attacl IS NOT NULL")).rows[0].n;
  if(acl!==0||original.column_acl!==null)differences.push('column_acl');
  const ledger=(await client.query("SELECT to_regclass('supabase_migrations.schema_migrations') ledger")).rows[0].ledger;
  if(ledger!==original.ledger_table)differences.push('ledger');
  await writeFile(path.join(out,'remote-current-catalog.json'),JSON.stringify(observed,null,2));
  assert.equal(differences.length,0,'Schema drift on '+differences.join(','));
  return Object.keys(queries);
 }
 async function utility(binary,args){
  const env={};for(const k of ['SystemRoot','WINDIR','TEMP','TMP'])if(process.env[k])env[k]=process.env[k];
  Object.assign(env,{PGHOST:'<SUPABASE_POOLER_HOST>',PGPORT:'5432',PGDATABASE:'postgres',PGUSER:'postgres.<SUPABASE_PROD_PROJECT_REF>',PGPASSWORD:password,PGSSLMODE:'verify-full',PGSSLROOTCERT:path.join(tool,'supabase-ca.crt'),PGCONNECT_TIMEOUT:'15',PGOPTIONS:'-c default_transaction_read_only=on -c statement_timeout=120000'});
  const result=await new Promise((resolve,reject)=>{const p=spawn(path.join(tool,'pgsql/bin',binary),args,{env,shell:false,windowsHide:true});let output='';p.stdout.on('data',x=>output+=x);p.stderr.on('data',x=>output+=x);p.once('error',reject);p.once('close',code=>resolve({code,output}));});
  await writeFile(path.join(priv,binary+'-pre-apply-private.log'),result.output);assert.equal(result.code,0,binary+' failed; private diagnostic retained');
 }
 try{
  await client.connect();
  await client.query('SET default_transaction_read_only=on');
  const version=(await client.query('SHOW server_version')).rows[0].server_version;assert(version.startsWith('17.'));
  const surfaces=await checkDrift();
  const preflight={at:new Date().toISOString(),level:'production read-only metadata',sqlSha256:expectedHash,version,drift:false,surfaces};
  await writeFile(path.join(out,'remote-preflight.json'),JSON.stringify(preflight,null,2));console.log(JSON.stringify(preflight));
  if(mode==='apply'){
   const archive=path.join(priv,'database-before-apply-'+Date.now()+'.dump');
   await utility('pg_dump.exe',['--no-password','--format=custom','--file='+archive,'--verbose']);
   await utility('pg_restore.exe',['--list',archive]);
   const freshBackup={at:new Date().toISOString(),path:archive,sha256:hash(await readFile(archive)),tls:'verify-full',scope:'full pg_dump; Storage objects excluded'};
   await writeFile(path.join(out,'pre-apply-backup.json'),JSON.stringify(freshBackup,null,2));
   await client.query('SET default_transaction_read_only=off');
   assert(candidate.trimEnd().endsWith('COMMIT;'));
   const body=candidate.replace(/\bBEGIN;\s*\n/,'').replace(/COMMIT;\s*$/,'');
   await client.query('BEGIN');
   await client.query("SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s'");
   await client.query('LOCK TABLE '+original.tables.map(x=>'public.'+qi(x.name)).join(', ')+' IN SHARE ROW EXCLUSIVE MODE');
   await checkDrift();
   const signatures=[];
   for(const t of original.tables){
    const sql='SELECT count(*)::text n,md5(coalesce(string_agg(md5(row_to_json(t)::text),\'\' ORDER BY md5(row_to_json(t)::text)),\'\')) digest FROM (SELECT '+t.columns.map(x=>qi(x.name)).join(',')+' FROM public.'+qi(t.name)+') t';
    signatures.push({sql,value:(await client.query(sql)).rows[0]});
   }
   await client.query(body);
   const after=await readApplicationCatalog(client);
   for(const key of ['tablesAndRls','columns','constraints','indexes','policies','tablePrivileges','columnPrivileges','privateFunctions'])assert.equal(canon(after[key]),canon(expected[key]),'post-apply catalog mismatch: '+key);
   for(const s of signatures)assert.equal(canon((await client.query(s.sql)).rows[0]),canon(s.value),'pre-existing business rows changed');
   await client.query('COMMIT');committed=true;
   const result={at:new Date().toISOString(),level:'production schema',sqlSha256:expectedHash,committed:true,applicationTables:after.tablesAndRls.length,preexistingRowsPreserved:true,verifiedCatalogSurfaces:8,backupSha256:freshBackup.sha256,limitations:['Auth/API and provider flows not proven','no history reset or repair','application code still requires hosting smoke']};
   await writeFile(path.join(out,'production-sql-result.json'),JSON.stringify(result,null,2));
   await writeFile(path.join(out,'production-catalog-after.json'),JSON.stringify(after,null,2));console.log(JSON.stringify(result));
  }
 }catch(error){
  if(!committed)await client.query('ROLLBACK').catch(()=>{});
  await writeFile(path.join(priv,'production-maintenance-private-error.json'),JSON.stringify(error,Object.getOwnPropertyNames(error),2));
  console.log(JSON.stringify({status:'failed',committed,code:error.code||'ASSERT_OR_RUNTIME',safeReason:error.code?null:error.message,diagnostic:'private local log'}));process.exitCode=1;
 }finally{await client.end().catch(()=>{});}
})();

