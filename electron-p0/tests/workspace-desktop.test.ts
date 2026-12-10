import {describe,it,expect,vi} from 'vitest';
import {DesktopHostedRuntime,registerDesktopWorkspace,allowedDesktopRequest,parseDesktopConfig} from '../main/workspace-desktop';
import type {AccountService} from '../main/account-service';
import type {AccountState} from '../account-protocol';
const USER='10000000-0000-4000-8000-000000000001',SCHOOL='30000000-0000-4000-8000-000000000001';
function fixture(){
 let invalidator=()=>{},signedIn=true,failCode='',generation=0;const bodies:Record<string,unknown>[]=[];
 const account:Pick<AccountService,'calendarStatus'|'withCalendarSession'|'subscribeCalendar'|'signIn'|'signOut'>={
  calendarStatus:async()=>({configured:true,status:signedIn?'signedIn':'signedOut',identity:signedIn?{accountId:USER,epoch:1}:null}),
  withCalendarSession:async(identity,work)=>{expect(identity.accountId).toBe(USER);return work({userId:USER,accessToken:'SYNTHETIC_ACCESS_TOKEN',signal:new AbortController().signal});},
  subscribeCalendar:fn=>{invalidator=fn;return()=>{invalidator=()=>{};return true;};},
  signIn:vi.fn(async()=>({} as AccountState)),signOut:vi.fn(async()=>{signedIn=false;invalidator();return {} as AccountState;}),
 };
 const access={schools:[{id:SCHOOL,name:'합성 학교',role:'SCHOOL_ADMIN',status:'active',from:'2026-01-01T00:00:00Z',until:null}],capabilities:[]};
 const wire=vi.fn<typeof fetch>().mockImplementation(async(input,init)=>{
  expect(allowedDesktopRequest(String(input),init?.method??'')).toBe(true);
  const headers=new Headers(init?.headers);expect(headers.get('authorization')).toBe('Bearer SYNTHETIC_ACCESS_TOKEN');expect(headers.get('cookie')).toBeNull();expect(init?.credentials).toBe('omit');expect(init?.redirect).toBe('error');
  const body=JSON.parse(String(init?.body)) as Record<string,unknown>;bodies.push(body);
  if(failCode){const code=failCode;failCode='';return Response.json({ok:false,error:{code}},{status:code==='DENIED'?403:503});}
  const view={protocolVersion:1,userId:USER,generation,schoolId:SCHOOL,expiresAt:Date.now()+600000,hardExpiresAt:Date.now()+43200000,access};
  if(body.action)return Response.json({ok:true,value:body.action==='logout'?{revoked:true}:{...view,...(body.action==='exchange'?{sessionToken:'dws1_'+'a'.repeat(43)}:{})}});
  const op=body.operation as {kind:string;group:string;method:string;input:Record<string,unknown>};
  if(op.method==='selectSchool')generation++;
  return Response.json({ok:true,generation,requestId:body.requestId,value:op.group==='school'?{selected:SCHOOL,workspace:{phase:'approved',context:{role:'SCHOOL_ADMIN'}},directory:[],self:{memberships:[],space_requests:[]},transfers:[]}:{phase:'ready',input:op.input}});
 });
 const runtime=new DesktopHostedRuntime(account,{version:1,enabled:true,origin:'https://bogunon.vercel.app'},wire);
 return {runtime,wire,bodies,account,fail:(code:string)=>{failCode=code;},invalidate:()=>invalidator()};
}
describe('DESK Main direct WEB runtime',()=>{
 it.each(['https://bogunon.vercel.app/api/desktop/workspace','https://bogunon.vercel.app/api/desktop/workspace/session'])('permits only fixed purpose endpoint %s',url=>expect(allowedDesktopRequest(url,'POST')).toBe(true));
 it.each(['http://bogunon.vercel.app/api/desktop/workspace','https://bogunon.vercel.app.evil.test/api/desktop/workspace','https://x@bogunon.vercel.app/api/desktop/workspace','https://bogunon.vercel.app/api/desktop/workspace?url=x','https://bogunon.vercel.app/api/workspace','https://bogunon.vercel.app/api/desktop/workspace/x'])('rejects arbitrary egress %s',url=>expect(allowedDesktopRequest(url,'POST')).toBe(false));
 it('defaults deployment CLOSED and rejects a caller-selected API host',()=>{
  expect(parseDesktopConfig(null).enabled).toBe(false);expect(parseDesktopConfig({version:1,enabled:true,origin:'https://evil.test'}).enabled).toBe(false);
 });
 it('reuses the existing account session while exposing only safe status and business data',async()=>{
  const f=fixture(),status=await f.runtime.status();expect(status.connected).toBe(true);expect(JSON.stringify(status)).not.toMatch(/SYNTHETIC_ACCESS_TOKEN|dws1_/);
  await f.runtime.call('school','selectSchool',{school:SCHOOL});await f.runtime.call('tasks','createTask',{school:SCHOOL,title:'합성 업무',request_id:crypto.randomUUID()});
  expect(f.bodies.filter(b=>'operation'in b)).toHaveLength(2);
  expect((f.bodies.at(-1)!.operation as {method:string}).method).toBe('createTask');await f.runtime.dispose();
 });
 it('retains selected period/instructor inputs and uses server membership again before local export',async()=>{
  const f=fixture(),period=crypto.randomUUID();await f.runtime.status();await f.runtime.call('school','selectSchool',{school:SCHOOL});await f.runtime.instructorBoard(SCHOOL,'2026-05',period);
  const body=f.bodies.at(-1)!.operation as {input:{budgetPeriodId:string}};expect(body.input.budgetPeriodId).toBe(period);
  expect((await f.runtime.authorizeInstructor(SCHOOL)).user).toBe(USER);await f.runtime.dispose();
 });
 it('does not implement account management as a native write path',async()=>{
  const f=fixture();await expect(f.runtime.call('school','setRole',{role:'SCHOOL_ADMIN'})).rejects.toMatchObject({code:'DENIED'});expect(f.wire).not.toHaveBeenCalled();
 });
 it('blocks duplicate uncertain payloads until an explicit successful re-read',async()=>{
  const f=fixture(),input={school:SCHOOL,title:'한 건만',request_id:crypto.randomUUID()};await f.runtime.status();f.fail('OUTCOME_UNKNOWN');
  await expect(f.runtime.call('tasks','createTask',input)).rejects.toMatchObject({code:'OUTCOME_UNKNOWN'});
  const count=f.wire.mock.calls.length;await expect(f.runtime.call('tasks','createTask',{...input,request_id:crypto.randomUUID()})).rejects.toMatchObject({code:'OUTCOME_UNKNOWN'});expect(f.wire).toHaveBeenCalledTimes(count);
  await f.runtime.call('tasks','refresh',{school:SCHOOL});await f.runtime.call('tasks','createTask',{...input,request_id:crypto.randomUUID()});await f.runtime.dispose();
 });
 it('clears every shared surface on server denial and existing account notifications',async()=>{
  const f=fixture(),changed=vi.fn();f.runtime.subscribe(changed);await f.runtime.status();f.fail('DENIED');
  await expect(f.runtime.call('tasks','refresh',{school:SCHOOL})).rejects.toMatchObject({code:'DENIED'});expect(changed).toHaveBeenCalledTimes(1);f.invalidate();expect(changed).toHaveBeenCalledTimes(2);await f.runtime.dispose();
 });
 it('also clears all shared panels when a planning/academic permission is revoked',async()=>{
  const f=fixture(),changed=vi.fn();f.runtime.subscribe(changed);await f.runtime.status();f.fail('DENIED');await expect(f.runtime.extra('conditions',{school:SCHOOL})).rejects.toMatchObject({code:'DENIED'});expect(changed).toHaveBeenCalledOnce();await f.runtime.dispose();
 });
 it('renews the existing grant when its cached lease time passes, preserving school generation',async()=>{
  const clock=vi.spyOn(Date,'now');const start=Date.now();clock.mockReturnValue(start);
  const f=fixture();try{await f.runtime.status();await f.runtime.call('school','selectSchool',{school:SCHOOL});clock.mockReturnValue(start+600001);
   await f.runtime.call('tasks','refresh',{school:SCHOOL});expect(f.bodies.filter(b=>b.action==='exchange')).toHaveLength(1);expect(f.bodies.some(b=>b.action==='renew'&&b.generation===1)).toBe(true);
  }finally{clock.mockRestore();await f.runtime.dispose();}
 });
 it('owns exact IPC channels, rejects a spoofed sender and removes its handlers',async()=>{
  const f=fixture(),handlers=new Map<string,(e:{sender:unknown;senderFrame:unknown},...a:unknown[])=>Promise<unknown>>(),contents={mainFrame:{},getURL:()=> 'file:///qa/index.html',send:vi.fn()};
  const registration=registerDesktopWorkspace({handle:(c,h)=>{handlers.set(c,h);},removeHandler:c=>{handlers.delete(c);}},contents,contents.getURL(),f.runtime);
  await expect(handlers.get('p2:desktop-workspace:status')!({sender:{},senderFrame:contents.mainFrame})).rejects.toThrow();
  await expect(handlers.get('p2:desktop-workspace:tasks:createTask')!({sender:contents,senderFrame:contents.mainFrame},{},{})).rejects.toThrow();
  expect(f.wire).not.toHaveBeenCalled();await registration.dispose();await registration.dispose();expect(handlers.size).toBe(0);
 });
});
