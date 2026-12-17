/** Local synthetic adapter only. Production must supply the existing authenticated RPC transport. */
import {createActivitySession} from '../../school04/server/session.js';
import {literal} from '../../integration/server/local-db.js';
import {InstructorController} from '../core/controller.js';
import {uuid} from '../core/types.js';
import {rpcArgs} from '../../hosted-h1/server/contracts.js';
export function createInstructorSession(...args:Parameters<typeof createActivitySession>){
 const base=createActivitySession(...args),execute=args[2]?.execute;
 if(!execute)throw Error('explicit_local_executor_required');
 const instructor=new InstructorController({school:()=>base.school.controller.command('refresh'),call:(name,input,signal)=>base.school.run(async token=>{
  if(!uuid(input.p_school_id)||!['ws_v2_instructor_read','ws_v2_instructor_write','ws_v2_instructor_replace','ws_v2_settlement_save','ws_v2_budget_correct','ws_v2_settlement_history'].includes(name))throw Error('input');
  const claims=base.school.registry.resolve(token);
  const keys=rpcArgs[name];
  if(Object.keys(input).sort().join()!==keys.slice().sort().join())throw Error('input');
  const values=keys.map(k=>['p_payload','p_value','p_replacement'].includes(k)?literal(JSON.stringify(input[k]))+'::jsonb':literal(input[k]));
  const result=await execute(`BEGIN;SET LOCAL ROLE authenticated;SET LOCAL "request.jwt.claims"=${literal(JSON.stringify(claims))};SELECT public.${name}(${values.join(',')});COMMIT;`,'school_client',signal);
  return JSON.parse(result);
 })});
 return {...base,instructor};
}
