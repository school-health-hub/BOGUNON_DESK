import {ipcMain} from 'electron';
import type {assertSender} from './policy.js';
import type {WorkItemsService} from './work-items-service.js';
import {WorkSyncError,workIdentity,workMutation} from '../work-items-protocol.js';
import {bogunonKeys,bogunonUuid} from '../bogunon-calendar-protocol.js';
export function createWorkItemsHandlers(service:WorkItemsService|null,authorize:(event:Parameters<typeof assertSender>[0])=>void){
 const run=(arity:number,action:(v:unknown)=>Promise<unknown>)=>async(event:Parameters<typeof assertSender>[0],...args:unknown[])=>{
  try{authorize(event);}catch{return {ok:false as const,code:403,message:'허용되지 않은 요청입니다.'};}
  try{if(args.length!==arity)throw new WorkSyncError(400,'SYNC_INVALID');const data=await action(args[0]);authorize(event);return {ok:true as const,data};}
  catch(error){const code=(error as {code?:number}).code??503;return {ok:false as const,code,message:code===409?'충돌 또는 삭제가 확인되었습니다. 다시 조회한 뒤 검토해 주세요.':(error as Error).message==='SYNC_QUEUED'?'전송 결과를 확인하지 못했습니다. 같은 요청이 안전하게 대기 중입니다. 재연결 후 대기 요청 재시도를 눌러 주세요.':'동기화 요청을 완료하지 못했습니다. 기존 데이터와 입력을 유지합니다.'};}
 };
 const enabled=()=>{if(!service)throw new WorkSyncError(503,'SYNC_DISABLED');return service;};
 return {
  status:run(0,async()=>service?service.status():{enabled:false,identity:null}),
  snapshot:run(1,async v=>enabled().snapshot(workIdentity(v))),
  retry:run(1,async v=>enabled().retry(workIdentity(v))),
  resolve:run(1,async v=>{if(!bogunonKeys(v,['identity','operationId'])||!bogunonUuid(v.operationId))throw new WorkSyncError(400,'SYNC_INVALID');return enabled().resolve(workIdentity(v.identity),v.operationId);}),
  mutate:run(1,async v=>{if(!bogunonKeys(v,['identity','operation']))throw new WorkSyncError(400,'SYNC_INVALID');return enabled().mutate(workIdentity(v.identity),workMutation(v.operation));}),
 };
}
export function registerWorkItems(service:WorkItemsService|null,authorize:(event:Parameters<typeof assertSender>[0])=>void){
 const handlers=createWorkItemsHandlers(service,authorize);
 for(const [name,handler] of Object.entries(handlers))ipcMain.handle('p2:work-items:'+name,handler);
 return ()=>{for(const name of Object.keys(handlers))ipcMain.removeHandler('p2:work-items:'+name);service?.dispose();};
}
