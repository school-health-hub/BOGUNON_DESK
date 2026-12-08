import {WORKSPACE_METHODS} from '../../../../electron-p0/workspace-protocol.js';
import {createH1Runtime,type WorkspaceRuntimeAuth} from '../../../hosted-h1/server/runtime.js';
import {H1Http,H1Error} from '../../../hosted-h1/server/http.js';
import {WorkspaceRequestScope} from '../../../auth/common/rpc.js';
import {WorkspaceAuthError} from '../../../auth/common/types.js';
import type {SchoolState} from '../../../school02/core/types.js';
import type {BusinessOperation} from './engine.js';
/** Reuses the existing ProductWorkspace controllers; never creates synthetic users or executes SQL. */
export function businessOperation(http:H1Http):BusinessOperation{return async(session,raw)=>{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('input');
 const {group,method,input={}}=raw as {group:string;method:string;input:Record<string,unknown>};
 if(!input||typeof input!=='object'||Array.isArray(input)||!Object.hasOwn(WORKSPACE_METHODS,group))throw Error('input');
 // Cloud A owns DESK16-INSTRUCTOR-SETTLEMENT-SYNC. Do not activate or duplicate the legacy addon.
 if(group==='instructor')return {value:{phase:'denied',notice:'근무관리 데이터 통합 준비 중입니다.'}};
 const methods=WORKSPACE_METHODS[group as keyof typeof WORKSPACE_METHODS]as Record<string,string>;
 if(!Object.hasOwn(methods,method)||['propose','accept','mfaVerify','mfaCancel','login','logout'].includes(methods[method]))throw Error('closed');
 if(group!=='school'&&(!session.schoolId||(input.school!==undefined&&input.school!==session.schoolId)))throw Error('school_context_mismatch');
 let expired=false;
 const auth:WorkspaceRuntimeAuth={scope:new WorkspaceRequestScope(),http,
  status:async()=>({kind:'authenticated',session:{user:{id:session.secret.userId},expiresAt:session.secret.expiresAt}}),
  login:async()=>{throw Error('route_required');},logout:async()=>{throw Error('route_required');},
  authorized:async work=>{try{return await work(session.secret.accessToken,new AbortController().signal);}catch(e){if(e instanceof H1Error&&e.code==='AUTH'){expired=true;throw new WorkspaceAuthError('UNAUTHENTICATED');}throw e;}},
  dispose:async()=>{auth.scope.invalidate();}
 };
 const runtime=createH1Runtime(auth);
 try{
  await runtime.school('state',{});
  let state:SchoolState|undefined;
  if(session.schoolId)state=await runtime.school('select',{school:session.schoolId})as SchoolState;
  const action=methods[method],fn=runtime[group as 'school'|'tasks'|'activity'|'inventory'];if(!fn)throw Error('input');
  // Each serverless invocation owns fresh controllers. Restore the module's own context as well.
  if(group!=='school'&&action!=='select')await fn('select',{school:session.schoolId,...(group==='activity'&&input.month?{month:input.month}:{})});
  const value=await fn(action,input);
  if(expired)throw Error('session_expired');
  if(group==='school')state=value as SchoolState;
  const phase=state?.workspace.phase;
  if(phase==='expired_session')throw Error('session_expired');
  const invalid=phase&&['suspended','expired_membership','access_denied','recovery_locked'].includes(phase);
  if(group==='school'&&action==='select')return{value,schoolId:state?.selected,switchSchool:true};
  if(invalid&&session.schoolId)return{value,schoolId:undefined,switchSchool:true};
  return{value};
 }finally{await runtime.dispose();}
};}
