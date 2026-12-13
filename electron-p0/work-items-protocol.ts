import {bogunonKeys,bogunonUuid,parseBogunonRow,type BogunonIdentity,type BogunonReply} from './bogunon-calendar-protocol.js';
import {validTaskDate} from './local-tasks.js';

export type WorkKind='event'|'task';
export type WorkRow=Record<string,unknown>&{id:string;user_id:string;sync_version:number;title:string};
export type WorkSnapshot={events:WorkRow[];tasks:WorkRow[];deletions:Record<string,unknown>[];eventLinks:Record<string,unknown>[];eventReminders:Record<string,unknown>[];taskLinks:Record<string,unknown>[];taskReminders:Record<string,unknown>[];checklist:Record<string,unknown>[]};
export type WorkMutation={operationId:string;kind:WorkKind;action:'create'|'update'|'delete';id?:string;expectedVersion?:number;values?:Record<string,unknown>;checklist?:unknown[];links?:unknown[];reminders?:unknown[]};
export type WorkPending={operation:WorkMutation;state:'pending'|'conflict';attempts:number;nextAttempt:number};
export type WorkView={snapshot:WorkSnapshot|null;stale:boolean;pending:WorkPending[];acknowledged?:string[]};
export type WorkBridge={status():Promise<BogunonReply<{enabled:boolean;identity:BogunonIdentity|null}>>;snapshot(identity:BogunonIdentity):Promise<BogunonReply<WorkView>>;mutate(input:{identity:BogunonIdentity;operation:WorkMutation}):Promise<BogunonReply<WorkRow|{id:string;deleted:true}>>;retry(identity:BogunonIdentity):Promise<BogunonReply<WorkView>>;resolve(input:{identity:BogunonIdentity;operationId:string}):Promise<BogunonReply<WorkView>>};
export class WorkSyncError extends Error{
 constructor(readonly code:number,readonly reason:string){super(reason);}
}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function workIdentity(v:unknown):BogunonIdentity{
 if(!bogunonKeys(v,['accountId','epoch'])||!bogunonUuid(v.accountId)||!Number.isSafeInteger(v.epoch)||Number(v.epoch)<0)throw new WorkSyncError(400,'SYNC_INVALID');
 return {accountId:v.accountId,epoch:Number(v.epoch)};
}
export function workMutation(v:unknown):WorkMutation{
 if(!object(v)||Object.keys(v).some(k=>!['operationId','kind','action','id','expectedVersion','values','checklist','links','reminders'].includes(k))||!bogunonUuid(v.operationId)||!['event','task'].includes(String(v.kind))||!['create','update','delete'].includes(String(v.action)))throw new WorkSyncError(400,'SYNC_INVALID');
 if(v.action==='create'?(v.id!==undefined||v.expectedVersion!==undefined):(!bogunonUuid(v.id)||!Number.isSafeInteger(v.expectedVersion)||Number(v.expectedVersion)<1))throw new WorkSyncError(400,'SYNC_INVALID');
 if(v.action==='delete'?['values','checklist','links','reminders'].some(k=>k in v):!object(v.values))throw new WorkSyncError(400,'SYNC_INVALID');
 if(object(v.values)&&Object.keys(v.values).some(k=>['id','user_id','sync_version','created_at','updated_at'].includes(k)))throw new WorkSyncError(400,'SYNC_INVALID');
 for(const [key,max] of [['checklist',200],['links',100],['reminders',100]] as const)if(key in v&&(!Array.isArray(v[key])||v[key].length>max))throw new WorkSyncError(400,'SYNC_INVALID');
 const encoded=JSON.stringify(v);if(encoded.length>100000)throw new WorkSyncError(400,'SYNC_INVALID');
 return JSON.parse(encoded) as WorkMutation;
}
export function workRow(v:unknown,owner:string):WorkRow{
 if(!object(v)||!bogunonUuid(v.id)||v.user_id!==owner||!Number.isSafeInteger(v.sync_version)||Number(v.sync_version)<1||typeof v.title!=='string')throw new WorkSyncError(502,'SYNC_INVALID_RESPONSE');
 return v as WorkRow;
}
export function workTaskRow(v:unknown,owner:string):WorkRow{
 const row=workRow(v,owner);
 const states=['planned','inProgress','waitingForReply','needsCheck','completed','onHold'];
 if(!states.includes(String(row.status))||!states.slice(0,4).concat('onHold').includes(String(row.last_non_completed_status))||!['low','normal','high'].includes(String(row.priority))||typeof row.area!=='string'||typeof row.category!=='string')throw new WorkSyncError(502,'SYNC_INCOMPLETE_TASK');
 for(const key of ['scheduled_date','due_date','follow_up_date','recurrence_date'])if(row[key]!==null&&!validTaskDate(row[key]))throw new WorkSyncError(502,'SYNC_INCOMPLETE_TASK');
 for(const key of ['memo','description','completed_at','recurrence_frequency','recurrence_source_id'])if(row[key]!==null&&typeof row[key]!=='string')throw new WorkSyncError(502,'SYNC_INCOMPLETE_TASK');
 if(row.estimated_minutes!==null&&!Number.isSafeInteger(row.estimated_minutes))throw new WorkSyncError(502,'SYNC_INCOMPLETE_TASK');
 return row;
}
export function workSnapshot(v:unknown,owner:string):WorkSnapshot{
 const keys=['events','tasks','deletions','eventLinks','eventReminders','taskLinks','taskReminders','checklist'];
 if(!bogunonKeys(v,keys))throw new WorkSyncError(502,'SYNC_INCOMPLETE_SNAPSHOT');
 for(const key of keys){const rows=v[key];if(!Array.isArray(rows))throw new WorkSyncError(502,'SYNC_INCOMPLETE_SNAPSHOT');for(const row of rows)if(!object(row)||(key!=='deletions'&&row.user_id!==owner))throw new WorkSyncError(502,'SYNC_OWNER_MISMATCH');}
 for(const key of ['events','tasks']){const ids=new Set<string>();for(const row of v[key] as unknown[]){const parsed=workRow(row,owner);if(ids.has(parsed.id))throw new WorkSyncError(502,'SYNC_DUPLICATE_ID');ids.add(parsed.id);}}
 for(const row of v.events as unknown[])parseBogunonRow(row,owner);
 for(const row of v.tasks as unknown[])workTaskRow(row,owner);
 for(const key of ['eventLinks','eventReminders','taskLinks','taskReminders','checklist'])for(const relation of v[key] as Record<string,unknown>[]){
  const parent=key.startsWith('event')?'event_id':'task_id';
  if(!bogunonUuid(relation.id)||!bogunonUuid(relation[parent]))throw new WorkSyncError(502,'SYNC_INCOMPLETE_RELATION');
  if(key==='checklist'){
   if(typeof relation.title!=='string'||typeof relation.is_completed!=='boolean'||!Number.isSafeInteger(relation.position)||Number(relation.position)<0)throw new WorkSyncError(502,'SYNC_INCOMPLETE_RELATION');
  }else if(key.endsWith('Links')){
   if(typeof relation.title!=='string'||typeof relation.url!=='string')throw new WorkSyncError(502,'SYNC_INCOMPLETE_RELATION');
  }else if(!Number.isSafeInteger(relation.offset_minutes)||(key==='taskReminders'&&!['scheduled','due'].includes(String(relation.reference_type))))throw new WorkSyncError(502,'SYNC_INCOMPLETE_RELATION');
 }
 for(const d of v.deletions as Record<string,unknown>[])if('user_id' in d||!['event','task'].includes(String(d.kind))||!bogunonUuid(d.item_id))throw new WorkSyncError(502,'SYNC_INVALID_RESPONSE');
 const snapshot=v as unknown as WorkSnapshot;
 const deleted=new Set(snapshot.deletions.map(d=>d.kind+':'+d.item_id));
 return {...snapshot,events:snapshot.events.filter(row=>!deleted.has('event:'+row.id)),tasks:snapshot.tasks.filter(row=>!deleted.has('task:'+row.id))};
}
