import type {AccountService} from './account-service.js';
import type {AccountEntries} from './account-vault.js';
import type {BogunonIdentity} from '../bogunon-calendar-protocol.js';
import {WorkSyncError,workMutation,workSnapshot,type WorkMutation,type WorkPending,type WorkSnapshot,type WorkView} from '../work-items-protocol.js';
import {WorkItemsHttp} from './work-items-http.js';

type Store={read():Promise<AccountEntries>;write(entries:AccountEntries,guard?:()=>void):Promise<void>};
type Account=Pick<AccountService,'calendarStatus'|'withCalendarSession'|'subscribeCalendar'>;
export class WorkItemsService{
 private cache:WorkSnapshot|null=null;private owner='';private generation=0;
 private serial:Promise<unknown>=Promise.resolve();private unsubscribe:()=>void;
 constructor(private account:Account,private api:WorkItemsHttp,private store:Store,private changed:()=>void=()=>{},private now=Date.now){
  this.unsubscribe=account.subscribeCalendar(()=>{this.generation++;this.owner='';this.cache=null;this.changed();});
 }
 dispose(){this.generation++;this.cache=null;this.unsubscribe();}
 private lock<T>(action:()=>Promise<T>):Promise<T>{const result=this.serial.then(action);this.serial=result.catch(()=>{});return result;}
 private async session<T>(identity:BogunonIdentity,action:Parameters<Account['withCalendarSession']>[1]):Promise<T>{
  const generation=this.generation;
  return this.account.withCalendarSession(identity,async context=>{
   const guard=()=>{if(generation!==this.generation||context.signal.aborted||context.userId!==identity.accountId)throw new WorkSyncError(401,'SYNC_ACCOUNT_CHANGED');};
   guard();try{const value=await action(context);guard();return value;}catch(error){guard();throw error;}
  }) as Promise<T>;
 }
 private key(identity:BogunonIdentity){return 'sb-'+identity.accountId+'-auth-token';}
 private async load(identity:BogunonIdentity){
  const entries=await this.store.read(),raw=entries[this.key(identity)];let pending:WorkPending[]=[];
  if(raw){try{const parsed:unknown=JSON.parse(raw);if(!Array.isArray(parsed)||parsed.length>40)throw Error();pending=parsed.map(p=>{if(!p||!['pending','conflict'].includes(p.state)||!Number.isSafeInteger(p.attempts)||p.attempts<0||!Number.isFinite(p.nextAttempt))throw Error();return {...p,operation:workMutation(p.operation)};});}catch{throw new WorkSyncError(503,'SYNC_QUEUE_UNREADABLE');}}
  return {entries,pending};
 }
 private async save(identity:BogunonIdentity,entries:AccountEntries,pending:WorkPending[]){
  const encoded=JSON.stringify(pending);if(encoded.length>120000)throw new WorkSyncError(503,'SYNC_QUEUE_FULL');
  const generation=this.generation;
  await this.store.write({...entries,[this.key(identity)]:encoded},()=>{if(generation!==this.generation)throw new WorkSyncError(401,'SYNC_ACCOUNT_CHANGED');});
 }
 private async refresh(identity:BogunonIdentity){
  const snapshot=await this.session<WorkSnapshot>(identity,context=>this.api.request(context));
  this.cache=workSnapshot(snapshot,identity.accountId);this.owner=identity.accountId+':'+identity.epoch;return this.cache;
 }
 async status(){const status=await this.account.calendarStatus();return {enabled:true,identity:status.identity};}
 resolve(identity:BogunonIdentity,operationId:string){return this.lock(()=>this.session<WorkView>(identity,async()=>{
  const snapshot=await this.refresh(identity),{entries,pending}=await this.load(identity);
  const item=pending.find(p=>p.operation.operationId===operationId);
  if(!item||item.state!=='conflict')throw new WorkSyncError(409,'SYNC_PENDING_RESULT_UNKNOWN');
  const remaining=pending.filter(p=>p!==item);await this.save(identity,entries,remaining);
  return {snapshot,stale:false,pending:remaining};
 }));}
 snapshot(identity:BogunonIdentity){return this.lock(async()=>{
  return this.session<WorkView>(identity,async()=>{
   const {pending}=await this.load(identity);
   try{const snapshot=await this.refresh(identity);return {snapshot,stale:false,pending};}
   catch(error){if((error as {code?:number}).code===401)throw error;return {snapshot:this.owner===identity.accountId+':'+identity.epoch?this.cache:null,stale:true,pending};}
  });
 });}
 mutate(identity:BogunonIdentity,input:WorkMutation){const operation=workMutation(input);return this.lock(()=>this.session(identity,async()=>{
  const {entries,pending}=await this.load(identity),existing=pending.find(p=>p.operation.operationId===operation.operationId);
  if(existing&&JSON.stringify(existing.operation)!==JSON.stringify(operation))throw new WorkSyncError(409,'SYNC_OPERATION_REUSED');
  if(existing?.state==='conflict')throw new WorkSyncError(409,'SYNC_CONFLICT');
  if(!existing&&operation.action==='create'&&pending.some(p=>p.operation.kind===operation.kind&&p.operation.action==='create'))throw new WorkSyncError(409,'SYNC_PENDING_CREATE');
  if(pending.some(p=>p!==existing&&p.operation.kind===operation.kind&&p.operation.id&&p.operation.id===operation.id))throw new WorkSyncError(409,'SYNC_PENDING_ITEM');
  if(!existing){if(pending.length>=40)throw new WorkSyncError(503,'SYNC_QUEUE_FULL');pending.push({operation,state:'pending',attempts:0,nextAttempt:0});await this.save(identity,entries,pending);}
  return this.send(identity,operation,entries,pending);
 }));}
 private async send(identity:BogunonIdentity,operation:WorkMutation,entries:AccountEntries,pending:WorkPending[]){
  const item=pending.find(p=>p.operation.operationId===operation.operationId)!;
  try{
   const result=await this.session(identity,context=>this.api.request(context,operation));
   await this.save(identity,entries,pending.filter(p=>p!==item));
   // Never optimistically resurrect a receipt whose canonical item was subsequently deleted.
   this.cache=null;this.owner='';this.changed();return result;
  }catch(error){
   if((error as {code?:number}).code===401)throw error;
   const code=(error as {code?:number}).code??503;
   item.attempts++;item.nextAttempt=this.now()+Math.min(300000,1000*2**Math.min(item.attempts,8));
   if(code>=400&&code<500&&code!==408&&code!==429)item.state='conflict';
   await this.save(identity,entries,pending);this.changed();
   throw new WorkSyncError(code,item.state==='conflict'?'SYNC_CONFLICT':'SYNC_QUEUED');
  }
 }
 retry(identity:BogunonIdentity){return this.lock(()=>this.session<WorkView>(identity,async()=>{
  // Explicit owner reauthorization is required after a logout/restart. No background cross-account replay.
  const snapshot=await this.refresh(identity),loaded=await this.load(identity),acknowledged:string[]=[];
  for(const item of loaded.pending){
   if(item.operation.id&&snapshot.deletions.some(d=>d.kind===item.operation.kind&&d.item_id===item.operation.id))item.state='conflict';
  }
  await this.save(identity,loaded.entries,loaded.pending);
  for(const item of loaded.pending){
   if(item.state!=='pending'||item.nextAttempt>this.now())continue;
   const latest=await this.load(identity);
   try{await this.send(identity,item.operation,latest.entries,latest.pending);acknowledged.push(item.operation.operationId);}catch(error){if((error as {code?:number}).code===401)throw error;}
  }
  const {pending}=await this.load(identity);
  try{return {snapshot:await this.refresh(identity),stale:false,pending,acknowledged};}catch(error){if((error as {code?:number}).code===401)throw error;return {snapshot:null,stale:true,pending,acknowledged};}
 }));}
}
