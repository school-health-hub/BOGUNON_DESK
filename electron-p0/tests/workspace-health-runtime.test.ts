import {expect,it,vi} from 'vitest';
import {DesktopHostedRuntime,registerDesktopWorkspace} from '../main/workspace-desktop';
import type {AccountService} from '../main/account-service';
const user='10000000-0000-4000-8000-000000000001',school='30000000-0000-4000-8000-000000000001';
function setup(){
 let invalidate=()=>{},failure='';const bodies:Record<string,unknown>[]=[];
 const account:Pick<AccountService,'calendarStatus'|'withCalendarSession'|'subscribeCalendar'|'signIn'|'signOut'>={calendarStatus:async()=>({configured:true,status:'signedIn',identity:{accountId:user,epoch:1}}),withCalendarSession:async(_id,work)=>work({userId:user,accessToken:'SYNTHETIC',signal:new AbortController().signal}),subscribeCalendar:fn=>{invalidate=fn;return()=>true;},signIn:vi.fn(),signOut:vi.fn()};
 const wire:typeof fetch=async(url,init)=>{
 expect(String(url)).toMatch(/^https:\/\/bogunon.vercel.app\/api\/desktop\/workspace/);expect(init?.redirect).toBe('error');expect(init?.credentials).toBe('omit');
 const b=JSON.parse(String(init?.body));bodies.push(b);
 if(b.action)return Response.json({ok:true,value:{protocolVersion:1,userId:user,generation:0,schoolId:school,expiresAt:Date.now()+600000,hardExpiresAt:Date.now()+43200000,sessionToken:'dws1_'+'a'.repeat(43),access:{schools:[],capabilities:[]}}});
 if(failure)return Response.json({ok:false,error:{code:failure}},{status:409});
 const op=b.operation;return Response.json({ok:true,generation:0,requestId:b.requestId,value:op.method==='read'?{kind:op.input.kind,canManage:true,devices:[],checks:[]}:op.method==='status'?{available:true,role:'SCHOOL_ADMIN',canManage:true,canImport:true,canDelegate:true,sources:[],assistants:[]}:{id:user}});
 };
 const runtime=new DesktopHostedRuntime(account,{version:1,enabled:true,origin:'https://bogunon.vercel.app'},wire);
 return {runtime,bodies,invalidate,fail:(code:string)=>{failure=code;}};
}
it('uses the existing account, fixed bearer transport and bound request for health writes',async()=>{
 const f=setup(),request=crypto.randomUUID();await f.runtime.health('check_device',{school,request,device:user,version:1,on:'2026-12-11',status:'ready',note:''});
 const b=f.bodies.at(-1)!;expect(b.requestId).toBe(request);expect(b.operation).toMatchObject({kind:'health',method:'check_device',input:{school,request}});await f.runtime.dispose();
});
it('rejects authority/unknown fields without issuing a network request',async()=>{
 const f=setup();await expect(f.runtime.health('status',{school,role:'SCHOOL_ADMIN'})).rejects.toMatchObject({code:'INPUT'});expect(f.bodies).toHaveLength(0);await f.runtime.dispose();
});
it('blocks an uncertain same-payload write until a verified read; never automatically retries',async()=>{
 const f=setup(),args={school,request:crypto.randomUUID(),device:user,version:1,on:'2026-12-11',status:'ready',note:''};
 f.fail('OUTCOME_UNKNOWN');await expect(f.runtime.health('check_device',args)).rejects.toMatchObject({code:'OUTCOME_UNKNOWN'});
 const n=f.bodies.length;await expect(f.runtime.health('check_device',{...args,request:crypto.randomUUID()})).rejects.toMatchObject({code:'OUTCOME_UNKNOWN'});expect(f.bodies).toHaveLength(n);
 f.fail('');await f.runtime.health('read',{school,kind:'aed'});await f.runtime.health('check_device',{...args,request:crypto.randomUUID()});await f.runtime.dispose();
});
it('registers purpose-only channels without a generic RPC bridge',async()=>{
 const f=setup(),handlers=new Map<string,unknown>(),ipc={handle:(k:string,v:unknown)=>{handlers.set(k,v);},removeHandler:(k:string)=>{handlers.delete(k);}};
 const registered=registerDesktopWorkspace(ipc,{} as never,'file:///qa',f.runtime);
 expect(handlers.has('p2:desktop-workspace:health:commit_import')).toBe(true);expect(handlers.has('p2:desktop-workspace:health:rpc')).toBe(false);await registered.dispose();expect(handlers.size).toBe(0);
});
