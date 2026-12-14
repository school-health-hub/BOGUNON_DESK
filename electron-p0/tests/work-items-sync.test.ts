import {it,expect,vi} from 'vitest';
vi.mock('electron',()=>({ipcMain:{handle:vi.fn(),removeHandler:vi.fn()}}));
import {WorkItemsHttp,parseWorkSyncConfig,workSyncRequested,allowedWorkItemsRequest} from '../main/work-items-http';
import {WorkItemsService} from '../main/work-items-service';
import {createWorkItemsHandlers} from '../main/work-items-ipc';
import {createBogunonCalendarHandlers} from '../main/bogunon-calendar-ipc';
import {workMutation,workSnapshot,WorkSyncError} from '../work-items-protocol';
import type {AccountService} from '../main/account-service';
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',id='33333333-3333-4333-8333-333333333333',op='44444444-4444-4444-8444-444444444444';
const identity={accountId:owner,epoch:1},origin='https://desk17-synthetic.vercel.app',officialOrigin='https://app.bogunon.com';
const row={id,user_id:owner,sync_version:1,title:'synthetic',area:'healthWork',status:'planned',last_non_completed_status:'planned',priority:'normal',category:'other',scheduled_date:null,due_date:null,follow_up_date:null,memo:null,description:null,estimated_minutes:null,completed_at:null,recurrence_frequency:null,recurrence_source_id:null,recurrence_date:null};
const snapshot=()=>({events:[],tasks:[row],deletions:[],eventLinks:[],eventReminders:[],taskLinks:[],taskReminders:[],checklist:[]});
const create={operationId:op,kind:'task' as const,action:'create' as const,values:{title:'synthetic'}};
function fixture(handler:(init?:RequestInit)=>Response|Promise<Response>){
 let current={...identity},listener=()=>{},stored:Record<string,string>={};const signal=new AbortController();
 const account:Pick<AccountService,'calendarStatus'|'subscribeCalendar'|'withCalendarSession'>={calendarStatus:async()=>({configured:true,status:'signedIn' as const,identity:current}),subscribeCalendar:(fn:()=>void)=>{listener=fn;return()=>{if(listener!==fn)return false;listener=()=>{};return true;};},withCalendarSession:async<T>(expected:typeof identity,action:(ctx:{userId:string;accessToken:string;signal:AbortSignal})=>Promise<T>)=>{if(JSON.stringify(expected)!==JSON.stringify(current))throw new WorkSyncError(401,'changed');return action({userId:current.accountId,accessToken:'synthetic-only',signal:signal.signal});}};
 const fetcher=vi.fn(async(_input:unknown,init?:RequestInit)=>handler(init));
 const service=new WorkItemsService(account,new WorkItemsHttp({enabled:true,origin},fetcher as typeof fetch),{read:async()=>structuredClone(stored),write:async(entries,guard)=>{guard?.();stored=structuredClone(entries);}},()=>{},()=>1000000);
 return {service,fetcher,account:account as unknown as AccountService,switch:()=>{current={accountId:other,epoch:2};listener();},stored:()=>stored};
}
it('defaults off and accepts only the official origin and the existing Vercel origin contract',()=>{
 for(const config of [null,{}, {enabled:false,origin}])expect(parseWorkSyncConfig(config)).toBeNull();
 for(const invalid of [
  'http://app.bogunon.com','https://bogunon.com','https://other.bogunon.com',
  'https://app.bogunon.com.attacker.test','https://fake-app.bogunon.com',
  'https://app.bogunon.com:444','https://user:password@app.bogunon.com',
  officialOrigin+'/',officialOrigin+'/x',officialOrigin+'?x=1',officialOrigin+'#part',
  origin+'/x','https://desk17-synthetic.vercel.app.attacker.test','https://example.test',
 ])expect(parseWorkSyncConfig({enabled:true,origin:invalid})).toBeNull();
 for(const allowed of [origin,officialOrigin])expect(parseWorkSyncConfig({enabled:true,origin:allowed})).toEqual({enabled:true,origin:allowed});
 expect(workSyncRequested(null)).toBe(false);
 expect(workSyncRequested({enabled:false})).toBe(false);
 expect(workSyncRequested({enabled:true,origin:'invalid'})).toBe(true);
 expect(workSyncRequested({})).toBe(true);
});
it.each([origin,officialOrigin])('keeps the configured endpoint and authenticated request options for %s',async allowed=>{
 const endpoint=allowed+'/api/desktop/work-items';
 for(const method of ['GET','POST'])expect(allowedWorkItemsRequest(endpoint,method,allowed)).toBe(true);
 for(const method of ['PUT','DELETE','HEAD'])expect(allowedWorkItemsRequest(endpoint,method,allowed)).toBe(false);
 for(const path of ['/rest/v1/tasks','/api/desktop/work-items?x=1','/api/desktop/work-items/','/api/desktop/work-items#part'])
  expect(allowedWorkItemsRequest(allowed+path,'POST',allowed)).toBe(false);
 expect(allowedWorkItemsRequest(endpoint,'GET',allowed===origin?officialOrigin:origin)).toBe(false);
 const fetcher=vi.fn<typeof fetch>()
  .mockResolvedValueOnce(Response.json(snapshot()))
  .mockResolvedValueOnce(Response.json(row))
  .mockRejectedValueOnce(new TypeError('redirect denied'));
 const config=parseWorkSyncConfig({enabled:true,origin:allowed});
 expect(config).not.toBeNull();
 const http=new WorkItemsHttp(config!,fetcher);
 const context={userId:owner,accessToken:'synthetic-only',signal:new AbortController().signal};
 await expect(http.request(context)).resolves.toMatchObject(snapshot());
 await expect(http.request(context,create)).resolves.toMatchObject(row);
 await expect(http.request(context)).rejects.toMatchObject({reason:'SYNC_UNAVAILABLE'});
 expect(fetcher).toHaveBeenCalledTimes(3);
 for(const [url,options] of fetcher.mock.calls){
  expect(url).toBe(endpoint);
  expect(options).toMatchObject({credentials:'omit',redirect:'error',cache:'no-store',headers:{Authorization:'Bearer synthetic-only'}});
 }
 expect(fetcher.mock.calls[0][1]?.method).toBe('GET');
 expect(fetcher.mock.calls[1][1]).toMatchObject({method:'POST',body:JSON.stringify(create),headers:{'Content-Type':'application/json'}});
});
it('rejects ownership, version bypass, incomplete snapshot and malformed mutations',()=>{
 for(const value of [{...create,user_id:other},{...create,id},{...create,values:{user_id:other}},{operationId:op,kind:'task',action:'delete',id},{...create,action:'update',id,expectedVersion:0}])expect(()=>workMutation(value)).toThrow();
 expect(()=>workSnapshot({...snapshot(),tasks:[{...row,user_id:other}]},owner)).toThrow();
 expect(()=>workSnapshot({tasks:[]},owner)).toThrow();
 expect(()=>workSnapshot({...snapshot(),tasks:[{id,user_id:owner,sync_version:1,title:'partial'}]},owner)).toThrow();
 expect(()=>workSnapshot({...snapshot(),checklist:[{id,user_id:owner,task_id:id,title:'partial',position:0}]},owner)).toThrow();
 expect(workSnapshot({...snapshot(),deletions:[{kind:'task',item_id:id}]},owner).deletions).toHaveLength(1);
 expect(workSnapshot({...snapshot(),deletions:[{kind:'task',item_id:id}]},owner).tasks).toEqual([]);
 expect(()=>workSnapshot({...snapshot(),tasks:[row,row]},owner)).toThrow();
});
it('persists before sending and retries exact operation after a lost response',async()=>{
 let lost=true;const bodies:string[]=[];
 const f=fixture(init=>{if(init?.method==='GET')return Response.json(snapshot());bodies.push(String(init?.body));if(lost){lost=false;throw Error('lost response');}return Response.json(row);});
 await expect(f.service.mutate(identity,create)).rejects.toMatchObject({reason:'SYNC_QUEUED'});
 expect(Object.values(f.stored()).join('')).toContain(op);
 await expect(f.service.mutate(identity,{...create,operationId:other})).rejects.toMatchObject({reason:'SYNC_PENDING_CREATE'});
 await expect(f.service.mutate(identity,create)).resolves.toMatchObject(row);
 expect(bodies[0]).toBe(bodies[1]);expect((await f.service.snapshot(identity)).pending).toHaveLength(0);
});
it('does not resend conflict or reuse an operation for different values',async()=>{
 const f=fixture(init=>init?.method==='GET'?Response.json(snapshot()):Response.json({}, {status:409}));
 await expect(f.service.mutate(identity,create)).rejects.toMatchObject({code:409});
 await expect(f.service.mutate(identity,{...create,values:{title:'changed'}})).rejects.toMatchObject({code:409});
 await f.service.retry(identity);expect(f.fetcher.mock.calls.filter(c=>c[1]?.method==='POST')).toHaveLength(1);
});
it('tombstones stop queued update replay without changing it to create',async()=>{
 let deleted=false;const f=fixture(init=>init?.method==='GET'?Response.json({...snapshot(),deletions:deleted?[{kind:'task',item_id:id}]:[]}):Response.json({}, {status:503}));
 await expect(f.service.mutate(identity,{operationId:op,kind:'task',action:'update',id,expectedVersion:1,values:{title:'new'}})).rejects.toThrow();deleted=true;
 const view=await f.service.retry(identity);expect(view.pending[0].state).toBe('conflict');expect(f.fetcher.mock.calls.filter(c=>c[1]?.method==='POST')).toHaveLength(1);
});
it('clears owner cache and rejects old-session queue access after account switch',async()=>{
 const f=fixture(()=>Response.json(snapshot()));await f.service.snapshot(identity);f.switch();
 await expect(f.service.snapshot(identity)).rejects.toMatchObject({code:401});
 await expect(f.service.mutate(identity,create)).rejects.toMatchObject({code:401});
});
it('preserves last snapshot on failure and never replaces with partial response',async()=>{
 let good=true;const f=fixture(()=>Response.json(good?snapshot():{tasks:[]}));await f.service.snapshot(identity);good=false;
 const result=await f.service.snapshot(identity);expect(result.stale).toBe(true);expect(result.snapshot?.tasks).toEqual([row]);
});
it('incomplete mutation acknowledgements never remove the durable operation',async()=>{
 const f=fixture(init=>Response.json(init?.method==='GET'?snapshot():{id,user_id:owner,sync_version:1,title:'partial'}));
 await expect(f.service.mutate(identity,create)).rejects.toMatchObject({reason:'SYNC_QUEUED'});
 expect((await f.service.snapshot(identity)).pending).toMatchObject([{operation:create,state:'pending'}]);
});
it('authorizes IPC before any service calls and disables all writes by default',async()=>{
 const f=fixture(()=>Response.json(row));const denied=createWorkItemsHandlers(f.service,()=>{throw Error();});
 expect(await denied.mutate({} as never,{identity,operation:create})).toMatchObject({ok:false,code:403});expect(f.fetcher).not.toHaveBeenCalled();
 const off=createWorkItemsHandlers(null,()=>{});expect(await off.status({} as never)).toMatchObject({ok:true,data:{enabled:false}});expect(await off.mutate({} as never,{identity,operation:create})).toMatchObject({ok:false,code:503});
});
it('enabled calendar cannot fall back to direct writes without observed sync version',async()=>{
 const f=fixture(()=>Response.json(row)),direct=vi.fn();
 const handlers=createBogunonCalendarHandlers(f.account,{origin:'https://synthetic.supabase.co',publishableKey:'synthetic'},direct,()=>{},f.service);
 expect(await handlers.write({} as never,{...identity,action:'delete',eventId:id,expectedUpdatedAt:'2026-12-13T00:00:00Z'})).toMatchObject({ok:false});expect(direct).not.toHaveBeenCalled();expect(f.fetcher).not.toHaveBeenCalled();
});
it('invalid or unavailable activation configuration never downgrades to legacy writes',async()=>{
 const f=fixture(()=>Response.json(row)),direct=vi.fn();
 const handlers=createBogunonCalendarHandlers(f.account,{origin:'https://synthetic.supabase.co',publishableKey:'synthetic'},direct,()=>{},null,true);
 expect(await handlers.write({} as never,{...identity,action:'delete',eventId:id,expectedUpdatedAt:'2026-12-13T00:00:00Z'})).toMatchObject({ok:false,code:503});
 expect(await handlers.list({} as never,{...identity,start:'2026-12-13',endExclusive:'2026-12-14'})).toMatchObject({ok:false,code:503});
 expect(direct).not.toHaveBeenCalled();expect(f.fetcher).not.toHaveBeenCalled();
});
it('a late old-account response cannot repopulate the owner cache',async()=>{
 let finish!:(r:Response)=>void;const response=new Promise<Response>(resolve=>{finish=resolve;});const f=fixture(()=>response);
 const pending=f.service.snapshot(identity);await vi.waitFor(()=>expect(f.fetcher).toHaveBeenCalled());f.switch();finish(Response.json(snapshot()));
 await expect(pending).rejects.toMatchObject({code:401});
});
it('an old-account network rejection remains quarantined when logout/switch interrupts a write',async()=>{
 let reject!:(error:Error)=>void;const response=new Promise<Response>((_resolve,fail)=>{reject=fail;});const f=fixture(()=>response);
 const pending=f.service.mutate(identity,create);await vi.waitFor(()=>expect(f.fetcher).toHaveBeenCalled());const before=structuredClone(f.stored());f.switch();reject(Error('network interrupted'));
 await expect(pending).rejects.toMatchObject({code:401});expect(f.stored()).toEqual(before);
});
it('bounded reconnect backoff keeps ambiguous writes durable without eager resend',async()=>{
 const f=fixture(init=>init?.method==='GET'?Response.json(snapshot()):Response.json({}, {status:503}));
 await expect(f.service.mutate(identity,create)).rejects.toMatchObject({reason:'SYNC_QUEUED'});
 const result=await f.service.retry(identity);expect(result.pending[0].nextAttempt).toBeGreaterThan(1000000);expect(f.fetcher.mock.calls.filter(c=>c[1]?.method==='POST')).toHaveLength(1);
 await expect(f.service.resolve(identity,op)).rejects.toMatchObject({code:409});
});
it('explicit conflict resolution adopts the server snapshot and allows a reviewed new operation',async()=>{
 let conflict=true;const f=fixture(init=>init?.method==='GET'?Response.json(snapshot()):conflict?Response.json({}, {status:409}):Response.json(row));
 await expect(f.service.mutate(identity,create)).rejects.toMatchObject({code:409});
 const resolved=await f.service.resolve(identity,op);expect(resolved.pending).toEqual([]);expect(resolved.snapshot?.tasks).toEqual([row]);
 conflict=false;await expect(f.service.mutate(identity,{...create,operationId:other})).resolves.toMatchObject(row);
});
it('configuration disables cookies/redirects and caps responses before accepting a snapshot',async()=>{
 const fetcher=vi.fn(async(_input:RequestInfo|URL,_init?:RequestInit)=>Response.json(snapshot()));const api=new WorkItemsHttp({enabled:true,origin},fetcher as typeof fetch);
 await api.request({userId:owner,accessToken:'synthetic',signal:new AbortController().signal});
 expect(fetcher.mock.calls[0]?.[1]).toMatchObject({credentials:'omit',redirect:'error',cache:'no-store',headers:{Authorization:'Bearer synthetic'}});
 const huge=new WorkItemsHttp({enabled:true,origin},(async()=>new Response('x'.repeat(8*1024*1024+1))) as typeof fetch);
 await expect(huge.request({userId:owner,accessToken:'synthetic',signal:new AbortController().signal})).rejects.toMatchObject({reason:'SYNC_RESPONSE_TOO_LARGE'});
});
