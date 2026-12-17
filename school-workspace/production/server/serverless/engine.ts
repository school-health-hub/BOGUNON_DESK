import {randomBytes} from 'node:crypto';
import {sameSecret} from '../../../auth/server/flow.js';
import {validateSession} from '../../../auth/server/session.js';
import type {SecretSession} from '../../../auth/server/ports.js';
import {RecordCipher,hash,type RecordDatabase,type LockedRecord} from './kv.js';
import type {PersistentIdentityProvider} from './provider.js';
export const ORIGIN='https://bogunon-workspace.vercel.app';
export const SESSION='__Host-ws_session',FLOW='__Host-ws_flow';
const random=()=>randomBytes(32).toString('base64url');
const cookie=(name:string,value:string,age:number)=>`${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
const handle=(s:string|undefined)=>{if(!s||!/^[A-Za-z0-9_-]{43}$/.test(s))throw Error('invalid_handle');return s;};
export interface RequestContext {origin:string|null;cookies:Record<string,string|undefined>;csrf?:string;expectedGeneration?:number}
export interface Reply {status:number;body:Record<string,unknown>;cookies?:string[];location?:string}
export interface SessionData {secret:SecretSession;csrf:string;generation:number;schoolId?:string;hardExpiresAt:number}
interface FlowData {id:string;state:string;pkce:Record<string,string>}
export type BusinessOperation=(s:SessionData,body:unknown)=>Promise<{value:unknown;schoolId?:string;switchSchool?:boolean}>;
const denied=(status=403):Reply=>({status,body:{message:status===401?'다시 로그인해 주세요.':'공동 공간 요청을 확인해 주세요.'}});
export class ServerlessWorkspaceBff {
 constructor(private db:RecordDatabase,private cipher:RecordCipher,private provider:PersistentIdentityProvider,
  private business:BusinessOperation,private now=Date.now){}
 private origin(r:RequestContext){if(r.origin!==ORIGIN)throw Error('origin_denied');}
 private async write(lock:LockedRecord,namespace:'flow'|'session',key:string,value:unknown,expiresAt:number,revoked=false){
  if(!await lock.cas(lock.row?.revision??0,{expiresAt,revoked,ciphertext:revoked?null:this.cipher.seal(namespace,key,value)}))throw Error('stale_bff_write');
 }
 async begin(req:RequestContext):Promise<Reply>{try{
  this.origin(req);
  if(req.cookies[SESSION]){const signedOut=await this.logout(req);if(signedOut.status!==200)return signedOut;}
  if(req.cookies[FLOW]){const key=hash(handle(req.cookies[FLOW]));await this.db.locked('flow',key,async l=>{if(l.row&&!l.row.revoked)await this.write(l,'flow',key,null,l.row.expiresAt,true);});}
  const binding=random(),key=hash(binding),flow={id:random(),state:random()},redirect=new URL('/auth/workspace/callback',ORIGIN);
  redirect.searchParams.set('ws_flow',flow.id);redirect.searchParams.set('ws_state',flow.state);
  const start=await this.provider.begin(redirect.href);
  await this.db.locked('flow',key,l=>this.write(l,'flow',key,{...flow,pkce:start.pkce},this.now()+300000));
  return{status:200,body:{authorizationUrl:start.authorizationUrl},cookies:[cookie(FLOW,binding,300),cookie(SESSION,'',0)]};
 }catch{return denied();}}
 async callback(raw:string,cookies:RequestContext['cookies']):Promise<Reply>{try{
  const key=hash(handle(cookies[FLOW])),u=new URL(raw),names=[...u.searchParams.keys()];
  if(u.origin!==ORIGIN||u.pathname!=='/auth/workspace/callback'||u.hash||u.username||u.password||raw.length>8192||new Set(names).size!==names.length||names.some(k=>!['code','error','ws_flow','ws_state'].includes(k)))throw Error();
  const code=u.searchParams.get('code');
  const claimed=await this.db.locked('flow',key,async l=>{
   if(!l.row||l.row.revoked||l.row.expiresAt<=this.now()||!l.row.ciphertext)return null;
   const f=this.cipher.open<FlowData>('flow',key,l.row.ciphertext);
   if(!sameSecret(f.id,u.searchParams.get('ws_flow')??'')||!sameSecret(f.state,u.searchParams.get('ws_state')??''))return null;
   if(!u.searchParams.has('error')&&(!code||code.length>2048||!/^[A-Za-z0-9._~-]+$/.test(code)))return null;
   await this.write(l,'flow',key,null,l.row.expiresAt,true);return f;
  }); // Commit one-time consumption BEFORE exchanging with Auth. Failure requires a new login.
  if(!claimed||u.searchParams.has('error')||!code)return {...denied(),cookies:[cookie(FLOW,'',0)]};
  const secret=validateSession(await this.provider.exchange(claimed.pkce,code));if(secret.expiresAt<=this.now())throw Error();
  const binding=random(),sessionKey=hash(binding),data:SessionData={secret,csrf:random(),generation:0,hardExpiresAt:this.now()+43200000};
  await this.db.locked('session',sessionKey,l=>this.write(l,'session',sessionKey,data,data.hardExpiresAt));
  return{status:303,body:{},location:'/',cookies:[cookie(SESSION,binding,43200),cookie(FLOW,'',0)]};
 }catch{return {...denied(),cookies:[cookie(FLOW,'',0)]};}}
 private read(lock:LockedRecord,key:string):SessionData|null{
  if(!lock.row||lock.row.revoked||lock.row.expiresAt<=this.now()||!lock.row.ciphertext)return null;
  const s=this.cipher.open<SessionData>('session',key,lock.row.ciphertext);validateSession(s.secret);
  if(s.hardExpiresAt!==lock.row.expiresAt||!Number.isSafeInteger(s.generation)||s.generation<0||!/^[A-Za-z0-9_-]{43}$/.test(s.csrf)||s.schoolId&&!/^[0-9a-f-]{36}$/i.test(s.schoolId))throw Error();return s;
 }
 async bootstrap(req:RequestContext):Promise<Reply>{try{this.origin(req);if(!req.cookies[SESSION])return {status:200,body:{value:{mode:'production',connected:true,generation:0},csrf:'',generation:0}};
  const key=hash(handle(req.cookies[SESSION]));return await this.db.locked('session',key,async l=>{const s=this.read(l,key);return s?{status:200,body:{value:{mode:'production',connected:true,generation:s.generation},csrf:s.csrf,generation:s.generation}}:denied(401);});
 }catch{return denied(401);}}
 async logout(req:RequestContext):Promise<Reply>{try{this.origin(req);if(!req.cookies[SESSION])return {status:200,body:{},cookies:[cookie(SESSION,'',0),cookie(FLOW,'',0)]};
  const key=hash(handle(req.cookies[SESSION]));const secret=await this.db.locked('session',key,async l=>{
   const s=this.read(l,key);if(!s||!sameSecret(s.csrf,req.csrf??''))return null;
   await this.write(l,'session',key,null,s.hardExpiresAt,true);return s.secret;
  });
  if(!secret)return denied(401);
  const confirmed=await this.provider.revoke(secret).catch(()=>false);
  return{status:200,body:{value:{workspace:{phase:'signed_out'},directory:[],self:{memberships:[],space_requests:[]},transfers:[]},remoteRevocation:confirmed?'confirmed':'unconfirmed'},cookies:[cookie(SESSION,'',0),cookie(FLOW,'',0)]};
 }catch{return denied();}}
 async request(req:RequestContext,body:unknown):Promise<Reply>{if(req.origin!==ORIGIN)return denied();try{this.origin(req);const key=hash(handle(req.cookies[SESSION]));
  return await this.db.locked('session',key,async l=>{
   let s:SessionData|null;try{s=this.read(l,key);}catch{s=null;}
   if(!s){if(l.row&&!l.row.revoked)await this.write(l,'session',key,null,l.row.expiresAt,true);return denied(401);}
   if(!sameSecret(s.csrf,req.csrf??''))return denied();
   if(req.expectedGeneration!==s.generation)return {status:409,body:{message:'학교 연결 상태를 새로 확인해 주세요.',generation:s.generation}};
   if(s.secret.expiresAt<=this.now()+30000){
    try{const next=validateSession(await this.provider.refresh(s.secret));if(next.userId!==s.secret.userId||next.expiresAt<=this.now())throw Error();s.secret=next;}
    catch{await this.write(l,'session',key,null,s.hardExpiresAt,true);return {...denied(401),cookies:[cookie(SESSION,'',0)]};}
   }
   try{const result=await this.business(s,body);if(result.switchSchool){s.schoolId=result.schoolId;s.generation++;}
    await this.write(l,'session',key,s,s.hardExpiresAt);
    return{status:200,body:{value:result.value,csrf:s.csrf,generation:s.generation}};
   }catch(e){if(e instanceof Error&&e.message==='session_expired'){await this.write(l,'session',key,null,s.hardExpiresAt,true);return {...denied(401),cookies:[cookie(SESSION,'',0)]};}
    await this.write(l,'session',key,s,s.hardExpiresAt);return {status:503,body:{message:'학교 공유 연결을 확인한 후 다시 시도해 주세요.'}};}
  });
 }catch{return {status:503,body:{message:'학교 공유 연결을 확인한 후 다시 시도해 주세요.'}};}}
}
