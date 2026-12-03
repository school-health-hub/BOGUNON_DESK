import {it,expect,vi} from 'vitest';
import {BogunonCalendarHttp,allowedBogunonCalendarRequest,BOGUNON_COLUMNS} from '../main/bogunon-calendar-http';
import {validateBogunonDraft,parseBogunonRow,type BogunonRow,type BogunonDraft} from '../bogunon-calendar-protocol';
const owner='11111111-1111-4111-8111-111111111111',id='22222222-2222-4222-8222-222222222222',other='33333333-3333-4333-8333-333333333333';
const config={origin:'https://xxownwxxajzrviuvvfiu.supabase.co',publishableKey:'sb_publishable_synthetic'};
const context=()=>({userId:owner,accessToken:'synthetic-token-not-a-real-session',signal:new AbortController().signal});
const draft:BogunonDraft={title:'합성 일정',area:'healthWork',startDate:'2026-12-04',endDate:'2026-12-04',allDay:true,startTime:null,endTime:null,location:'',description:'합성 설명'};
const row=(patch:Partial<BogunonRow>={}):BogunonRow=>({id,user_id:owner,title:draft.title,area:draft.area,start_date:draft.startDate,end_date:draft.endDate,is_all_day:true,start_time:null,end_time:null,location:null,description:draft.description,memo:'별도 메모 보존',updated_at:'2026-12-03T01:00:00.123456+00:00',recurrence_frequency:null,recurrence_source_id:null,project_id:null,practical_schedule_id:null,event_type:'work',...patch});
const command=()=>({accountId:owner,epoch:1,action:'insert' as const,requestId:id,draft});
it('permits only owner-filtered fixed events requests, never a generic URL/RPC proxy',()=>{
 const p=new URLSearchParams({select:BOGUNON_COLUMNS,user_id:'eq.'+owner,id:'eq.'+id}),url=config.origin+'/rest/v1/events?'+p;
 expect(allowedBogunonCalendarRequest(url,'GET',config.origin)).toBe(true);
 for(const [u,m] of [[url,'PUT'],[url.replace('/events','/rpc/arbitrary'),'GET'],[url.replace(config.origin,'https://evil.test'),'GET'],[url+'&token=bad','GET'],[url.replace('eq.'+owner,'neq.'+owner),'GET'],[url+'&id=eq.'+other,'GET']]){
 expect(allowedBogunonCalendarRequest(u!,m!,config.origin)).toBe(false);
 }
});
it('validates owned DTOs and nullable end times without inventing persisted times',()=>{
 expect(parseBogunonRow(row(),owner)).toMatchObject({memo:'별도 메모 보존'});
 expect(parseBogunonRow({...row(),access_token:'synthetic-unexpected-server-field',user_metadata:{role:'admin'}},owner)).not.toHaveProperty('access_token');
 expect(parseBogunonRow({...row(),user_metadata:{role:'admin'}},owner)).not.toHaveProperty('user_metadata');
 expect(()=>parseBogunonRow(row({user_id:other}),owner)).toThrow();
 expect(validateBogunonDraft({...draft,allDay:false,startTime:'09:00',endTime:null})).toMatchObject({endTime:null});
 expect(()=>validateBogunonDraft({...draft,allDay:false,startTime:'10:00',endTime:'09:00'})).toThrow();
 expect(()=>validateBogunonDraft({...draft,accessToken:'forbidden'})).toThrow();
});
it('creates exactly the caller UUID, verifies server readback, and never forwards Renderer identity/token fields',async()=>{
 const fetcher=vi.fn(async(_u:RequestInfo|URL,init?:RequestInit)=>Response.json([row()]));
 const api=new BogunonCalendarHttp(config,fetcher as typeof fetch);
 expect((await api.write(context(),command()))!.id).toBe(id);
 expect(fetcher).toHaveBeenCalledTimes(2);
 const body=JSON.parse(fetcher.mock.calls[0]![1]!.body as string);
 expect(body).toMatchObject({id,user_id:owner,event_type:'work'});
 expect(body).not.toHaveProperty('accountId');expect(body).not.toHaveProperty('epoch');
 expect(fetcher.mock.calls[0]![1]).toMatchObject({redirect:'error',credentials:'omit',cache:'no-store'});
});
it('reconciles only an exact same-UUID payload after ambiguous insert, rejects collision',async()=>{
 let calls=0;const api=new BogunonCalendarHttp(config,vi.fn(async()=>++calls===1?Response.json({}, {status:409}):Response.json([row()])) as typeof fetch);
 expect((await api.write(context(),command()))!.id).toBe(id);
 const collision=new BogunonCalendarHttp(config,vi.fn(async(_u:RequestInfo|URL,init?:RequestInit)=>init?.method==='POST'?Response.json({}, {status:409}):Response.json([row({title:'다른 요청'})])) as typeof fetch);
 await expect(collision.write(context(),command())).rejects.toMatchObject({code:409});
});
it('compares second-level times on ambiguous retries rather than treating different events as duplicates',async()=>{
 const api=new BogunonCalendarHttp(config,vi.fn(async(_u:RequestInfo|URL,init?:RequestInit)=>init?.method==='POST'?Response.json({}, {status:409}):Response.json([row({is_all_day:false,start_time:'09:00:30',end_time:'10:00:00'})])) as typeof fetch);
 await expect(api.write(context(),{...command(),draft:{...draft,allDay:false,startTime:'09:00',endTime:'10:00'}})).rejects.toMatchObject({code:409});
});
it('uses version-conditional PATCH, preserves existing memo/category/links, and verifies readback',async()=>{
 let n=0;const changed=row({title:'수정',updated_at:'2026-12-03T02:00:00+00:00'});
 const fetcher=vi.fn(async()=>Response.json([++n===1?row():changed]));
 const api=new BogunonCalendarHttp(config,fetcher as typeof fetch);
 await api.write(context(),{accountId:owner,epoch:1,action:'patch',eventId:id,expectedUpdatedAt:row().updated_at,draft:{...draft,title:'수정'}});
 const call=fetcher.mock.calls[1] as unknown as [string,RequestInit];
 expect(new URL(call[0]).searchParams.get('updated_at')).toBe('eq.'+row().updated_at);
 const body=JSON.parse(String(call[1].body));for(const key of ['memo','event_type','project_id','user_id','area'])expect(body).not.toHaveProperty(key);
});
it('rejects a stale version, zero-row conditional update, and linked-event deletion',async()=>{
 const stale=new BogunonCalendarHttp(config,vi.fn(async()=>Response.json([row()])) as typeof fetch);
 await expect(stale.write(context(),{accountId:owner,epoch:1,action:'delete',eventId:id,expectedUpdatedAt:'2026-12-01T00:00:00Z'})).rejects.toMatchObject({code:409});
 let n=0;const race=new BogunonCalendarHttp(config,vi.fn(async()=>Response.json(++n===1?[row()]:[])) as typeof fetch);
 await expect(race.write(context(),{accountId:owner,epoch:1,action:'delete',eventId:id,expectedUpdatedAt:row().updated_at})).rejects.toMatchObject({code:409});
 const linked=new BogunonCalendarHttp(config,vi.fn(async()=>Response.json([row({project_id:other})])) as typeof fetch);
 await expect(linked.write(context(),{accountId:owner,epoch:1,action:'delete',eventId:id,expectedUpdatedAt:row().updated_at})).rejects.toMatchObject({code:403});
});
it.each([401,403])('preserves authenticated HTTP denial %s without a success/fallback',async status=>{
 const api=new BogunonCalendarHttp(config,vi.fn(async()=>Response.json({token:'must-not-surface'},{status})) as typeof fetch);
 await expect(api.list(context(),'2026-12-01','2027-01-01')).rejects.toMatchObject({code:status});
});
it('rejects redirects, oversized responses, cancellation and incomplete pagination',async()=>{
 const redirected=new Response('[]');Object.defineProperty(redirected,'redirected',{value:true});
 for(const response of [redirected,new Response(' '.repeat(1024*1024+1))]){
 const api=new BogunonCalendarHttp(config,vi.fn(async()=>response) as typeof fetch);
 await expect(api.list(context(),'2026-12-01','2027-01-01')).rejects.toMatchObject({code:0});
 }
 const controller=new AbortController();controller.abort();
 const fetcher=vi.fn();await expect(new BogunonCalendarHttp(config,fetcher).list({...context(),signal:controller.signal},'2026-12-01','2027-01-01')).rejects.toThrow();expect(fetcher).not.toHaveBeenCalled();
 const page=Array.from({length:50},()=>row());
 const api=new BogunonCalendarHttp(config,vi.fn(async()=>Response.json(page)) as typeof fetch);
 await expect(api.list(context(),'2026-12-01','2027-01-01')).rejects.toMatchObject({code:0});
});
it('aborts a transport timeout and never reports synchronized',async()=>{
 vi.useFakeTimers();try{
 const fetcher=vi.fn(async(_u:RequestInfo|URL,init?:RequestInit)=>new Promise<Response>((_resolve,reject)=>{init!.signal!.addEventListener('abort',()=>reject(Error('timeout')));}));
 const promise=new BogunonCalendarHttp(config,fetcher as typeof fetch).list(context(),'2026-12-01','2027-01-01');
 const assertion=expect(promise).rejects.toMatchObject({code:0});await vi.advanceTimersByTimeAsync(10001);await assertion;
 }finally{vi.useRealTimers();}
});

it('protects workout/tournament relation edits and refuses creating incomplete exercise bundles',async()=>{
 for(const event_type of ['workout','tournament',null]){
 const api=new BogunonCalendarHttp(config,vi.fn(async()=>Response.json([row({event_type,...(event_type===null?{area:'exercise' as const}:{})})])) as typeof fetch);
 await expect(api.write(context(),{accountId:owner,epoch:1,action:'delete',eventId:id,expectedUpdatedAt:row().updated_at})).rejects.toMatchObject({code:403});
 }
 const fetcher=vi.fn();await expect(new BogunonCalendarHttp(config,fetcher).write(context(),{...command(),draft:{...draft,area:'exercise'}})).rejects.toMatchObject({code:400});expect(fetcher).not.toHaveBeenCalled();
});
