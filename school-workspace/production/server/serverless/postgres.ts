import {Pool} from 'pg';
import type {RecordDatabase,Namespace,StoredRow,LockedRecord} from './kv.js';
const REF='xxownwxxajzrviuvvfiu';
export function checkedDatabaseUrl(raw:string){
 const u=new URL(raw),user=decodeURIComponent(u.username);
 const direct=u.hostname===`db.${REF}.supabase.co`&&/^ws_bff_[a-z0-9_]+$/.test(user);
 const pool=u.hostname.endsWith('.pooler.supabase.com')&&new RegExp(`^ws_bff_[a-z0-9_]+\\.${REF}$`).test(user);
 if(!['postgres:','postgresql:'].includes(u.protocol)||!direct&&!pool||u.pathname!=='/postgres'||u.search||u.hash||!u.password)throw Error('bff_database_target_denied');
 return raw;
}
/** Transactions keep a single connection throughout async refresh/RPC. No expiring lease or lock stealing. */
export class PostgresRecordDatabase implements RecordDatabase {
 constructor(private pool:Pool){}
 static production(url:string){checkedDatabaseUrl(url);return new PostgresRecordDatabase(new Pool({connectionString:url,max:2,connectionTimeoutMillis:5000,ssl:{rejectUnauthorized:true}}));}
 async close(){await this.pool.end();}
 async expire(){const r=await this.pool.query('SELECT workspace_bff_private.expire_records() AS changed');return Number(r.rows[0]?.changed??0);}
 async locked<T>(namespace:Namespace,key:string,work:(record:LockedRecord)=>Promise<T>):Promise<T>{
  if(!/^[a-f0-9]{64}$/.test(key)||!['flow','session'].includes(namespace))throw Error('bff_key_invalid');
  const c=await this.pool.connect();
  try{
   await c.query('BEGIN');
   await c.query("SET LOCAL lock_timeout='5s';SET LOCAL statement_timeout='15s';SET LOCAL idle_in_transaction_session_timeout='30s'");
   const identity=await c.query("SELECT NOT rolsuper AND NOT rolbypassrls AND NOT rolcreaterole AND NOT rolcreatedb AND pg_has_role(current_user,'ws_bff_backend','MEMBER') AND NOT has_schema_privilege(current_user,'auth','USAGE') AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('postgres','service_role','authenticated','anon','ws_owner','ws_runtime','ws_authz_reader') AND pg_has_role(current_user,r.oid,'MEMBER')) AS allowed FROM pg_roles WHERE rolname=current_user");
   if(identity.rows[0]?.allowed!==true)throw Error('bff_backend_principal_required');
   await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[namespace+':'+key]);
   const result=await c.query('SELECT revision,expires_at,ciphertext,revoked FROM workspace_bff_private.records WHERE namespace=$1 AND key_hash=$2 FOR UPDATE',[namespace,key]);
   const r=result.rows[0];const row:StoredRow|null=r?{revision:Number(r.revision),expiresAt:new Date(r.expires_at).getTime(),ciphertext:r.ciphertext,revoked:r.revoked}:null;
   const value=await work({row,cas:async(expected,next)=>{const q=await c.query('SELECT workspace_bff_private.cas($1,$2,$3,$4,$5,$6) AS saved',[namespace,key,expected,next.ciphertext,new Date(next.expiresAt),next.revoked]);return q.rows[0]?.saved===true;}});
   await c.query('COMMIT');return value;
  }catch{await c.query('ROLLBACK').catch(()=>undefined);throw Error('bff_transaction_failed');}finally{c.release();}
 }
}
