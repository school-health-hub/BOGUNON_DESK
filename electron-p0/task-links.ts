import type {LocalTask} from './local-tasks.js';
export type TaskDetails=Readonly<{destination:string;method:string;materials:string;content:string;evidence:string;urgent:boolean}>;
export type TaskCalendarTarget=Readonly<{service:'google'|'bogunon';accountId:string;calendarId:string}>;
export type TaskCalendarLink=Readonly<{target:TaskCalendarTarget;requestId:string;date:string;title:string;description:string;state:'pending'|'linked';eventId:string|null}>;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v:Record<string,unknown>,expected:string[])=>Object.keys(v).sort().join(',')===expected.sort().join(',');
const text=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v);
export function validTaskDetails(v:unknown):v is TaskDetails{return record(v)&&keys(v,['destination','method','materials','content','evidence','urgent'])&&['destination','method','materials','content','evidence'].every(k=>text(v[k],2000))&&typeof v.urgent==='boolean';}
export function validTaskTarget(v:unknown):v is TaskCalendarTarget{return record(v)&&keys(v,['service','accountId','calendarId'])&&(v.service==='google'||v.service==='bogunon')&&text(v.accountId,512)&&!!v.accountId&&text(v.calendarId,1024)&&!!v.calendarId&&(v.service!=='bogunon'||v.calendarId==='bogunon');}
export function validTaskLink(v:unknown):v is TaskCalendarLink{return record(v)&&keys(v,['target','requestId','date','title','description','state','eventId'])&&validTaskTarget(v.target)&&typeof v.requestId==='string'&&/^[a-f0-9]{32}$/.test(v.requestId)&&typeof v.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&text(v.title,120)&&!!v.title&&text(v.description,4000)&&(v.state==='pending'&&v.eventId===null||v.state==='linked'&&text(v.eventId,1024)&&!!v.eventId);}
export function taskCalendarDescription(t:LocalTask){const d=t.details;return [
 '수행일: '+t.scheduledDate,t.dueDate?'마감일: '+t.dueDate:'',
 d?.destination?'제출처: '+d.destination:'',d?.method?'제출방법: '+d.method:'',
 d?.materials?'제출 자료: '+d.materials:'',d?.content?'업무 내용: '+d.content:''
].filter(Boolean).join('\n').slice(0,4000);}
export function makeTaskLink(t:LocalTask,target:TaskCalendarTarget):TaskCalendarLink{return {target,requestId:t.id.replace(/-/g,''),date:t.dueDate??t.scheduledDate,title:t.title,description:taskCalendarDescription(t),state:'pending',eventId:null};}
export function taskLinkKey(link:TaskCalendarLink){return JSON.stringify([link.target.service==='google'?'GOOGLE_CALENDAR':'BOGUNON',link.target.accountId,link.target.calendarId,link.eventId??(link.target.service==='google'?link.requestId:link.requestId.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5'))]);}

export function validPersonalEventKey(v:unknown):v is string{if(typeof v!=='string'||v.length>3500)return false;try{const a=JSON.parse(v);return Array.isArray(a)&&a.length===4&&['GOOGLE_CALENDAR','BOGUNON'].includes(a[0])&&a.slice(1).every(s=>typeof s==='string'&&!!s&&s.length<=1024)&&JSON.stringify(a)===v;}catch{return false;}}
