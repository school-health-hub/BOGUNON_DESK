import {WorkSyncError,workRow,workTaskRow,workSnapshot,type WorkMutation} from '../work-items-protocol.js';
import {parseBogunonRow} from '../bogunon-calendar-protocol.js';
export type WorkSyncConfig={enabled:true;origin:string};
export function workSyncRequested(value:unknown){return value!=null&&!(typeof value==='object'&&(value as {enabled?:unknown}).enabled===false);}
export function parseWorkSyncConfig(value:unknown):WorkSyncConfig|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 // Activation is deliberately explicit and accepts no path, credentials, query or HTTP endpoint.
 if(v.enabled!==true||typeof v.origin!=='string'||Object.keys(v).sort().join(',')!=='enabled,origin')return null;
 try {
  const url = new URL(v.origin);
  if (url.protocol !== 'https:' || url.origin !== v.origin || url.username || url.password) return null;
  if (url.origin !== 'https://app.bogunon.com' && !url.hostname.endsWith('.vercel.app')) return null;
  return {enabled:true,origin:url.origin};
 } catch {
  return null;
 }
}
export function allowedWorkItemsRequest(url:string,method:string,origin:string){try{const u=new URL(url);return u.origin===origin&&u.pathname==='/api/desktop/work-items'&&!u.search&&!u.hash&&!u.username&&!u.password&&(method==='GET'||method==='POST');}catch{return false;}}
export class WorkItemsHttp{
 constructor(private config:WorkSyncConfig,private fetcher:typeof fetch){}
 async request(context:{userId:string;accessToken:string;signal:AbortSignal},operation?:WorkMutation){
  const controller=new AbortController(),abort=()=>controller.abort();context.signal.addEventListener('abort',abort,{once:true});if(context.signal.aborted)abort();
  const timer=setTimeout(abort,12000);
  try{
   const response=await this.fetcher(this.config.origin+'/api/desktop/work-items',{method:operation?'POST':'GET',headers:{Authorization:'Bearer '+context.accessToken,...(operation?{'Content-Type':'application/json'}:{})},...(operation?{body:JSON.stringify(operation)}:{}),signal:controller.signal,credentials:'omit',redirect:'error',cache:'no-store'});
   if(!response.ok)throw new WorkSyncError(response.status,response.status===409?'SYNC_CONFLICT':response.status===401?'SYNC_UNAUTHORIZED':'SYNC_UNAVAILABLE');
   const reader=response.body?.getReader();if(!reader)throw new WorkSyncError(502,'SYNC_INVALID_RESPONSE');
   const chunks:Uint8Array[]=[];let size=0;
   try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>8*1024*1024)throw new WorkSyncError(502,'SYNC_RESPONSE_TOO_LARGE');chunks.push(part.value);}}finally{await reader.cancel().catch(()=>{});}
   const value:unknown=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(!operation)return workSnapshot(value,context.userId);
   if(operation.action==='delete'){const result=value as {id?:unknown;deleted?:unknown};if(result?.id!==operation.id||result.deleted!==true)throw new WorkSyncError(502,'SYNC_INVALID_RESPONSE');return {id:operation.id,deleted:true as const};}
   const row=workRow(value,context.userId);if(operation.kind==='event')parseBogunonRow(row,context.userId);else workTaskRow(row,context.userId);if(operation.action==='update'&&row.id!==operation.id)throw new WorkSyncError(502,'SYNC_INVALID_RESPONSE');return row;
  }catch(error){if(error instanceof WorkSyncError)throw error;throw new WorkSyncError(503,'SYNC_UNAVAILABLE');}
  finally{clearTimeout(timer);context.signal.removeEventListener('abort',abort);}
 }
}
