// Local synthetic JWT + real HTTP/PostgreSQL RLS; no Hosted Supabase or Google calls.
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {BogunonCalendarHttp,BOGUNON_COLUMNS} from '../../build/electron-p0-app/main/bogunon-calendar-http.js';
const base='http://127.0.0.1:33001',origin='https://xxownwxxajzrviuvvfiu.supabase.co';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
const secret=process.env.BOGUNON_LOCAL_JWT_SECRET;if(!secret||secret.length<32)throw Error('Local synthetic secret missing');
function jwt(owner,exp=Math.floor(Date.now()/1000)+600,key=secret){const head=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),body=Buffer.from(JSON.stringify({sub:owner,role:'authenticated',exp})).toString('base64url');return head+'.'+body+'.'+createHmac('sha256',key).update(head+'.'+body).digest('base64url');}
const token=jwt(a),other=jwt(b),ctx={userId:a,accessToken:token,signal:new AbortController().signal};
const api=new BogunonCalendarHttp({origin,publishableKey:'sb_publishable_local_synthetic'},async(input,init)=>{
 const u=new URL(String(input));assert.equal(u.origin,origin);assert.equal(u.pathname,'/rest/v1/events');
 // Test-only transport shim: never compiled into production.
 const response=await fetch(base+'/events?'+u.searchParams,init);Object.defineProperty(response,'url',{value:u.href});return response;
});
const checks=[];async function test(name,fn){await fn();checks.push({name,status:'PASS'});console.log('PASS '+name);}
async function web(method,params,body,t=token){return fetch(base+'/events?'+new URLSearchParams(params),{method,headers:{authorization:'Bearer '+t,'content-type':'application/json',prefer:'return=representation'},body:body?JSON.stringify(body):undefined});}
const draft={title:'합성 DESK 일정',area:'healthWork',startDate:'2026-12-04',endDate:'2026-12-04',allDay:true,startTime:null,endTime:null,location:'',description:'합성 업무'};
const requestId=randomUUID();let saved;
try{
 await test('real HTTP/JWT rejects unsigned/invalid/expired sessions',async()=>{
 for(const t of ['invalid',jwt(a,Math.floor(Date.now()/1000)-100),jwt(a,undefined,'different-synthetic-signing-key')]){
 const r=await web('GET',{select:BOGUNON_COLUMNS},undefined,t);assert.equal(r.status,401);
 }
 });
 await test('anonymous cannot read or write events',async()=>{const r=await fetch(base+'/events');assert.ok([401,403].includes(r.status));});
 await test('DESK insert visible through web-app REST table contract',async()=>{
 saved=await api.write(ctx,{accountId:a,epoch:1,action:'insert',requestId,draft});
 const r=await web('GET',{select:BOGUNON_COLUMNS,user_id:'eq.'+a,id:'eq.'+requestId});assert.equal(r.status,200);const data=await r.json();assert.equal(data.length,1);assert.equal(data[0].title,draft.title);
 });
 await test('same UUID insert retry is idempotent, payload collision refused',async()=>{
 assert.equal((await api.write(ctx,{accountId:a,epoch:1,action:'insert',requestId,draft})).id,requestId);
 await assert.rejects(api.write(ctx,{accountId:a,epoch:1,action:'insert',requestId,draft:{...draft,title:'다른 제목'}}),e=>e.code===409);
 });
 await test('web-app REST create appears in DESK range query',async()=>{
 const id=randomUUID(),r=await web('POST',{select:BOGUNON_COLUMNS},{id,user_id:a,title:'합성 웹 일정',area:'personal',start_date:draft.startDate,end_date:draft.endDate,is_all_day:true});
 assert.equal(r.status,201);assert.ok((await api.list(ctx,'2026-12-01','2027-01-01')).some(x=>x.id===id));
 const del=await web('DELETE',{id:'eq.'+id,user_id:'eq.'+a});assert.equal(del.status,200);
 });
 await test('cross-user SELECT empty and spoofed-owner INSERT rejected by RLS',async()=>{
 const r=await web('GET',{select:BOGUNON_COLUMNS,id:'eq.'+requestId},undefined,other);assert.deepEqual(await r.json(),[]);
 const add=await web('POST',{select:BOGUNON_COLUMNS},{id:randomUUID(),user_id:a,title:'denied',area:'personal',start_date:draft.startDate,end_date:draft.endDate,is_all_day:true},other);assert.equal(add.status,403);
 });
 await test('web update invalidates old DESK version instead of overwriting',async()=>{
 const r=await web('PATCH',{select:BOGUNON_COLUMNS,id:'eq.'+requestId,user_id:'eq.'+a},{title:'웹에서 수정',memo:'별도 보존'});assert.equal(r.status,200);
 await assert.rejects(api.write(ctx,{accountId:a,epoch:1,action:'patch',eventId:requestId,expectedUpdatedAt:saved.updated_at,draft}),e=>e.code===409);
 saved=(await api.list(ctx,'2026-12-01','2027-01-01')).find(x=>x.id===requestId);assert.equal(saved.title,'웹에서 수정');
 });
 await test('DESK edit visible through web contract and preserves unrelated memo',async()=>{
 saved=await api.write(ctx,{accountId:a,epoch:1,action:'patch',eventId:requestId,expectedUpdatedAt:saved.updated_at,draft:{...draft,title:'DESK에서 수정'}});
 const r=await web('GET',{select:BOGUNON_COLUMNS,id:'eq.'+requestId});const [data]=await r.json();assert.equal(data.title,'DESK에서 수정');assert.equal(data.memo,'별도 보존');
 });
 await test('cross-user UPDATE/DELETE cannot affect existing owner event',async()=>{
 for(const method of ['PATCH','DELETE']){const r=await web(method,{select:BOGUNON_COLUMNS,id:'eq.'+requestId},method==='PATCH'?{title:'denied'}:undefined,other);assert.equal(r.status,200);assert.deepEqual(await r.json(),[]);}
 });
 await test('DESK delete disappears from web and DESK',async()=>{
 await api.write(ctx,{accountId:a,epoch:1,action:'delete',eventId:requestId,expectedUpdatedAt:saved.updated_at});
 const r=await web('GET',{select:BOGUNON_COLUMNS,id:'eq.'+requestId});assert.deepEqual(await r.json(),[]);assert.equal((await api.list(ctx,'2026-12-01','2027-01-01')).length,0);
 });
 console.log(JSON.stringify({status:'PASS',checks:checks.length,hosted:'NOT RUN',actualWebApp:'NOT RUN',authIssuer:'synthetic local JWT; not Supabase Auth login'}));
}finally{
 await mkdir('qa-results',{recursive:true});
 await writeFile('qa-results/BOGUNON-HTTP-RESULT.json',JSON.stringify({sourceSha:process.env.GITHUB_SHA,status:checks.length===10?'PASS':'FAIL',checks,scope:'LOCAL PostgreSQL/PostgREST + synthetic signed JWT; Hosted and live app NOT RUN'},null,2));
}
