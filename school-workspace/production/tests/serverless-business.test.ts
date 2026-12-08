import {it,expect} from 'vitest';
import {businessOperation} from '../server/serverless/business.js';
import {H1Http} from '../../hosted-h1/server/http.js';
import type {SessionData} from '../server/serverless/engine.js';
const school='10000000-0000-4000-8000-000000000001',uid='20000000-0000-4000-8000-000000000001';
const session:SessionData={secret:{userId:uid,accessToken:'MOCK.'+Buffer.from(JSON.stringify({role:'authenticated',sub:uid})).toString('base64url')+'.MOCK',refreshToken:'MOCK_REFRESH',expiresAt:Date.now()+3600000},csrf:'mock',generation:1,schoolId:school,hardExpiresAt:Date.now()+3600000};
function fixture(status='active'){
 const calls:string[]=[];
 const http=new H1Http({mode:'hosted-candidate',origin:'https://xxownwxxajzrviuvvfiu.supabase.co',projectRef:'xxownwxxajzrviuvvfiu',publicKey:'sb_publishable_SYNTHETIC'},async(input)=>{
  const n=new URL(String(input)).pathname.split('/').at(-1)!;calls.push(n);
  const result:Record<string,unknown>={ws_v1_bootstrap:{actor_id:uid},ws_s02_self:{memberships:[{school_id:school,school_name:'합성 학교'}],space_requests:[]},ws_c_membership_status:{status},ws_v1_get_context:{school_id:school,role:'HEALTH_TEACHER',member_code:'SYNTHETIC',epoch:1,version:1,permissions:[]},ws_s02_transfers:[],ws_v1_list_tasks:{tasks:[],assignees:[]},ws_v1_create_task:{task_id:'30000000-0000-4000-8000-000000000001'},ws_v1_get_task:{task_id:'30000000-0000-4000-8000-000000000001',title:'합성 업무'}};
  if(!Object.hasOwn(result,n))throw Error('unexpected_mock_rpc_'+n);return Response.json(result[n]);
 });return{run:businessOperation(http),calls};
}
it('MOCK RPC + REAL existing controllers: cold start restores task context before create',async()=>{
 const f=fixture();const r=await f.run(session,{group:'tasks',method:'createTask',input:{school,title:'합성 업무',description:'',priority:'NORMAL',assignees:[],request_id:crypto.randomUUID()}});
 expect(f.calls).toContain('ws_v1_create_task');expect(r.value).toMatchObject({phase:'ready'});
 const fresh=fixture();expect((await fresh.run(session,{group:'tasks',method:'refresh',input:{school}})).value).toMatchObject({phase:'ready'});
});
it('MOCK pending membership cannot reach task RPC',async()=>{const f=fixture('pending');const r=await f.run(session,{group:'tasks',method:'refresh',input:{school}});expect(r.value).toMatchObject({phase:'locked'});expect(f.calls).not.toContain('ws_v1_list_tasks');});
it('other-school module commands fail before transport',async()=>{const f=fixture();await expect(f.run(session,{group:'tasks',method:'refresh',input:{school:'other'}})).rejects.toThrow('school_context_mismatch');expect(f.calls).toEqual([]);});
it('Trusted MFA gate never calls transport',async()=>{const f=fixture();await expect(f.run(session,{group:'school',method:'proposeAdmin',input:{}})).rejects.toThrow('closed');expect(f.calls).toEqual([]);});
it('expired membership clears persisted school selection on refresh',async()=>{const f=fixture('expired_membership');const r=await f.run(session,{group:'school',method:'refresh',input:{}});expect(r.switchSchool).toBe(true);expect(r.schoolId).toBeUndefined();});
it('MOCK RPC: serverless instructor read restores approved school and uses v2 allowlist',async()=>{
 const names:string[]=[];const role='HEALTH_TEACHER';
 const http=new H1Http({mode:'hosted-candidate',origin:'https://xxownwxxajzrviuvvfiu.supabase.co',projectRef:'xxownwxxajzrviuvvfiu',publicKey:'sb_publishable_SYNTHETIC'},async(input)=>{const n=new URL(String(input)).pathname.split('/').at(-1)!;names.push(n);const r:Record<string,unknown>={ws_v1_bootstrap:{actor_id:uid},ws_s02_self:{memberships:[],space_requests:[]},ws_c_membership_status:{status:'active'},ws_v1_get_context:{school_id:school,role,member_code:'SYNTHETIC',epoch:1,version:1,permissions:[]},ws_s02_transfers:[],ws_v2_instructor_read:{school,month:'2026-05',role,version:0,name:'',instructor:null,instructors:[],budgetPeriods:[],budgetPeriod:null,settlements:[],logs:[],schedule:[]}};if(!Object.hasOwn(r,n))throw Error('unexpected_mock_rpc');return Response.json(r[n]);});
 const result=await businessOperation(http)(session,{group:'instructor',method:'read',input:{school,month:'2026-05'}});expect(result.value).toMatchObject({phase:'ready'});expect(names).toContain('ws_v2_instructor_read');expect(names).not.toContain('ws_v1_instructor_read');
});
