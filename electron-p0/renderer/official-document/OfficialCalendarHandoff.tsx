import {useEffect,useRef,useState} from 'react';
import {LocalCalendarPanel} from '../local-calendar/LocalCalendarPanel';
import {officialCalendarPrefill} from './calendarDraft';
import type {CalendarPrefill} from '../local-calendar/calendarPrefill';

export function OfficialCalendarHandoff({text,titleHint='',disabled=false,onBusyChange}:Readonly<{
 text:string;titleHint?:string;disabled?:boolean;onBusyChange:(busy:boolean)=>void;
}>){
 const id=useRef<string|null>(null);
 const [draft,setDraft]=useState<CalendarPrefill|null>(null);
 const [saved,setSaved]=useState(false);
 useEffect(()=>()=>onBusyChange(false),[onBusyChange]);
 const close=()=>{setDraft(null);onBusyChange(false);};
 return <div className="od-calendar-handoff">
  <button type="button" disabled={disabled||saved||!!draft||!text.trim()} onClick={()=>{
   if(disabled||saved||draft||!text.trim())return;
   id.current??=crypto.randomUUID();
   setDraft(officialCalendarPrefill(text,id.current,titleHint));onBusyChange(true);
  }}>{saved?'일정 등록 완료':'할 일로 등록'}</button>
  <p>일정 등록 화면에서 내용을 검토한 뒤 BOGUNON 온라인, Google Calendar 또는 DESK 로컬을 선택해 저장합니다. 이 버튼만으로 등록하거나 AI를 호출하지 않습니다.</p>
  {saved&&<p role="status">선택한 일정 시스템에 등록했습니다. 기존 공문과 로컬 업무는 변경하지 않았습니다.</p>}
  {draft&&<LocalCalendarPanel initialDraft={draft} date={draft.date??undefined} onClose={close}
   onSaved={()=>{setSaved(true);close();}}/>}
 </div>;
}
