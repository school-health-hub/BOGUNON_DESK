import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import type {AccountService} from './account-service.js';
import {assertSender} from './policy.js';
import {WORKSPACE_METHODS} from '../workspace-protocol.js';
import {DESKTOP_EXTRA_KINDS,type DesktopConnectionStatus,type DesktopOperation,type DesktopCode} from '../workspace-desktop-protocol.js';
import {DesktopWorkspaceClient,DesktopClientError} from './workspace-desktop-client.js';
export interface DesktopConfig{version:1;enabled:boolean;origin:'https://bogunon.vercel.app'}
export function parseDesktopConfig(raw:unknown):DesktopConfig{
 const v=raw as Partial<DesktopConfig>|null;
 if(!v||Object.keys(v).sort().join()!=='enabled,origin,version'||v.version!==1||typeof v.enabled!=='boolean'||v.origin!=='https://bogunon.vercel.app')return {version:1,enabled:false,origin:'https://bogunon.vercel.app'};
 return v as DesktopConfig;
}
export async function readDesktopConfig(appPath:string){try{const text=await readFile(join(appPath,'workspace-desktop.json'),'utf8');if(text.length>4096)throw Error();return parseDesktopConfig(JSON.parse(text));}catch{return parseDesktopConfig(null);}}
export function allowedDesktopRequest(raw:string,method:string){try{const u=new URL(raw);return method==='POST'&&u.origin==='https://bogunon.vercel.app'&&!u.username&&!u.password&&!u.search&&!u.hash&&['/api/desktop/workspace','/api/desktop/workspace/session'].includes(u.pathname);}catch{return false;}}
const blank=()=>({workspace:{phase:'signed_out'},directory:[],self:{memberships:[],space_requests:[]},transfers:[]});
const message=(code:string)=>code==='CLOSED'?'WEB 운영 API 연결 준비 중입니다. 개인 업무는 계속 사용할 수 있습니다.':code==='UNAUTHENTICATED'?'BOGUNON 계정에 로그인해 주세요.':code==='OUTCOME_UNKNOWN'||code==='ALREADY_PROCESSED'?'저장 결과를 다시 확인해 주세요. 중복 저장하지 않고 최신 자료를 조회합니다.':code==='CONFLICT'||code==='STALE'?'학교 또는 자료가 변경됐습니다. 새로고침해 주세요.':'학교 이용 권한과 서버 연결을 확인해 주세요.';
class AccountSessionUnavailable extends DesktopClientError{constructor(){super('UNAUTHENTICATED');}}
type AccountPort=Pick<AccountService,'calendarStatus'|'withCalendarSession'|'subscribeCalendar'|'signIn'|'signOut'>&Partial<Pick<AccountService,'refresh'|'status'|'recordWorkspaceConnection'>>;
export class DesktopHostedRuntime{
 private client:DesktopWorkspaceClient;private epoch=0;private disposed=false;
 private unsubscribe:()=>void;private listeners=new Set<()=>void>();private uncertain=new Set<string>();
 constructor(private account:AccountPort,readonly config:DesktopConfig,wire:typeof fetch=fetch){
  this.client=new DesktopWorkspaceClient({withSession:async work=>{const s=await account.calendarStatus();if(!s.identity)throw new DesktopClientError('UNAUTHENTICATED');try{return await account.withCalendarSession(s.identity,work);}catch(error){if((error as {code?:unknown})?.code===401)throw new AccountSessionUnavailable();throw error;}}},wire);
  this.unsubscribe=account.subscribeCalendar(()=>this.invalidate());
 }
 private invalidate(){this.client.invalidate();this.uncertain.clear();this.epoch++;for(const fn of this.listeners)fn();}
 subscribe(fn:()=>void){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
 private checked(){if(this.disposed)throw new DesktopClientError('STALE');if(!this.config.enabled)throw new DesktopClientError('CLOSED');}
 async status():Promise<DesktopConnectionStatus>{
  let a=await this.account.calendarStatus();
  // Recheck a retained session after transient verification failure. Do not
  // start OAuth, retry uncertain writes or replace an active login attempt.
  if(this.config.enabled&&this.account.refresh&&['temporaryError','expired'].includes(a.status)){
   await this.account.refresh();a=await this.account.calendarStatus();
  }
  const accountState=await this.account.status?.(),diagnostic=accountState?.diagnostic;
  const base={transport:'desktop-api' as const,configured:this.config.enabled&&a.configured,accountStatus:a.status,generation:this.epoch,...(diagnostic?{accountDiagnostic:diagnostic}:{})};
  if(!this.config.enabled)return {...base,mode:'disabled',connected:false,message:message('CLOSED')};
  if(!a.identity){
   const code=diagnostic?.code;
   const text=a.status==='signingIn'?'브라우저 로그인 응답을 확인하고 있습니다.':a.status==='storageError'?'Windows 보안 저장소에서 계정 세션을 확인하지 못했습니다. 기존 파일은 유지됩니다.':code==='SESSION_EXCHANGE_FAILED'?'로그인 응답은 받았지만 계정 세션 교환을 완료하지 못했습니다.':code==='CALLBACK_REJECTED'?'브라우저에서 계정 연결이 승인되지 않았습니다.':code==='NETWORK_UNAVAILABLE'||a.status==='temporaryError'?'계정 세션을 서버에서 확인하지 못했습니다. 연결 다시 확인은 저장된 세션을 재검증합니다.':a.status==='expired'?'저장된 계정 세션의 유효성을 확인하지 못했습니다.':message('UNAUTHENTICATED');
   return {...base,mode:'production',connected:false,connectionStage:'account' as const,message:text};
  }
  try{this.checked();const view=await this.client.connect();this.account.recordWorkspaceConnection?.('ready');return {...base,accountDiagnostic:(await this.account.status?.())?.diagnostic??diagnostic,mode:'production',connected:true,message:'BOGUNON · 학교 공동 업무',userId:view.userId,access:view.access};}
  catch(error){const code=error instanceof DesktopClientError?error.code:'NETWORK';if(!(error instanceof AccountSessionUnavailable))this.account.recordWorkspaceConnection?.(code==='DENIED'?'denied':'failed');return {...base,accountDiagnostic:(await this.account.status?.())?.diagnostic??diagnostic,mode:'unavailable',connected:false,connectionStage:error instanceof AccountSessionUnavailable?'account' as const:code==='DENIED'?'membership' as const:'grant' as const,connectionError:code,message:error instanceof AccountSessionUnavailable?'저장된 BOGUNON 계정 세션을 서버에서 재검증하지 못했습니다. 기존 보안 저장소는 유지됩니다.':code==='DENIED'?'BOGUNON 계정은 연결됐지만 학교 역할·이용기간·접근권한 확인이 필요합니다.':code==='UNAUTHENTICATED'?'BOGUNON 계정은 연결됐지만 학교 서버의 Desktop 세션 교환이 거부됐습니다.':message(code)};}
 }
 async call(group:keyof typeof WORKSPACE_METHODS,method:string,input:Record<string,unknown>){
  this.checked();
  if(group==='school'&&method==='signIn'){await this.account.signIn();return blank();}
  if(group==='school'&&method==='signOut'){try{await this.client.logout();}finally{await this.account.signOut();this.epoch++;}return blank();}
  if(group==='school'&&!['state','refresh','selectSchool'].includes(method)||group==='instructor'&&method==='link')throw new DesktopClientError('DENIED');
  const requestId=typeof input.request_id==='string'?input.request_id:randomUUID();
  if(group==='school'&&method==='selectSchool')this.epoch++;
  const write=group!=='school'&&!['selectSchool','refresh','getTask','getEvent','getHandover','getItem','read','history','eventHistory','handoverHistory'].includes(method);
  const fingerprint=createHash('sha256').update(JSON.stringify({group,method,...Object.fromEntries(Object.entries(input).filter(([key])=>key!=='request_id'))})).digest('hex');
  if(write&&this.uncertain.has(fingerprint))throw new DesktopClientError('OUTCOME_UNKNOWN');
  const ticket=this.epoch;
  try{
   const result=await this.client.command({kind:'workspace',group,method,input},requestId);
   if(ticket!==this.epoch||this.disposed)throw new DesktopClientError('STALE');
   if(!write&&result&&typeof result==='object'&&('phase'in result&&result.phase==='ready'||'workspace'in result&&(result.workspace as {phase?:string})?.phase==='approved'))this.uncertain.clear();
   return result;
  }catch(error){
   if(write&&error instanceof DesktopClientError&&['NETWORK','OUTCOME_UNKNOWN','ALREADY_PROCESSED'].includes(error.code))this.uncertain.add(fingerprint);
   if(error instanceof DesktopClientError&&['UNAUTHENTICATED','DENIED','STALE','CLOSED'].includes(error.code))this.invalidate();
   throw error;
  }
 }
 async extra(method:keyof typeof DESKTOP_EXTRA_KINDS,input:Record<string,unknown>){
  this.checked();const requestId=typeof input.request==='string'?input.request:randomUUID();
  const ticket=this.epoch;try{const result=await this.client.command({kind:DESKTOP_EXTRA_KINDS[method],input} as DesktopOperation,requestId);if(ticket!==this.epoch||this.disposed)throw new DesktopClientError('STALE');return result;}catch(error){if(error instanceof DesktopClientError&&['UNAUTHENTICATED','DENIED','STALE','CLOSED'].includes(error.code))this.invalidate();throw error;}
 }
 async authorizeInstructor(school:string){
  this.checked();const state=await this.call('school','refresh',{}) as {selected?:string;workspace:{phase:string;context?:{role?:string}}};
  const a=await this.account.calendarStatus();
  if(state.selected!==school||state.workspace.phase!=='approved'||!['SCHOOL_ADMIN','HEALTH_TEACHER'].includes(state.workspace.context?.role??'')||!a.identity)throw new DesktopClientError('DENIED');
  return {user:a.identity.accountId,generation:this.epoch};
 }
 instructorBoard(school:string,month:string,budgetPeriodId?:string){return this.call('instructor','read',{school,month,...(budgetPeriodId?{budgetPeriodId}:{})});}
 async dispose(){if(this.disposed)return;this.disposed=true;this.unsubscribe();this.listeners.clear();this.client.dispose();this.epoch++;}
}
type Event=Parameters<typeof assertSender>[0];
interface Ipc{handle(channel:string,handler:(event:Event,...args:unknown[])=>Promise<unknown>):void;removeHandler(channel:string):void}
const input=(raw:unknown)=>{if(!raw||typeof raw!=='object'||Array.isArray(raw)||JSON.stringify(raw).length>1048576)throw new DesktopClientError('INPUT');return raw as Record<string,unknown>;};
export function registerDesktopWorkspace(ipc:Ipc,contents:Parameters<typeof assertSender>[1]&{send?(channel:string):void},url:string,runtime:DesktopHostedRuntime){
 const channels:string[]=[];let disposed=false;
 const add=(name:string,arity:number,run:(arg:unknown)=>Promise<unknown>)=>{const channel='p2:desktop-workspace:'+name;channels.push(channel);ipc.handle(channel,async(event,...args)=>{
  assertSender(event,contents,url);if(disposed||args.length!==arity)throw Error('workspace_desktop_denied');
  const result=await run(args[0]);assertSender(event,contents,url);if(disposed)throw Error('workspace_desktop_stale');return result;
 });};
 add('status',0,()=>runtime.status());
 for(const [group,methods]of Object.entries(WORKSPACE_METHODS))for(const method of Object.keys(methods))add(group+':'+method,1,arg=>runtime.call(group as keyof typeof WORKSPACE_METHODS,method,input(arg)));
 for(const method of Object.keys(DESKTOP_EXTRA_KINDS))add('extra:'+method,1,async arg=>{try{return {ok:true,value:await runtime.extra(method as keyof typeof DESKTOP_EXTRA_KINDS,input(arg))};}catch(error){const code:DesktopCode=error instanceof DesktopClientError?error.code:'NETWORK';return {ok:false,error:{code,message:message(code)}};}});
 const unsubscribe=runtime.subscribe(()=>contents.send?.('p2:desktop-workspace:changed'));
 return {dispose:async()=>{if(disposed)return;disposed=true;unsubscribe();for(const channel of channels)ipc.removeHandler(channel);await runtime.dispose();}};
}
