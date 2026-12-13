import {validTaskDate} from './local-tasks.js';
export type BogunonArea='healthWork'|'schoolSchedule'|'exercise'|'personal'|'project';
export type BogunonIdentity=Readonly<{accountId:string;epoch:number}>;
export type BogunonDraft=Readonly<{title:string;area:BogunonArea;startDate:string;endDate:string;allDay:boolean;startTime:string|null;endTime:string|null;location:string;description:string}>;
export type BogunonRow=Readonly<{id:string;user_id:string;sync_version?:number;title:string;area:BogunonArea;start_date:string;end_date:string;is_all_day:boolean;start_time:string|null;end_time:string|null;location:string|null;description:string|null;memo:string|null;updated_at:string;recurrence_frequency:string|null;recurrence_source_id:string|null;project_id:string|null;practical_schedule_id:string|null;event_type:string|null}>;
export type BogunonCommand=
 |(BogunonIdentity&Readonly<{action:'insert';requestId:string;draft:BogunonDraft}>)
 |(BogunonIdentity&Readonly<{action:'patch';operationId?:string;expectedVersion?:number;eventId:string;expectedUpdatedAt:string;draft:BogunonDraft}>)
 |(BogunonIdentity&Readonly<{action:'delete';operationId?:string;expectedVersion?:number;eventId:string;expectedUpdatedAt:string}>);
export type BogunonReply<T>=Readonly<{ok:true;data:T}>|Readonly<{ok:false;code:number;message:string}>;
export type BogunonStatus=Readonly<{configured:boolean;status:string;identity:BogunonIdentity|null}>;
export type BogunonCalendarBridge=Readonly<{
 status():Promise<BogunonReply<BogunonStatus>>;
 list(input:BogunonIdentity&Readonly<{start:string;endExclusive:string}>):Promise<BogunonReply<readonly BogunonRow[]>>;
 write(input:BogunonCommand):Promise<BogunonReply<BogunonRow|null>>;
 onChange?(listener:()=>void):()=>void;
 onData?(listener:()=>void):()=>void;
}>;
export const bogunonUuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
export const bogunonVersion=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(v)&&Number.isFinite(Date.parse(v));
export const bogunonKeys=(v:unknown,keys:readonly string[]):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===[...keys].sort().join(',');
const areas:readonly string[]=['healthWork','schoolSchedule','exercise','personal','project'];
const text=(v:unknown,max:number)=>typeof v==='string'&&v.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v);
const time=(v:unknown):v is string=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?$/.test(v);
export function validateBogunonDraft(value:unknown):BogunonDraft{
 if(!bogunonKeys(value,['title','area','startDate','endDate','allDay','startTime','endTime','location','description']))throw Error('일정 입력을 확인해 주세요.');
 const v=value;
 if(!text(v.title,120)||!(v.title as string).trim()||v.title!==(v.title as string).trim()||typeof v.area!=='string'||!areas.includes(v.area)||
 !validTaskDate(v.startDate)||!validTaskDate(v.endDate)||v.endDate<v.startDate||Date.parse(v.endDate)-Date.parse(v.startDate)>366*86400000||
 typeof v.allDay!=='boolean'||!text(v.location,200)||!text(v.description,4000)||
 (v.allDay?(v.startTime!==null||v.endTime!==null):(!time(v.startTime)||(v.endTime!==null&&!time(v.endTime))||
 (v.endTime!==null&&v.startDate===v.endDate&&v.endTime<=v.startTime))))throw Error('제목·날짜·시각·설명을 확인해 주세요.');
 return v as unknown as BogunonDraft;
}
export function parseBogunonRow(v:unknown,owner:string):BogunonRow{
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('서버 일정 형식을 확인하지 못했습니다.');
 const r=v as Record<string,unknown>;
 if(!bogunonUuid(r.id)||r.user_id!==owner||!bogunonVersion(r.updated_at))throw Error('서버 일정 소유자/버전을 확인하지 못했습니다.');
 if(!text(r.title,1000)||!(r.title as string).trim()||!areas.includes(String(r.area))||!validTaskDate(r.start_date)||!validTaskDate(r.end_date)||r.end_date<r.start_date||
 typeof r.is_all_day!=='boolean'||(r.location!==null&&!text(r.location,1000))||(r.description!==null&&!text(r.description,60000))||
 (r.is_all_day?(r.start_time!==null||r.end_time!==null):(!time(r.start_time)||(r.end_time!==null&&!time(r.end_time)))))throw Error('서버 일정 필드를 확인하지 못했습니다.');
 if(r.memo!==null&&!text(r.memo,60000))throw Error('서버 메모 형식을 확인하지 못했습니다.');
 for(const k of ['recurrence_frequency','recurrence_source_id','project_id','practical_schedule_id','event_type'])if(r[k]!==null&&typeof r[k]!=='string')throw Error('서버 연결 형식을 확인하지 못했습니다.');
 // Copy only the declared calendar DTO; never forward an unexpected server field into a Renderer.
 if(r.sync_version!==undefined&&(!Number.isSafeInteger(r.sync_version)||Number(r.sync_version)<1))throw Error('Invalid sync version');
 const fields=[...(r.sync_version===undefined?[]:['sync_version']),'id','user_id','title','area','start_date','end_date','is_all_day','start_time','end_time','location','description','memo','updated_at','recurrence_frequency','recurrence_source_id','project_id','practical_schedule_id','event_type'];
 return Object.fromEntries(fields.map(key=>[key,r[key]])) as unknown as BogunonRow;
}
export function bogunonDraftOf(r:BogunonRow):BogunonDraft{return {title:r.title,area:r.area,startDate:r.start_date,endDate:r.end_date,allDay:r.is_all_day,startTime:r.start_time,endTime:r.end_time,location:r.location??'',description:r.description??''};}
export function bogunonRestricted(r:BogunonRow){return !!(r.recurrence_frequency||r.recurrence_source_id||r.project_id||r.practical_schedule_id||r.area==='exercise'||r.event_type==='workout'||r.event_type==='tournament');}
