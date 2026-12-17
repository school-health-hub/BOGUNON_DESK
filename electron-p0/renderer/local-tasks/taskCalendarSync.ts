import type {LocalTaskDocument} from '../../local-tasks';
import type {TaskCalendarLink} from '../../task-links';
import {submitGoogleWrite} from '../google-calendar/write-model';
import {submitBogunonWrite} from '../bogunon-calendar/BogunonCalendarRuntime';
import {shiftDate} from '../google-calendar/read-model';
import {evaluateOfficialDocumentOutbound} from '../../../src/official-document/officialDocumentAiService';
export async function writeTaskCalendar(link:TaskCalendarLink){
 if(!navigator.onLine)throw Error('네트워크 연결을 확인해 주세요.');
 if(!evaluateOfficialDocumentOutbound(link.title+'\n'+link.description).canConfirm)throw Error('Calendar 전송 정보의 개인정보를 확인해 주세요.');
 const target=link.target;
 if(target.service==='google'){
  const r=await window.electronGoogleCalendarRead?.calendars();
  if(!r||r.accountId!==target.accountId||!r.data.some(c=>c.id===target.calendarId&&c.accessRole!=='reader'))throw Error('승인한 Google 계정·캘린더 쓰기 권한을 확인해 주세요.');
  const event=await submitGoogleWrite({action:'insert',accountId:target.accountId,calendarId:target.calendarId,requestId:link.requestId,
   draft:{title:link.title,description:link.description,location:'',allDay:true,start:link.date,endExclusive:shiftDate(link.date,1)}});
  if(!event||event.eventId!==link.requestId||event.accountId!==target.accountId||event.calendarId!==target.calendarId)throw Error('Calendar 응답을 확인하지 못했습니다.');
  return event.eventId;
 }
 const status=await window.electronBogunonCalendar?.status();
 if(!status?.ok||status.data.status!=='signedIn'||status.data.identity?.accountId!==target.accountId)throw Error('승인한 BOGUNON 계정 연결을 확인해 주세요.');
 const requestId=link.requestId.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5');
 const row=await submitBogunonWrite({...status.data.identity,action:'insert',requestId,draft:{title:link.title,area:'healthWork',startDate:link.date,endDate:link.date,allDay:true,startTime:null,endTime:null,location:'',description:link.description}});
 if(!row)throw Error('BOGUNON 저장 결과를 확인하지 못했습니다.');return row.id;
}
export async function syncTaskCalendars(ids:readonly string[],read:()=>LocalTaskDocument|null,persist:(tasks:LocalTaskDocument['tasks'],id:string)=>Promise<boolean>,write=writeTaskCalendar){
 let failed=0,linked=0;
 for(const id of ids){
  const task=read()?.tasks.find(t=>t.id===id),link=task?.calendarLink;
  if(!task||!link||link.state==='linked')continue;
  try{
   const eventId=await write(link),doc=read(),current=doc?.tasks.find(t=>t.id===id);
   if(!doc||!current||JSON.stringify(current.calendarLink)!==JSON.stringify(link))throw Error('업무가 변경되었습니다.');
   if(!await persist(doc.tasks.map(t=>t.id===id?{...t,calendarLink:{...link,eventId,state:'linked'}}:t),id))throw Error('연계 결과를 저장하지 못했습니다.');
   linked++;
  }catch{failed++;}
 }
 return {linked,failed};
}
