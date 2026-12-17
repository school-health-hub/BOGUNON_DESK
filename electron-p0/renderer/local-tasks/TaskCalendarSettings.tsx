import {useState} from 'react';
import {useOptionalLocalWorkspace} from './LocalWorkspaceProvider';
import type {TaskCalendarTarget} from '../../task-links';
export function TaskCalendarSettings(){
 const data=useOptionalLocalWorkspace(),[choices,setChoices]=useState<{title:string;target:TaskCalendarTarget}[]>([]),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 if(!data)return null;
 const load=async()=>{setBusy(true);try{
  const [google,bogunon]=await Promise.allSettled([window.electronGoogleCalendarRead?.calendars(),window.electronBogunonCalendar?.status()]);
  const next:typeof choices=[];
  if(google.status==='fulfilled'&&google.value){const r=google.value;for(const c of r.data)if(c.accessRole!=='reader')next.push({title:'Google · '+c.title,target:{service:'google',accountId:r.accountId,calendarId:c.id}});}
  if(bogunon.status==='fulfilled'&&bogunon.value?.ok&&bogunon.value.data.status==='signedIn'&&bogunon.value.data.identity)next.push({title:'BOGUNON · 내 보건업무 일정',target:{service:'bogunon',accountId:bogunon.value.data.identity.accountId,calendarId:'bogunon'}});
  setChoices(next);setNotice(next.length?'등록할 Calendar와 공유 범위를 확인한 뒤 승인하세요.':'연결된 쓰기 가능한 Calendar가 없습니다. 로컬 업무는 계속 사용할 수 있습니다.');
 }catch{setNotice('연결 상태를 확인하지 못했습니다.');}finally{setBusy(false);}};
 const choose=async(target:TaskCalendarTarget|null)=>{if(await data.configureTaskCalendar(target))setNotice(target?'이후 공문 업무는 승인한 Calendar 한 곳에만 연계됩니다. 기존 업무는 자동 전송하지 않습니다.':'외부 Calendar 자동 연계를 해제했습니다. 기존 일정은 변경하지 않습니다.');else setNotice('설정을 저장하지 못했습니다. 기존 설정을 유지합니다.');};
 return <details className="od-task-details"><summary>기본 업무 Calendar 설정</summary>
 <p>기본값은 외부 전송 안 함입니다. 공문 업무 등록을 승인하면 제목·날짜·제출 정보만 아래에서 승인한 한 곳에 보냅니다. 공유 캘린더라면 다른 구성원에게도 보일 수 있습니다. 개인정보가 없는지 확인하세요. BOGUNON은 현재 연결 계정의 일정이며 학교 공동 일정 전체에 전송하지 않습니다.</p>
 <p>현재: {data.document?.taskCalendar?(data.document.taskCalendar.service==='google'?'Google Calendar':'BOGUNON 내 일정'):'외부 전송 안 함'}</p>
 <button disabled={busy||data.busy} onClick={()=>void load()}>연결된 Calendar 확인</button>
 <button disabled={busy||data.busy} onClick={()=>void choose(null)}>외부 전송 안 함</button>
 {choices.map((c,i)=><button key={i} disabled={busy||data.busy} onClick={()=>void choose(c.target)}>{c.title} 연계 승인</button>)}
 <p role="status">{notice}</p></details>;
}
