import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';
const BIN='<LOCAL_APPDATA>/ZeloReleaseTools/postgresql-17.11/pgsql/bin';
export default class Postgres17Local {
 constructor(options){this.options=options;this.started=false;}
 async command(binary,args){
  const result=await new Promise((resolve,reject)=>{
   const p=spawn(path.join(BIN,binary),args,{shell:false,windowsHide:true,env:process.env});
   let output='';p.stdout.on('data',x=>output+=x);p.stderr.on('data',x=>output+=x);p.once('error',reject);p.once('exit',code=>resolve({code,output}));
  });
  if(result.code!==0){await writeFile(path.join(path.dirname(this.options.databaseDir),'pg17-utility-private.log'),result.output);throw new Error(binary+' failed; exit '+result.code+'; diagnostic retained in local database directory');}
 }
 async initialise(){
  await mkdir(path.dirname(this.options.databaseDir),{recursive:true});
  const pw=path.join(path.dirname(this.options.databaseDir),'synthetic-local-password.txt');
  await writeFile(pw,this.options.password+'\n');
  await this.command('initdb.exe',['-D',this.options.databaseDir,'-U',this.options.user,'--auth=scram-sha-256','--pwfile='+pw,'--encoding=UTF8','--locale=C']);
 }
 async start(){
  await this.command('pg_ctl.exe',['-D',this.options.databaseDir,'-l',path.join(path.dirname(this.options.databaseDir),'pg17-private.log'),'-o','-h 127.0.0.1 -p '+this.options.port,'-w','start']);
  this.started=true;
 }
 getPgClient(database='postgres',host='127.0.0.1'){
  if(host!=='127.0.0.1')throw new Error('local database only');
  return new pg.Client({host,port:this.options.port,database,user:this.options.user,password:this.options.password,ssl:false,connectionTimeoutMillis:5000});
 }
 async createDatabase(name){const c=this.getPgClient();await c.connect();try{await c.query('CREATE DATABASE "'+name.replaceAll('"','""')+'"');}finally{await c.end();}}
 async stop(){if(this.started){await this.command('pg_ctl.exe',['-D',this.options.databaseDir,'-m','fast','-w','stop']);this.started=false;}}
}

