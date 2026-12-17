import type {AccountConfig} from './account-network.js';
import {bogunonDraftOf,bogunonRestricted,bogunonUuid,bogunonVersion,parseBogunonRow,validateBogunonDraft,type BogunonCommand,type BogunonDraft,type BogunonRow} from '../bogunon-calendar-protocol.js';
import {validTaskDate} from '../local-tasks.js';

export const BOGUNON_COLUMNS='id,user_id,title,area,start_date,end_date,is_all_day,start_time,end_time,location,description,memo,updated_at,recurrence_frequency,recurrence_source_id,project_id,practical_schedule_id,event_type';
export class BogunonCalendarError extends Error{constructor(readonly code:number){super(code===401?'BOGUNON 계정을 다시 연결해 주세요.':code===403?'BOGUNON 일정 권한 또는 연결 일정의 편집 범위를 확인해 주세요.':code===409?'일정이 변경·삭제됐거나 같은 요청과 충돌했습니다. 다시 조회해 주세요.':code===400?'BOGUNON 일정 입력을 확인해 주세요.':'BOGUNON 서버 결과를 확인하지 못했습니다. 로컬로 대체 저장하지 않습니다.');}}
export function allowedBogunonCalendarRequest(value:string,method:string,origin:string){
 try{const u=new URL(value),p=u.searchParams;
 if(new Set(p.keys()).size!==p.size)return false;
 if(u.origin!==origin||u.username||u.password||u.hash||u.pathname!=='/rest/v1/events'||p.get('select')!==BOGUNON_COLUMNS)return false;
 if(method==='POST')return p.size===1;
 if(!['GET','PATCH','DELETE'].includes(method)||!bogunonUuid(p.get('user_id')?.slice(3))||!p.get('user_id')?.startsWith('eq.'))return false;
 if([...p.keys()].some(k=>!['select','user_id','id','updated_at','start_date','end_date','order','limit','offset'].includes(k)))return false;
 if(p.has('id')&&(!p.get('id')?.startsWith('eq.')||!bogunonUuid(p.get('id')!.slice(3))))return false;
 if(method!=='GET')return p.size===4&&p.has('id')&&p.get('updated_at')?.startsWith('eq.')===true&&bogunonVersion(p.get('updated_at')!.slice(3));
 if(p.has('updated_at'))return false;
 if(p.has('id'))return p.size===3;
 return p.size===7&&p.get('start_date')?.startsWith('lt.')===true&&validTaskDate(p.get('start_date')!.slice(3))&&
 p.get('end_date')?.startsWith('gte.')===true&&validTaskDate(p.get('end_date')!.slice(4))&&p.get('order')==='start_date.asc,id.asc'&&p.get('limit')==='50'&&/^(0|[1-9]\d{0,3})$/.test(p.get('offset')??'');
 }catch{return false;}
}
export type BogunonSession={userId:string;accessToken:string;signal:AbortSignal};
export class BogunonCalendarHttp{
 constructor(private config:AccountConfig,private fetcher:typeof fetch){}
 private async request(context:BogunonSession,method:string,params:URLSearchParams,body?:object):Promise<unknown[]>{
  const url=this.config.origin+'/rest/v1/events?'+params;
  if(!allowedBogunonCalendarRequest(url,method,this.config.origin)||!bogunonUuid(context.userId)||!context.accessToken)throw new BogunonCalendarError(403);
  const controller=new AbortController(),abort=()=>controller.abort();
  context.signal.addEventListener('abort',abort,{once:true});if(context.signal.aborted)abort();
  const timer=setTimeout(abort,10000);
  try{
   const payload=body?JSON.stringify(body):undefined;
   if(payload&&Buffer.byteLength(payload)>32768)throw new BogunonCalendarError(400);
   const response=await this.fetcher(url,{method,headers:{apikey:this.config.publishableKey,authorization:'Bearer '+context.accessToken,'content-type':'application/json',prefer:'return=representation'},
    body:payload,signal:controller.signal,credentials:'omit',redirect:'error',cache:'no-store'});
   if(response.redirected||response.url&&response.url!==url||controller.signal.aborted)throw new BogunonCalendarError(0);
   if(!response.ok)throw new BogunonCalendarError(response.status===401||response.status===403?response.status:response.status===409?409:0);
   if(!response.body)throw new BogunonCalendarError(0);
   const reader=response.body.getReader(),chunks:Uint8Array[]=[];let bytes=0;
   try{while(true){const part=await reader.read();if(controller.signal.aborted)throw new BogunonCalendarError(0);if(part.done)break;bytes+=part.value.length;if(bytes>1024*1024)throw new BogunonCalendarError(0);chunks.push(part.value);}}
   finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
   const result:unknown=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(!Array.isArray(result))throw new BogunonCalendarError(0);return result;
  }catch(error){if(error instanceof BogunonCalendarError)throw error;throw new BogunonCalendarError(0);}
  finally{clearTimeout(timer);context.signal.removeEventListener('abort',abort);}
 }
 private params(userId:string){return new URLSearchParams({select:BOGUNON_COLUMNS,user_id:'eq.'+userId});}
 private async one(context:BogunonSession,id:string){const p=this.params(context.userId);p.set('id','eq.'+id);const rows=await this.request(context,'GET',p);if(rows.length>1)throw new BogunonCalendarError(0);return rows.length?parseBogunonRow(rows[0],context.userId):null;}
 async list(context:BogunonSession,start:string,endExclusive:string){
  if(!validTaskDate(start)||!validTaskDate(endExclusive)||endExclusive<=start||Date.parse(endExclusive)-Date.parse(start)>100*86400000)throw new BogunonCalendarError(400);
  const output=new Map<string,BogunonRow>();let totalBytes=0;
  for(let offset=0;offset<2000;offset+=50){
   context.signal.throwIfAborted();const p=this.params(context.userId);p.set('start_date','lt.'+endExclusive);p.set('end_date','gte.'+start);p.set('order','start_date.asc,id.asc');p.set('limit','50');p.set('offset',String(offset));
   const rows=await this.request(context,'GET',p);
   for(const raw of rows){const row=parseBogunonRow(raw,context.userId);totalBytes+=Buffer.byteLength(JSON.stringify(row));if(totalBytes>4*1024*1024)throw new BogunonCalendarError(0);output.set(row.id,row);}
   if(rows.length<50)return [...output.values()];
  }
  throw new BogunonCalendarError(0); // Never mark a truncated result as successfully synchronized.
 }
 private fields(draft:BogunonDraft){return {title:draft.title,start_date:draft.startDate,end_date:draft.endDate,is_all_day:draft.allDay,start_time:draft.startTime,end_time:draft.endTime,location:draft.location.trim()||null,description:draft.description.trim()||null};}
 private same(row:BogunonRow,draft:BogunonDraft){const value=bogunonDraftOf(row),time=(s:string|null)=>{if(s===null)return null;const [base,fraction='']=s.split('.'),parts=base!.split(':'),tail=fraction.replace(/0+$/,'');return parts[0]+':'+parts[1]+':'+(parts[2]??'00')+(tail?'.'+tail:'');};return value.title===draft.title&&value.area===draft.area&&value.startDate===draft.startDate&&value.endDate===draft.endDate&&value.allDay===draft.allDay&&time(value.startTime)===time(draft.startTime)&&time(value.endTime)===time(draft.endTime)&&value.location===draft.location.trim()&&value.description===draft.description.trim();}
 async write(context:BogunonSession,command:BogunonCommand){
  if(command.action==='insert'){
   const draft=validateBogunonDraft(command.draft);if((draft.area==='project'||draft.area==='exercise')||!bogunonUuid(command.requestId))throw new BogunonCalendarError(400);
   const body={id:command.requestId,user_id:context.userId,...this.fields(draft),area:draft.area,event_type:({healthWork:'work',schoolSchedule:'school',exercise:'workout',personal:'personal'} as const)[draft.area]};
   try{const rows=await this.request(context,'POST',new URLSearchParams({select:BOGUNON_COLUMNS}),body);if(rows.length!==1||parseBogunonRow(rows[0],context.userId).id!==command.requestId)throw new BogunonCalendarError(0);}
   catch(error){if(!(error instanceof BogunonCalendarError)||![0,409].includes(error.code))throw error;const replay=await this.one(context,command.requestId);if(!replay||!this.same(replay,draft))throw new BogunonCalendarError(409);return replay;}
   const saved=await this.one(context,command.requestId);if(!saved||!this.same(saved,draft))throw new BogunonCalendarError(0);return saved;
  }
  if(!bogunonUuid(command.eventId)||!bogunonVersion(command.expectedUpdatedAt))throw new BogunonCalendarError(400);
  const before=await this.one(context,command.eventId);
  if(!before||before.updated_at!==command.expectedUpdatedAt)throw new BogunonCalendarError(409);
  if(bogunonRestricted(before))throw new BogunonCalendarError(403);
  const p=this.params(context.userId);p.set('id','eq.'+command.eventId);p.set('updated_at','eq.'+command.expectedUpdatedAt);
  if(command.action==='delete'){
   const rows=await this.request(context,'DELETE',p);if(rows.length!==1||parseBogunonRow(rows[0],context.userId).id!==command.eventId)throw new BogunonCalendarError(409);
   if(await this.one(context,command.eventId))throw new BogunonCalendarError(0);return null;
  }
  const draft=validateBogunonDraft(command.draft);if(draft.area!==before.area)throw new BogunonCalendarError(400);
  const rows=await this.request(context,'PATCH',p,this.fields(draft));if(rows.length!==1)throw new BogunonCalendarError(409);
  const reply=parseBogunonRow(rows[0],context.userId);if(reply.id!==command.eventId||!this.same(reply,draft))throw new BogunonCalendarError(0);
  const saved=await this.one(context,command.eventId);if(!saved||saved.updated_at!==reply.updated_at||!this.same(saved,draft))throw new BogunonCalendarError(409);return saved;
 }
}
