await (async function startValidation() {
 const {createServer}=await import('node:http');
 const {randomUUID,randomBytes}=await import('node:crypto');
 const {mkdir,writeFile,readFile}=await import('node:fs/promises');
 const {fileURLToPath}=await import('node:url');
 const path=await import('node:path');
 const {createClient}=await import('@supabase/supabase-js');
 const DIR=path.dirname(fileURLToPath(import.meta.url));
 const TARGET='https://<SUPABASE_PROD_PROJECT_REF>.supabase.co';
 const APP='https://zeloai.vercel.app';
 const PUBLIC_KEY='<SUPABASE_PUBLISHABLE_KEY>';
 const scriptNonce=randomBytes(24).toString('base64');
 const runId=randomUUID(), entry='/validate/'+randomBytes(24).toString('hex');
 let origin,accepted=false,running,stopRequested=false,step='waiting_owner_key';
 const ownedUsers=new Set(),ownedClients=new Set();
 const state={runId,phase:step,checks:[],cleanup:null,level:'production Auth/API; controlled synthetic records',expiry:null};
 const context={runId,createdAt:new Date().toISOString(),projectRef:'<SUPABASE_PROD_PROJECT_REF>',users:[],clients:[]};
 async function save(){await writeFile(path.join(DIR,'validation-result.json'),JSON.stringify(state,null,2));}
 async function manifest(){await writeFile(path.join(DIR,'fixture-manifest.json'),JSON.stringify(context,null,2));}
 function requireThat(ok,label){if(!ok){const e=new Error(label);e.code='CHECK_FAILED';e.checkLabel=label;throw e;}}
 async function check(label,ok,detail={}){requireThat(ok,label);state.checks.push({label,passed:true,...detail});await save();console.log(JSON.stringify({check:label,passed:true,...detail}));}
 function failResponse(error){if(error){const e=new Error('Remote operation failed');e.code=error.code||'REMOTE_FAILED';e.httpStatus=error.status||null;throw e;}}
 function allowedRequest(input,options={}){
  const u=new URL(typeof input==='string'?input:input.url);const method=(options.method||(typeof input==='object'?input.method:'GET')||'GET').toUpperCase();
  const authAdmin=u.pathname.match(/^\/auth\/v1\/admin\/users(?:\/([0-9a-f-]+))?$/);
  const rest=u.pathname.match(/^\/rest\/v1\/(clients|user_profiles|faq_base)$/);
  if(u.origin===TARGET){
   if(authAdmin){
    if(method==='POST'&&!authAdmin[1])return;
    if(authAdmin[1]&&ownedUsers.has(authAdmin[1])&&['GET','PUT','DELETE'].includes(method))return;
   }
   if(['/auth/v1/token','/auth/v1/user','/auth/v1/logout'].includes(u.pathname)&&['GET','POST'].includes(method))return;
   if(rest){
    if(method==='GET'||method==='HEAD')return;
    if(method==='POST'&&['clients','faq_base'].includes(rest[1]))return;
    const filter=u.searchParams.get('id')||'';
    const set=rest[1]==='user_profiles'?ownedUsers:ownedClients;
    const ids=filter.startsWith('eq.')?[filter.slice(3)]:filter.startsWith('in.(')&&filter.endsWith(')')?filter.slice(4,-1).split(','):[];
    if(['PATCH','DELETE'].includes(method)&&ids.length&&ids.every(x=>set.has(x)))return;
   }
  }
  if(u.origin===APP&&method==='GET'&&['/api/dashboard/stats','/api/admin/preflight-status'].includes(u.pathname))return;
  throw Object.assign(new Error('Request outside validation allowlist'),{code:'VALIDATION_NETWORK_BLOCKED'});
 }
 async function controlledFetch(input,options={}){allowedRequest(input,options);return fetch(input,{...options,redirect:'error',signal:AbortSignal.timeout(20000)});}
 const clientOptions={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:controlledFetch}};
 function userClient(token){return createClient(TARGET,PUBLIC_KEY,{...clientOptions,global:{fetch:controlledFetch,...(token?{headers:{Authorization:'Bearer '+token}}:{})}});}
 async function api(token,clientId,extraHeaders={},route='/api/dashboard/stats'){
  const response=await controlledFetch(APP+route+(clientId?'?clientId='+encodeURIComponent(clientId):''),{headers:{...(token?{Authorization:'Bearer '+token}:{}),...extraHeaders}});
  return {http:response.status,body:await response.json()};
 }
 async function run(secret){
  const admin=createClient(TARGET,secret,clientOptions);
  const actors=[];
  try{
   state.phase=step='create_controlled_fixtures';await save();
   for(const label of ['A','B','C']){
    const password=randomBytes(32).toString('base64url')+'aB!7';
    const email='zelo-envio5-'+runId+'-'+label.toLowerCase()+'@example.invalid';
    const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{validation_run:runId,synthetic_test:true}});
    failResponse(created.error);const id=created.data.user.id;
    ownedUsers.add(id);context.users.push({id,label});await manifest();
    const signed=await userClient().auth.signInWithPassword({email,password});failResponse(signed.error);
    const session=signed.data.session;requireThat(session?.access_token,'Auth did not issue a real access token');
    const actor={label,id,email,password,token:session.access_token,refreshToken:session.refresh_token,expiresAt:session.expires_at,client:userClient(session.access_token)};
    actors.push(actor);
    const authenticated=await actor.client.auth.getUser(actor.token);failResponse(authenticated.error);
    await check('Supabase Auth recognizes actor '+label,authenticated.data.user.id===id);
    if(label!=='C'){
     const cid=randomUUID();ownedClients.add(cid);
     const slug='envio5-'+runId+'-'+label.toLowerCase();
     context.clients.push({id:cid,slug,label});await manifest();
     const made=await admin.from('clients').insert({id:cid,name:'Teste temporário Envio 5 '+label,slug,has_whatsapp_bot:false,weekly_report_enabled:false,payment_gateway:'none',has_lp_addon:false,has_traffic_addon:false}).select('id,slug').single();failResponse(made.error);
     actor.clientId=cid;
     const linked=await admin.from('user_profiles').update({client_id:cid,role:'user'}).eq('id',id).select('id,client_id,role').single();failResponse(linked.error);requireThat(linked.data.client_id===cid,'Profile link was not persisted');
     const faqCount=label==='A'?1:2;actor.faqCount=faqCount;
     failResponse((await admin.from('faq_base').insert(Array.from({length:faqCount},(_,i)=>({client_id:cid,question:'Validação sintética '+label+' '+i,answer:'Marcador de teste; não é conteúdo comercial.'})))).error);
    }
   }
   const [a,b,c]=actors;
   state.phase=step='production_auth_and_tenant_matrix';await save();
   for(const actor of [a,b]){
    const own=await api(actor.token);
    await check(actor.label+' API derives tenant and dataset from real session',own.http===200&&own.body.client_id===actor.clientId&&own.body.learnedFaqsCount===actor.faqCount,{http:own.http});
    const explicit=await api(actor.token,actor.clientId);
    await check(actor.label+' explicit own tenant succeeds',explicit.http===200&&explicit.body.client_id===actor.clientId);
    const cross=await api(actor.token,actor===a?b.clientId:a.clientId);
    await check(actor.label+' cross-tenant API denied',cross.http===404&&cross.body.success!==true,{http:cross.http});
    const missing=await api(actor.token,randomUUID());
    await check(actor.label+' nonexistent tenant does not reveal existence',missing.http===404&&JSON.stringify(missing.body)===JSON.stringify(cross.body));
    const adminDenied=await api(actor.token,null,{},'/api/admin/preflight-status');
    await check(actor.label+' ordinary user cannot call admin API',adminDenied.http===403,{http:adminDenied.http});
    const rows=await actor.client.from('clients').select('id').in('id',[a.clientId,b.clientId]);failResponse(rows.error);
    await check(actor.label+' real PostgREST RLS only returns own tenant',rows.data.length===1&&rows.data[0].id===actor.clientId);
    const profiles=await actor.client.from('user_profiles').select('id,client_id,role').in('id',[a.id,b.id]);failResponse(profiles.error);
    await check(actor.label+' profile lookup uses its own identity',profiles.data.length===1&&profiles.data[0].id===actor.id&&profiles.data[0].client_id===actor.clientId);
    const keyColumn=await actor.client.from('clients').select('gateway_api_key').eq('id',actor.clientId);
    await check(actor.label+' provider secret column denied by database',keyColumn.error?.code==='42501');
   }
   for(const [label,token,headers] of [
    ['anonymous',null,{}],['invalid token','not-a-valid-jwt',{}],
    ['malformed Bearer',null,{Authorization:'Bearer one two'}],
    ['synthetic test header',null,{'x-zelo-test-user-id':a.id}],
    ['cookie without Bearer',null,{Cookie:'sb-access-token='+a.token}]
   ]){
    const response=await api(token,null,headers);await check(label+' denied by deployed API',response.http===401,{http:response.http});
   }
   const concurrent=await Promise.all(Array.from({length:12},(_,i)=>{const actor=i%2?a:b;return api(actor.token).then(result=>({actor,result}));}));
   await check('12 concurrent A/B API calls preserve identity and separate counts',concurrent.every(({actor,result})=>result.http===200&&result.body.client_id===actor.clientId&&result.body.learnedFaqsCount===actor.faqCount),{requests:12});
   const roleWrite=await a.client.from('user_profiles').update({role:'admin'}).eq('id',a.id).select('id');
   const roleNow=await admin.from('user_profiles').select('role').eq('id',a.id).single();failResponse(roleNow.error);
   await check('self role escalation has no effect',roleNow.data.role==='user'&&(roleWrite.error||roleWrite.data.length===0));
   const crossWrite=await a.client.from('clients').update({name:'unauthorized-test-change'}).eq('id',b.clientId).select('id');
   const bNow=await admin.from('clients').select('name').eq('id',b.clientId).single();failResponse(bNow.error);
   await check('cross-tenant write has no effect',bNow.data.name==='Teste temporário Envio 5 B'&&(crossWrite.error||crossWrite.data.length===0));
   const orphanTenant=await api(c.token);await check('authenticated profile without tenant is denied',orphanTenant.http===404,{http:orphanTenant.http});
   failResponse((await admin.from('user_profiles').delete().eq('id',c.id)).error);
   const orphan=await api(c.token);await check('valid Auth identity without profile is denied',orphan.http===401,{http:orphan.http});
   // An administrative actor remains confined to its own tenant in data APIs.
   failResponse((await admin.from('user_profiles').update({role:'admin'}).eq('id',a.id)).error);
   try{
    const cross=await api(a.token,b.clientId);await check('admin role does not bypass tenant binding in API',cross.http===404);
    const rows=await a.client.from('clients').select('id').in('id',[a.clientId,b.clientId]);failResponse(rows.error);
    await check('admin role does not bypass browser RLS',rows.data.length===1&&rows.data[0].id===a.clientId);
   }finally{failResponse((await admin.from('user_profiles').update({role:'user'}).eq('id',a.id)).error);}
   // Use the exact provider-signed token; never alter claims or change the project TTL.
   const exp=JSON.parse(Buffer.from(a.token.split('.')[1],'base64url').toString('utf8')).exp;
   requireThat(Number.isFinite(exp)&&exp*1000>Date.now(),'Unexpected issued JWT expiry');
   state.expiry={tokenExpiresAt:new Date(exp*1000).toISOString(),checkAfter:new Date(exp*1000+90000).toISOString(),method:'same provider-signed token before and after natural expiry; no refresh or TTL change'};
   state.phase=step='waiting_natural_token_expiry';await save();console.log(JSON.stringify({phase:state.phase,passed:state.checks.length,expiry:state.expiry}));
   while(Date.now()<exp*1000+90000){if(stopRequested)throw Object.assign(new Error('Owner stopped validation'),{code:'INTERRUPTED'});await new Promise(resolve=>setTimeout(resolve,Math.min(1000,exp*1000+90000-Date.now())));}
   state.phase=step='expired_token_and_recovery';await save();
   const expiredAuth=await a.client.auth.getUser(a.token);
   await check('Supabase Auth rejects naturally expired signed token',Boolean(expiredAuth.error)&&!expiredAuth.data.user,{http:expiredAuth.error?.status||null});
   const expiredApi=await api(a.token);await check('deployed API rejects same naturally expired token',expiredApi.http===401,{http:expiredApi.http});
   const renewed=await userClient().auth.signInWithPassword({email:a.email,password:a.password});failResponse(renewed.error);
   const recovered=await api(renewed.data.session.access_token);
   await check('new real login recovers access after expiration',recovered.http===200&&recovered.body.client_id===a.clientId);
   state.phase='passed';
  }catch(error){state.phase='failed';state.failure={step,code:error.code||'UNEXPECTED',http:error.httpStatus||null,...(error.checkLabel?{check:error.checkLabel}:{})};console.log(JSON.stringify({phase:'failed',...state.failure}));}
  finally{
   step='cleanup_owned_fixtures';
   const errors=[];
   for(const u of context.users){
    try{const found=await admin.auth.admin.getUserById(u.id);if(found.error?.status===404)continue;failResponse(found.error);requireThat(found.data.user.user_metadata?.validation_run===runId,'Cleanup ownership mismatch');const result=await admin.auth.admin.deleteUser(u.id);failResponse(result.error);const absent=await admin.auth.admin.getUserById(u.id);requireThat(absent.error?.status===404||(!absent.data.user&&absent.error),'Auth test user remains');}
    catch(error){errors.push({kind:'user',id:u.id,code:error.code||'CLEANUP_FAILED'});}
   }
   for(const c of context.clients){
    try{const found=await admin.from('clients').select('id,slug').eq('id',c.id).maybeSingle();failResponse(found.error);if(!found.data)continue;requireThat(found.data.slug===c.slug,'Cleanup tenant ownership mismatch');failResponse((await admin.from('clients').delete().eq('id',c.id)).error);const after=await admin.from('clients').select('id',{head:true,count:'exact'}).eq('id',c.id);failResponse(after.error);requireThat(after.count===0,'Test tenant remains');}
    catch(error){errors.push({kind:'client',id:c.id,code:error.code||'CLEANUP_FAILED'});}
   }
   state.cleanup={complete:errors.length===0,users:context.users.length,clients:context.clients.length,errors};
   if(errors.length)state.phase='cleanup_required';
   state.finishedAt=new Date().toISOString();state.scope=['Supabase Auth real','PostgREST real RLS','deployed API Bearer and tenant binding','controlled synthetic records'];
   state.limitations=['not complete product go-live validation','OAuth/callback browser end-to-end is a separate scope','owner account was observed as admin without tenant'];
   await save();console.log(JSON.stringify({phase:state.phase,passed:state.checks.length,cleanup:state.cleanup}));
   secret=null;for(const actor of actors){actor.token=null;actor.refreshToken=null;actor.password=null;}
   setTimeout(()=>server.close(),300000).unref();
  }
 }
 const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; connect-src 'self'; script-src 'nonce-"+scriptNonce+"'"};
 function page(){
  const body=accepted?'<h1>Validação em andamento</h1><p>Etapa: '+state.phase+'</p><p>Verificações aprovadas: '+state.checks.length+'</p>'+(state.expiry?'<p>Token expira em '+state.expiry.tokenExpiresAt+'. A última verificação acontece após '+state.expiry.checkAfter+'.</p>':'')+'<p>Pode voltar ao painel da Zelo. Os resultados serão registrados no projeto.</p>':
  '<h1>Validar o Envio 5</h1><p>Projeto Supabase: <strong>Zelo</strong></p><p>Cole a chave administrativa existente (<strong>secret</strong> ou <strong>service_role</strong>). O campo pertence a um processo neste computador. A chave permanece em memória durante o teste.</p><form method="post" action="'+entry+'"><label for="secret">Chave administrativa</label><input id="secret" name="secret" type="password" required autocomplete="off" spellcheck="false" maxlength="12000"><button>Iniciar validação</button></form><p>Serão criadas duas empresas e três contas temporárias de teste, removidas ao final. Não haverá disparo de mensagens, pagamentos ou reservas. O teste de expiração aguarda o prazo real do token, sem mudar a configuração de produção.</p>';
  return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zelo — acesso para validação</title><style>body{font:17px system-ui;background:#f6f8f7;color:#15382b;max-width:640px;margin:50px auto;padding:24px}form{padding:24px;background:white;border:1px solid #cbd9d2;border-radius:14px}label,input,button{display:block;width:100%;box-sizing:border-box}input{margin:10px 0 18px;padding:12px;font:16px system-ui}button{padding:13px;background:#145e42;color:white;border:0;border-radius:8px;font:600 17px system-ui}p{line-height:1.55}</style>'+body+'<p id="submission-status" role="status"></p><script nonce="'+scriptNonce+'">document.querySelector("form")?.addEventListener("submit",async(event)=>{event.preventDefault();const form=event.currentTarget;const button=form.querySelector("button");const status=document.getElementById("submission-status");button.disabled=true;status.textContent="Iniciando validação...";let payload=new URLSearchParams(new FormData(form));form.reset();try{const response=await fetch(form.action,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:payload,credentials:"same-origin",cache:"no-store"});payload=null;if(!response.ok)throw new Error("HTTP "+response.status);location.reload();}catch(error){payload=null;status.textContent="Falha no envio local. Código: "+error.message;button.disabled=false;}});</script></html>';
 }
 const server=createServer(async(req,res)=>{
  try{
   if(req.method==='POST')console.log(JSON.stringify({localSubmission:true,originMatches:req.headers.origin===origin,contentType:req.headers['content-type']}));
   if(req.headers.host!==new URL(origin).host){res.writeHead(403);res.end();return;}
   if(req.url==='/health'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({phase:state.phase,passed:state.checks.length,expiry:state.expiry,cleanup:state.cleanup}));return;}
   if(req.url!==entry){res.writeHead(404);res.end();return;}
   if(req.method==='GET'){res.writeHead(200,headers);res.end(page());return;}
   if(req.method!=='POST'||accepted||req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')){res.writeHead(403);res.end();return;}
   let body='';for await(const chunk of req){body+=chunk;if(body.length>16000){res.writeHead(413);res.end();return;}}
   let secret=new URLSearchParams(body).get('secret')?.trim();body='';
   if(!secret||(!secret.startsWith('sb_secret_')&&secret.split('.').length!==3)){res.writeHead(400,headers);res.end('Formato da chave não reconhecido. Volte e cole a chave existente.');return;}
   accepted=true;running=run(secret);secret=null;
   res.writeHead(303,{Location:entry,'Cache-Control':'no-store'});res.end();
  }catch{res.writeHead(500);res.end('Falha local; nenhum detalhe de credencial foi registrado.');}
 });
 if(process.argv.includes('--self-test')){
  let blocked=0;for(const [u,m]of [['https://example.com','GET'],[APP+'/api/broadcast/dispatch','POST'],[TARGET+'/auth/v1/admin/users/not-owned','DELETE'],[TARGET+'/rest/v1/clients','DELETE']]){try{allowedRequest(u,{method:m});}catch{blocked++;}}
  requireThat(blocked===4,'Network negative checks failed');console.log(JSON.stringify({selfTest:'passed',blockedRequests:blocked}));return;
 }
 try{
  const previous=JSON.parse(await readFile(path.join(DIR,'fixture-manifest.json'),'utf8'));
  const previousResult=JSON.parse(await readFile(path.join(DIR,'validation-result.json'),'utf8'));
  if((previous.users?.length||previous.clients?.length)&&previousResult.cleanup?.complete!==true){
   throw Object.assign(new Error('Previous validation has pending fixtures; resume it and preserve its manifest.'),{code:'PREVIOUS_RUN_PENDING'});
  }
 }catch(error){if(error.code!=='ENOENT')throw error;}
 await mkdir(DIR,{recursive:true});await save();await manifest();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 console.log(JSON.stringify({status:'waiting_owner_key',url:origin+entry,report:path.join(DIR,'validation-result.json')}));
 process.on('SIGINT',()=>{stopRequested=true;if(!accepted)server.close();});
})();

