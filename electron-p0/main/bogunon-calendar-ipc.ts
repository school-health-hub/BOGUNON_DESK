import type {WorkItemsService} from './work-items-service.js';
import {WorkSyncError,type WorkMutation,type WorkSnapshot} from '../work-items-protocol.js';
import {parseBogunonRow,bogunonRestricted} from '../bogunon-calendar-protocol.js';
import {ipcMain} from 'electron';
import type {WebContents} from 'electron';
import {assertSender} from './policy.js';
import type {AccountService} from './account-service.js';
import type {AccountConfig} from './account-network.js';
import {bogunonKeys,bogunonUuid,bogunonVersion,validateBogunonDraft,type BogunonCommand,type BogunonIdentity} from '../bogunon-calendar-protocol.js';
import {BogunonCalendarHttp,BogunonCalendarError} from './bogunon-calendar-http.js';
import {validTaskDate} from '../local-tasks.js';
export function calendarIdentity(value:unknown):BogunonIdentity{
 const v=value as Record<string,unknown>;
 if(!v||!bogunonUuid(v.accountId)||!Number.isSafeInteger(v.epoch)||Number(v.epoch)<0)throw new BogunonCalendarError(400);
 return {accountId:v.accountId,epoch:Number(v.epoch)};
}
export function calendarCommand(value:unknown):BogunonCommand{
 const v=value as Record<string,unknown>;calendarIdentity(v);
 if(v.action==='insert'&&bogunonKeys(v,['accountId','epoch','action','requestId','draft'])&&bogunonUuid(v.requestId)){validateBogunonDraft(v.draft);return v as unknown as BogunonCommand;}
 if((v.action==='patch'||v.action==='delete')&&bogunonKeys(v,['accountId','epoch','action','eventId','expectedUpdatedAt',...(v.action==='patch'?['draft']:[]),...('expectedVersion' in v?['expectedVersion','operationId']:[])])&&bogunonUuid(v.eventId)&&bogunonVersion(v.expectedUpdatedAt)){
  if('expectedVersion' in v&&(!Number.isSafeInteger(v.expectedVersion)||Number(v.expectedVersion)<1||!bogunonUuid(v.operationId)))throw new BogunonCalendarError(400);
  if(v.action==='patch')validateBogunonDraft(v.draft);return v as unknown as BogunonCommand;
 }
 throw new BogunonCalendarError(400);
}
export function createBogunonCalendarHandlers(service:Pick<AccountService,'calendarStatus'|'withCalendarSession'>,config:AccountConfig|null,fetcher:typeof fetch,authorize:(event:Parameters<typeof assertSender>[0])=>void,sync:WorkItemsService|null=null,syncRequested=!!sync){
 const api=config?new BogunonCalendarHttp(config,fetcher):null;
 const run=(arity:number,action:(arg:unknown)=>Promise<unknown>)=>async(event:Parameters<typeof assertSender>[0],...args:unknown[])=>{
  try{authorize(event);}catch{return {ok:false,code:403,message:'허용되지 않은 일정 요청입니다.'};}
  if(args.length!==arity)return {ok:false,code:400,message:'일정 요청 형식을 확인해 주세요.'};
  try{return {ok:true,data:await action(args[0])};}
  catch(error){const code=error instanceof BogunonCalendarError||error instanceof WorkSyncError?error.code:(error as {code?:unknown})?.code===401?401:400;return {ok:false,code,message:error instanceof WorkSyncError&&error.reason==='SYNC_QUEUED'?'전송 결과를 확인하지 못했습니다. 온라인 동기화의 대기 요청 재시도를 이용해 주세요.':new BogunonCalendarError(code).message};}
 };
 const withSession=<T,>(identity:BogunonIdentity,action:Parameters<AccountService['withCalendarSession']>[1])=>{
  if(!api)throw new BogunonCalendarError(503);
  return service.withCalendarSession(identity,async context=>{
   const controller=new AbortController(),abort=()=>controller.abort();
   context.signal.addEventListener('abort',abort,{once:true});if(context.signal.aborted)abort();
   const timer=setTimeout(abort,15000);
   try{return await action({...context,signal:controller.signal}) as T;}
   finally{clearTimeout(timer);context.signal.removeEventListener('abort',abort);}
  });
 };
 return {
  status:run(0,()=>service.calendarStatus()),
  list:run(1,async input=>{
   if(!bogunonKeys(input,['accountId','epoch','start','endExclusive'])||!validTaskDate(input.start)||!validTaskDate(input.endExclusive))throw new BogunonCalendarError(400);
   const identity=calendarIdentity(input);
   if(syncRequested&&!sync)throw new BogunonCalendarError(503);
   if(sync){const view=await sync.snapshot(identity);if(view.stale||!view.snapshot)throw new BogunonCalendarError(503);return view.snapshot.events.filter(row=>String(row.start_date)<String(input.endExclusive)&&String(row.end_date)>=String(input.start)).map(row=>parseBogunonRow(row,identity.accountId));}
   return withSession(identity,context=>api!.list(context,input.start as string,input.endExclusive as string));
  }),
  write:run(1,async input=>{
   const command=calendarCommand(input);
   if(syncRequested&&!sync)throw new BogunonCalendarError(503);
   if(sync){
    const draft=command.action==='delete'?null:command.draft;
    const values=draft?{title:draft.title,area:draft.area,start_date:draft.startDate,end_date:draft.endDate,is_all_day:draft.allDay,start_time:draft.startTime,end_time:draft.endTime,location:draft.location.trim()||null,description:draft.description.trim()||null}:undefined;
    let operation:WorkMutation;
    if(command.action==='insert'){
     if(command.draft.area==='exercise'||command.draft.area==='project')throw new BogunonCalendarError(400);
     operation={operationId:command.requestId,kind:'event',action:'create',values:{...values,event_type:command.draft.area==='schoolSchedule'?'school':command.draft.area==='personal'?'personal':'work'},links:[],reminders:[]};
    }
    else{
     if(!command.expectedVersion||!command.operationId)throw new WorkSyncError(409,'SYNC_VERSION_REQUIRED');
     const view=await sync.snapshot(command);if(view.stale||!view.snapshot)throw new BogunonCalendarError(503);
     const row=view.snapshot.events.find(r=>r.id===command.eventId);
     if(!row||row.sync_version!==command.expectedVersion||bogunonRestricted(parseBogunonRow(row,command.accountId)))throw new BogunonCalendarError(409);
     operation={operationId:command.operationId,kind:'event',action:command.action==='patch'?'update':'delete',id:command.eventId,expectedVersion:command.expectedVersion};
     if(values){const allowed=['title','area','event_type','start_date','end_date','is_all_day','start_time','end_time','location','description','memo','color_key','project_id','event_details','sticker_key','recurrence_frequency','recurrence_date'];operation.values={...Object.fromEntries(allowed.filter(k=>k in row).map(k=>[k,row[k]])),...values};operation.links=eventRelations(view.snapshot,'eventLinks',row.id);operation.reminders=eventRelations(view.snapshot,'eventReminders',row.id);}
    }
    const result=await sync.mutate(command,operation);return command.action==='delete'?null:parseBogunonRow(result,command.accountId);
   }
   return withSession(command,context=>api!.write(context,command));
  }),
 };
}
export function registerBogunonCalendar(service:AccountService,config:AccountConfig|null,fetcher:typeof fetch,authorize:(event:Parameters<typeof assertSender>[0])=>void,windows:()=>readonly WebContents[],sync:WorkItemsService|null=null,syncRequested=!!sync){
 const handlers=createBogunonCalendarHandlers(service,config,fetcher,authorize,sync,syncRequested);
 for(const [method,handler] of Object.entries(handlers))ipcMain.handle('p2:bogunon-calendar:'+method,async(event,...args:unknown[])=>{const result=await handler(event,...args);if(method==='write'&&result.ok){for(const contents of windows())if(!contents.isDestroyed())contents.send('p2:bogunon-calendar:data-changed');}return result;});
 const unsubscribe=service.subscribeCalendar(()=>{for(const contents of windows())if(!contents.isDestroyed())contents.send('p2:bogunon-calendar:changed');});
 return ()=>{unsubscribe();for(const method of Object.keys(handlers))ipcMain.removeHandler('p2:bogunon-calendar:'+method);};
}

function eventRelations(snapshot:WorkSnapshot,key:'eventLinks'|'eventReminders',id:string){return snapshot[key].filter(r=>r.event_id===id).sort((a,b)=>Number(a.position??0)-Number(b.position??0)).map(r=>key==='eventLinks'?{title:r.title,url:r.url}:{offsetMinutes:r.offset_minutes,referenceType:r.reference_type});}
