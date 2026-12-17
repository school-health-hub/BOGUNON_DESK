/** Main-only reference transport. Do not expose this instance, bearer or grant to Renderer. */
import type {DesktopOperation,DesktopSessionView,AccessState,DesktopCode} from '../workspace-desktop-protocol.js';
export interface MainAccountContext {userId:string;accessToken:string;signal:AbortSignal}
export interface MainAccountPort {withSession<T>(work:(context:MainAccountContext)=>Promise<T>):Promise<T>}
const ORIGIN='https://bogunon.vercel.app',SESSION='/api/desktop/workspace/session',COMMAND='/api/desktop/workspace';
export class DesktopClientError extends Error{constructor(readonly code:DesktopCode){super(code);}}
type View=DesktopSessionView&{access:AccessState};
export class DesktopWorkspaceClient{
 private grant:string|undefined;private view:View|undefined;private userId:string|undefined;
 private scope=new AbortController();private tail:Promise<unknown>=Promise.resolve();private disposed=false;
 constructor(private account:MainAccountPort,private wire:typeof fetch=fetch){}
 invalidate(){this.scope.abort();this.scope=new AbortController();this.grant=undefined;this.view=undefined;this.userId=undefined;}
 dispose(){this.disposed=true;this.invalidate();}
 private serial<T>(work:()=>Promise<T>):Promise<T>{const next=this.tail.then(work);this.tail=next.catch(()=>undefined);return next;}
 private async send(context:MainAccountContext,path:typeof SESSION|typeof COMMAND,body:unknown,grant?:string):Promise<Record<string,unknown>>{
  if(this.disposed||context.signal.aborted)throw new DesktopClientError('UNAUTHENTICATED');
  const owned=this.scope,headers:Record<string,string>={'Content-Type':'application/json',Authorization:'Bearer '+context.accessToken};
  if(grant)headers['X-Bogunon-Desktop-Session']=grant;
  let response:Response;
  try{response=await this.wire(ORIGIN+path,{method:'POST',headers,body:JSON.stringify(body),credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.any([owned.signal,context.signal,AbortSignal.timeout(15000)])});}
  catch{throw new DesktopClientError(owned.signal.aborted||context.signal.aborted?'STALE':'OUTCOME_UNKNOWN');}
  if(response.redirected)throw new DesktopClientError('NETWORK');
  const reader=response.body?.getReader(),parts:Uint8Array[]=[];let size=0;
  if(reader)try{for(;;){const r=await reader.read();if(r.done)break;size+=r.value['length'];if(size>4*1024*1024){await reader.cancel();throw new DesktopClientError('NETWORK');}parts.push(r.value);}}finally{reader.releaseLock();}
  if(owned.signal.aborted||context.signal.aborted||this.disposed)throw new DesktopClientError('STALE');
  let value:Record<string,unknown>;
  try{const text=new TextDecoder().decode(Buffer.concat(parts));value=JSON.parse(text) as Record<string,unknown>;}catch{throw new DesktopClientError('NETWORK');}
  if(!value||typeof value!=='object')throw new DesktopClientError('NETWORK');
  if(!response.ok||value['ok']!==true){
   const code=(value['error'] as {code?:unknown}|undefined)?.code;
   const allowed:DesktopCode[]=['CLOSED','INPUT','UNAUTHENTICATED','DENIED','STALE','CONFLICT','NETWORK','OUTCOME_UNKNOWN','ALREADY_PROCESSED','RATE_LIMIT'];
   throw new DesktopClientError(allowed.includes(code as DesktopCode)?code as DesktopCode:'NETWORK');
  }
  return value;
 }
 private async ensure(context:MainAccountContext){
  if(this.userId!==context.userId){this.invalidate();this.userId=context.userId;}
  if(this.grant&&this.view&&this.view.expiresAt>Date.now()+30000)return;
  const grant=this.grant&&this.view?this.grant:undefined; // Server owns lease expiry; renew an existing grant before ever replacing its school context.
  const reply=await this.send(context,SESSION,grant?{action:'renew',generation:this.view!.generation}:{action:'exchange'},grant);
  const v=reply['value'] as View&{sessionToken?:unknown};
  if(!v||v.protocolVersion!==1||v.userId!==context.userId||!Number.isSafeInteger(v.generation)||v.generation<0||!Number.isFinite(v.expiresAt)||v.expiresAt<=Date.now()||v.expiresAt>v.hardExpiresAt||!v.access)throw new DesktopClientError('NETWORK');
  if(!grant&&(typeof v.sessionToken!=='string'||!/^dws1_[A-Za-z0-9_-]{43}$/.test(v.sessionToken)))throw new DesktopClientError('NETWORK');
  this.grant=grant??String(v.sessionToken);
  this.view={protocolVersion:1,userId:v.userId,generation:v.generation,schoolId:v.schoolId,expiresAt:v.expiresAt,hardExpiresAt:v.hardExpiresAt,access:v.access};
 }
 connect():Promise<View>{return this.serial(()=>this.account.withSession(async context=>{
  const existing=!!this.grant;await this.ensure(context);
  if(existing){const reply=await this.send(context,SESSION,{action:'status',generation:this.view!.generation},this.grant);const value=reply['value'] as View;
   if(value.userId!==context.userId||value.generation!==this.view!.generation||!value.access)throw new DesktopClientError('STALE');
   this.view={...this.view!,access:value.access,expiresAt:value.expiresAt};
  }
  return structuredClone(this.view!);
 }));}
 command(operation:DesktopOperation,requestId:string):Promise<unknown>{
  return this.serial(()=>this.account.withSession(async context=>{
   await this.ensure(context);
   try{
    const reply=await this.send(context,COMMAND,{generation:this.view!.generation,requestId,operation},this.grant);
    if(reply['requestId']!==requestId||!Number.isSafeInteger(reply['generation'])||Number(reply['generation'])<this.view!.generation)throw new DesktopClientError('STALE');
    this.view!.generation=Number(reply['generation']);
    if(operation.kind==='workspace'&&operation.group==='school'&&operation.method==='selectSchool')this.view!.schoolId=String(operation.input['school']);
    return reply['value'];
   }catch(error){if(error instanceof DesktopClientError&&['UNAUTHENTICATED','DENIED','STALE','CLOSED'].includes(error.code))this.invalidate();throw error;}
  }));
 }
 logout():Promise<void>{
  return this.serial(()=>this.account.withSession(async context=>{
   try{if(this.grant&&this.view&&this.userId===context.userId)await this.send(context,SESSION,{action:'logout',generation:this.view.generation},this.grant);}
   finally{this.invalidate();}
  }));
 }
}
