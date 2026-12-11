import {healthInputs,healthStatus,healthBoard,importPreview,HEALTH_METHODS,HEALTH_READ,type HealthMethod} from '../workspace-health-protocol.js';
import {z} from 'zod';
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
type AccountPort=Pick<AccountService,'calendarStatus'|'withCalendarSession'|'subscribeCalendar'|'signIn'|'signOut'>;
export class DesktopHostedRuntime{
 private client:DesktopWorkspaceClient;private epoch=0;private disposed=false;
 private unsubscribe:()=>void;private listeners=new Set<()=>void>();private uncertain=new Set<string>();private healthUncertain=new Set<string>();
 constructor(private account:AccountPort,readonly config:DesktopConfig,wire:typeof fetch=fetch){
  this.client=new DesktopWorkspaceClient({withSession:async work=>{const s=await account.calendarStatus();if(!s.identity)throw new DesktopClientError('UNAUTHENTICATED');return account.withCalendarSession(s.identity,work);}},wire);
  this.unsubscribe=account.subscribeCalendar(()=>this.invalidate());
 }
 private invalidate(){this.client.invalidate();this.uncertain.clear();this.healthUncertain.clear();this.epoch++;for(const fn of this.listeners)fn();}
 subscribe(fn:()=>void){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
 private checked(){if(this.disposed)throw new DesktopClientError('STALE');if(!this.config.enabled)throw new DesktopClientError('CLOSED');}
 async status():Promise<DesktopConnectionStatus>{
  const a=await this.account.calendarStatus(),base={transport:'desktop-api' as const,configured:this.config.enabled,accountStatus:a.status,generation:this.epoch};
  if(!this.config.enabled)return {...base,mode:'disabled',connected:false,message:message('CLOSED')};
  if(!a.identity)return {...base,mode:'production',connected:false,message:message('UNAUTHENTICATED')};
  try{this.checked();const view=await this.client.connect();return {...base,mode:'production',connected:true,message:'BOGUNON · 학교 공동 업무',userId:view.userId,access:view.access};}
  catch(error){const code=error instanceof DesktopClientError?error.code:'NETWORK';return {...base,mode:'unavailable',connected:false,message:message(code)};}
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
 async health(method:HealthMethod,raw:Record<string,unknown>){
  this.checked();if(!HEALTH_METHODS.includes(method))throw new DesktopClientError('INPUT');
  const parsed=healthInputs[method].safeParse(raw);if(!parsed.success)throw new DesktopClientError('INPUT');
  const args=parsed.data as Record<string,unknown>,write=!HEALTH_READ.has(method),scope='health:'+String(args.school)+':';
  const fingerprint=scope+createHash('sha256').update(JSON.stringify({method,...Object.fromEntries(Object.entries(args).filter(([key])=>key!=='request'))})).digest('hex');
  if(write&&this.healthUncertain.has(fingerprint))throw new DesktopClientError('OUTCOME_UNKNOWN');
  const ticket=this.epoch,requestId=write?String(args.request):randomUUID();
  try{
   const value=await this.client.command({kind:'health',method,input:args},requestId);
   if(ticket!==this.epoch||this.disposed)throw new DesktopClientError('STALE');
   let result:unknown;
   try{result=method==='status'?healthStatus.parse(value):method==='read'?healthBoard.parse(value):method==='preview_import'?importPreview.parse(value):method==='delegate_use'?z.object({ok:z.literal(true)}).parse(value):method==='commit_import'?z.object({imported:z.number().int().nonnegative(),quantity:z.number()}).parse(value):z.object({id:z.uuid()}).parse(value);}
   catch{throw new DesktopClientError(write?'OUTCOME_UNKNOWN':'NETWORK');}
   if(method==='read'||method==='status')for(const key of this.healthUncertain)if(key.startsWith(scope))this.healthUncertain.delete(key);
   return result;
  }catch(error){
   if(write&&error instanceof DesktopClientError&&['NETWORK','OUTCOME_UNKNOWN','ALREADY_PROCESSED'].includes(error.code))this.healthUncertain.add(fingerprint);
   if(error instanceof DesktopClientError&&['UNAUTHENTICATED','DENIED','STALE','CLOSED'].includes(error.code))this.invalidate();
   throw error;
  }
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
 for(const method of HEALTH_METHODS)add('health:'+method,1,async arg=>{try{return {ok:true,value:await runtime.health(method,input(arg))};}catch(error){const code:DesktopCode=error instanceof DesktopClientError?error.code:'NETWORK';return {ok:false,error:{code,message:message(code)}};}});
 const unsubscribe=runtime.subscribe(()=>contents.send?.('p2:desktop-workspace:changed'));
 return {dispose:async()=>{if(disposed)return;disposed=true;unsubscribe();for(const channel of channels)ipc.removeHandler(channel);await runtime.dispose();}};
}
