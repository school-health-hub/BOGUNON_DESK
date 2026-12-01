import {useWorkConfirmation} from '../WorkConfirmation';
import {useEffect,useMemo,useRef,useState} from 'react';
import {CalendarDays,ChevronLeft,ChevronRight} from 'lucide-react';
import {getCalendarMonthCells} from '../../../src/widgets/CalendarWidget';
import {useWidgetSession} from '../../../src/dashboard/WidgetSessionContext';
import {validTaskDate} from '../../local-tasks';
import {EVENT_CATEGORIES,conflictingEvents,eventTimeLabel,kstDate,validateEventDraft,type LocalEvent,type LocalEventDraft} from '../../local-events';
import {SurfaceDialog} from '../SurfaceDialog';
import {useLocalCalendar} from './LocalCalendarProvider';
import {useGoogleCalendarRead} from '../google-calendar/GoogleCalendarReadProvider';
import {googleTimingLabel} from '../google-calendar/dashboard-projection';
import {GoogleCalendarSettings} from '../google-calendar/GoogleCalendarSettings';
import {GoogleEventEditor} from '../google-calendar/GoogleEventEditor';
import type {GoogleEvent,UnifiedEvent} from '../google-calendar/read-model';
import {displayEventOnDate,displayInterval,eventKey,mergeDisplayEvents,shiftDate} from '../google-calendar/read-model';
import {submitGoogleWrite} from '../google-calendar/write-model';
import './calendar.css';
const dayKey=(year:number,month:number,day:number)=>`${String(year).padStart(4,'0')}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
const blank=(date:string):LocalEventDraft=>({id:crypto.randomUUID(),title:'',startDate:date,endDate:date,startTime:null,endTime:null,allDay:true,description:'',location:'',category:'행사'});
type Editor={draft:LocalEventDraft;original:string;expected:string|null};
const draftOf=({createdAt:_created,updatedAt:_updated,...draft}:LocalEvent)=>draft;
export function LocalCalendarPanel({date,initialEventKey,onClose,palette=false}:{date?:string;initialEventKey?:string;onClose:()=>void;palette?:boolean}){
 const confirmWork=useWorkConfirmation();
 const data=useLocalCalendar(),{now}=useWidgetSession(),today=kstDate(now),initial=date&&validTaskDate(date)?date:today;
 const [calendarSettings,setCalendarSettings]=useState(false);
 const [destination,setDestination]=useState('');
 const [destinationAccount,setDestinationAccount]=useState<string>();
 const [selectedDate,setSelectedDate]=useState(initial),[month,setMonth]=useState(initial.slice(0,7)),[selected,setSelected]=useState<string|null>(null),[editor,setEditor]=useState<Editor|null>(null),[pending,setPending]=useState(false),[notice,setNotice]=useState('');const locked=useRef(false),live=useRef(true);
 const monthStart=month+'-01';
 const monthEnd=shiftDate(monthStart,32);
 const google=useGoogleCalendarRead({start:monthStart,endExclusive:monthEnd});
 const upcomingEnd=shiftDate(today,38);
 const todayRead=useGoogleCalendarRead({start:today,endExclusive:upcomingEnd});
 const [googleSelected,setGoogleSelected]=useState<GoogleEvent|null>(null);
 const pendingEvent=useRef(initialEventKey);
 useEffect(()=>{
  const key=pendingEvent.current;
  if(!key)return;
  if(key.startsWith('local-event:')&&data.document){
   pendingEvent.current=undefined;
   const event=data.document.events.find(item=>'local-event:'+item.id===key);
   if(event)setSelected(event.id);
  }else if(google.available&&!google.pending){
   pendingEvent.current=undefined;
   const event=google.events.find(item=>eventKey(item)===key);
   if(event)setGoogleSelected(event);
  }
 },[data.document,google.available,google.pending,google.events]);
 const googleDetail=googleSelected?.accountId===google.accountId &&
  !google.hidden.includes(googleSelected?.calendarId ?? '')?googleSelected:null;
 const writable=google.stale?[]:google.calendars.filter(calendar=>calendar.accessRole!=='reader');
 useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
 // The provider rejects stale writes even if a refresh occurs while this form is open.
 const events=data.document?.events??[],[year,monthNumber]=month.split('-').map(Number),cells=useMemo(()=>getCalendarMonthCells(year!,monthNumber!-1),[month]);
 const monthEvents=mergeDisplayEvents(events,google.events);
 const todayEvents=mergeDisplayEvents(events,[...google.events,...todayRead.events]);
 const counts=new Map(cells.filter((d):d is number=>d!==null).map(day=>{
  const key=dayKey(year!,monthNumber!,day);
  return [key,monthEvents.filter(event=>displayEventOnDate(event,key)).length];
 }));
 const dayEvents=monthEvents.filter(event=>displayEventOnDate(event,selectedDate));
 const detail=events.find(event=>event.id===selected);
 const dirty=!!editor&&JSON.stringify(editor.draft)!==editor.original;
 const confirmDiscard=()=>confirmWork({title:'일정 관리',message:'저장하지 않은 일정 입력을 닫을까요? 기존 저장 일정과 업무는 유지됩니다.',action:'편집 닫기',danger:true});
 const discard=()=>{if(locked.current)return false;pendingEvent.current=undefined;setEditor(null);setGoogleSelected(null);return true;};
 const close=async ()=>{if(((!dirty||await confirmDiscard())&&discard())){live.current=false;onClose();}};
 const selectDate=async (value:string)=>{if(!((!dirty||await confirmDiscard())&&discard()))return;setSelectedDate(value);setSelected(null);};
 const move=async (delta:number)=>{if(!((!dirty||await confirmDiscard())&&discard()))return;const next=new Date(Date.UTC(year!,monthNumber!-1+delta,1));const key=dayKey(next.getUTCFullYear(),next.getUTCMonth()+1,1);if(!validTaskDate(key))return;setMonth(key.slice(0,7));setSelectedDate(key);setSelected(null);};
 const start=async (event?:LocalEvent)=>{if(!((!dirty||await confirmDiscard())&&discard()))return;const draft=event?draftOf(event):blank(selectedDate);setDestination('');setSelected(event?.id??null);setEditor({draft,original:JSON.stringify(draft),expected:event?.updatedAt??null});setNotice('');};
 const update=(patch:Partial<LocalEventDraft>)=>setEditor(current=>current?{...current,draft:{...current.draft,...patch}}:null);
 let overlaps:readonly LocalEvent[]=[];if(editor){try{overlaps=conflictingEvents(validateEventDraft({...editor.draft,title:editor.draft.title.trim(),location:editor.draft.location.trim()}),events);}catch{/* Validation is reported on submit; no guessed times. */}}
 const save=async()=>{
  if(!editor||locked.current||data.busy||data.recovered||!data.document)return;
  let draft;try{draft=validateEventDraft({...editor.draft,title:editor.draft.title.trim(),location:editor.draft.location.trim()});}catch(e){setNotice(e instanceof Error?e.message:'일정 입력을 확인해 주세요.');return;}
  if(destination){
   const calendar=writable.find(item=>item.id===destination);
   if(editor.expected||!google.accountId||google.accountId!==destinationAccount||!calendar){setNotice('Google 연결과 캘린더 권한을 확인해 주세요.');return;}
   locked.current=true;setPending(true);
   try {
    await submitGoogleWrite({action:'insert',accountId:google.accountId,calendarId:calendar.id,
     requestId:draft.id.replaceAll('-',''),draft:{title:draft.title,description:draft.description,
      location:draft.location,allDay:draft.allDay,
      start:draft.allDay?draft.startDate:`${draft.startDate}T${draft.startTime}:00+09:00`,
      endExclusive:draft.allDay?shiftDate(draft.endDate,1):`${draft.endDate}T${draft.endTime}:00+09:00`}});
    if(live.current){setEditor(null);setNotice('Google 일정에 저장했습니다.');}
   } catch(error){if(live.current)setNotice(error instanceof Error?error.message:'Google 일정 저장 실패');}
   finally{locked.current=false;if(live.current)setPending(false);}
   return;
  }
  if(overlaps.length&&!(await confirmWork({title:"일정 관리",message:`시간이 겹치는 일정 ${overlaps.length}개가 있습니다. 검토한 일정을 저장할까요?`,action:"저장"})))return;
  locked.current=true;setPending(true);
  try{if(await data.save(draft,editor.expected)){if(live.current){setSelected(draft.id);setSelectedDate(draft.startDate);setMonth(draft.startDate.slice(0,7));setEditor(null);setNotice('독립 로컬 일정을 저장했습니다. Dashboard에 반영됐습니다. 서버로 전송하지 않았습니다.');}}else if(live.current)setNotice('저장하지 못했습니다. 기존 자료와 입력을 유지합니다.');}
  finally{locked.current=false;if(live.current)setPending(false);}
 };
 const remove=async()=>{
  if(!detail||locked.current||data.busy||data.recovered||!(await confirmWork({title:"일정 관리",message:`'${detail.title}' 일정을 삭제할까요? 기존 업무는 삭제하지 않습니다.`,action:"일정 삭제",danger:true})))return;
  locked.current=true;setPending(true);try{if(await data.remove(detail.id,detail.updatedAt)&&live.current){setSelected(null);setEditor(null);setNotice('일정을 삭제했습니다. 기존 업무는 유지됩니다.');}}finally{locked.current=false;if(live.current)setPending(false);}
 };
 const upcoming=todayEvents.filter(event=>displayInterval(event)[1]>now.getTime()).slice(0,5);
 const selectEvent=async (event:UnifiedEvent, jump=false)=>{
  if(!((!dirty||await confirmDiscard())&&discard()))return;
  if(jump){
   const date=kstDate(new Date(Math.max(displayInterval(event)[0],Date.parse(today+'T00:00:00+09:00'))));
   setMonth(date.slice(0,7));setSelectedDate(date);
  }
  if(event.source==='GOOGLE_CALENDAR'){setSelected(null);setGoogleSelected(event);}
  else setSelected(event.eventId);
 };
 const label=(event:UnifiedEvent)=>{
  if(event.source==='GOOGLE_CALENDAR')return <>Google · {event.color&&/^#[0-9a-f]{6}$/i.test(event.color)&&
    <span aria-hidden="true" style={{color:event.color}}>● </span>}{googleTimingLabel(event)} · {event.title}</>;
  const local=events.find(item=>item.id===event.eventId);
  return <>{local?eventTimeLabel(local):googleTimingLabel(event)} · {event.title}</>;
 };
 const stale=google.stale||todayRead.stale;
 const bridge=palette?window.electronGoogleCalendar:undefined;
 const hasDetail=!!(detail||editor||googleDetail);
 const back=async()=>{if((!dirty||await confirmDiscard())&&discard())setSelected(null);};
 return <SurfaceDialog title={google.available?'일정':'독립 로컬 일정'} closeDisabled={pending} onClose={close}><div className={`local-calendar${palette?' lc-palette':''}`}>
  <p>{google.available?'DESK 로컬 일정 및 Google Calendar 일정':'개인 로컬 일정'} · 한국 표준시(KST). 학생 이름·질병·상담·투약 기록은 입력하지 마세요.</p>
  {Intl.DateTimeFormat().resolvedOptions().timeZone!=='Asia/Seoul'&&<p>이 PC의 시간대는 {Intl.DateTimeFormat().resolvedOptions().timeZone}입니다. 이 일정창의 오늘·시간은 KST이며, 기존 Dashboard 날짜 위젯은 PC 날짜 기준을 유지합니다.</p>}
  {!data.available&&<p role="alert">이 실행본에는 일정 저장 연결이 없습니다.</p>}{data.error&&<p role="alert">{data.error}</p>}{data.recovered&&<p role="alert">백업을 읽기 전용으로 표시합니다. 원본을 덮어쓰지 않습니다.</p>}
  <div className="lc-toolbar"><button type="button" disabled={pending} onClick={()=>{void data.refresh();google.refresh?.();}}>일정 다시 불러오기</button>
  {bridge&&<button type="button" disabled={pending} aria-pressed={calendarSettings} onClick={async()=>{
    if((!dirty||await confirmDiscard())&&discard()){setSelected(null);setCalendarSettings(value=>!value);}
  }}>캘린더 연결</button>}</div><p role="status">{notice}</p>
  {calendarSettings&&bridge?<GoogleCalendarSettings bridge={bridge}/>:<>
  <nav className="lc-toolbar" aria-label="일정 월 이동"><button disabled={pending||month==='1000-01'} aria-label="이전 달" onClick={()=>move(-1)}><ChevronLeft size={18}/></button><strong>{year}년 {monthNumber}월</strong><button disabled={pending||month==='9999-12'} aria-label="다음 달" onClick={()=>move(1)}><ChevronRight size={18}/></button><button disabled={pending} onClick={async ()=>{if(((!dirty||await confirmDiscard())&&discard())){setMonth(today.slice(0,7));setSelectedDate(today);setSelected(null);}}}>오늘로 이동</button><button disabled={pending||data.busy||data.recovered||!data.document} onClick={()=>start()}><CalendarDays size={18}/>일정 추가</button></nav>
  <div className={`lc-columns${hasDetail?' lc-has-detail':''}`}><section className="lc-browser"><h2>월간 달력</h2><div className="lc-grid" aria-label={`${month} 달력`}>
   {['일','월','화','수','목','금','토'].map(value=><span className="lc-weekday" key={value}>{value}</span>)}
   {cells.map((day,index)=>day===null?<span key={`empty-${index}`}/>:<button disabled={pending} key={day} aria-label={`${dayKey(year!,monthNumber!,day)} 일정 ${(counts.get(dayKey(year!,monthNumber!,day))??0)}개`} aria-pressed={selectedDate===dayKey(year!,monthNumber!,day)} aria-current={dayKey(year!,monthNumber!,day)===today?'date':undefined} onClick={()=>selectDate(dayKey(year!,monthNumber!,day))}><strong>{day}</strong><small>{counts.get(dayKey(year!,monthNumber!,day))||''}</small></button>)}
  </div><h2>{selectedDate} 일정</h2>
  {dayEvents.length?<ul>{dayEvents.map(event=><li key={eventKey(event)}>
   <button type="button" disabled={pending} onClick={()=>void selectEvent(event)}>{label(event)}</button>
  </li>)}</ul>:google.pending||!data.document?<p>일정을 불러오지 못했거나 불러오는 중입니다.</p>
   :google.failed?<p role="alert">Google 일정을 불러오지 못했습니다.</p>
   :<p>선택한 날짜에 일정이 없습니다. 업무 마감과 별도로 일정을 추가하세요.</p>}
  {stale&&<p role="status">Google 일정은 마지막 동기화 기준이며 읽기 전용입니다. {(google.loadedAt??todayRead.loadedAt)&&
   <time dateTime={google.loadedAt??todayRead.loadedAt}>{new Date(google.loadedAt??todayRead.loadedAt??'').toLocaleString('ko-KR')}</time>}</p>}
  <h3>오늘 일정 · {today} KST</h3><p>{todayEvents.filter(event=>displayEventOnDate(event,today)).length}개</p>
  <h3>다가오는 일정</h3>{upcoming.length?<ul>{upcoming.map(event=><li key={eventKey(event)}>
   <button type="button" disabled={pending} onClick={()=>void selectEvent(event,true)}>
    {kstDate(new Date(displayInterval(event)[0]))} · {label(event)}
   </button>
  </li>)}</ul>:<p>{todayRead.pending?'다가오는 일정을 불러오는 중입니다.':'다가오는 일정이 없습니다.'}</p>}
  </section><section className="lc-inspector" aria-label="일정 상세 편집">
   {palette&&hasDetail&&<button type="button" className="lc-back" disabled={pending} onClick={()=>void back()}>일정 목록으로</button>}
   {googleDetail&&<GoogleEventEditor key={JSON.stringify([googleDetail.calendarId,googleDetail.eventId])}
    event={googleDetail} calendars={google.calendars} readOnly={stale||google.pending||todayRead.pending}
    onChange={()=>{setGoogleSelected(null);setNotice('Google 일정 변경이 완료되었습니다.');}}/>}
   {editor?<form onSubmit={e=>{e.preventDefault();void save();}}><fieldset disabled={pending}><legend>{editor.expected?'일정 수정':'새 일정'}</legend>
    {!editor.expected&&(destination||writable.length>0)&&<label>저장 대상<select value={destination} onChange={e=>{setDestination(e.target.value);setDestinationAccount(google.accountId);}}>
     <option value="">DESK 로컬 일정</option>{writable.map(calendar=><option key={calendar.id} value={calendar.id}>Google · {calendar.title}</option>)}
    </select></label>}
    <label>일정 제목<input required maxLength={120} value={editor.draft.title} onChange={e=>update({title:e.target.value})}/></label>
    <label className="lc-check"><input type="checkbox" checked={editor.draft.allDay} onChange={e=>update({allDay:e.target.checked,startTime:e.target.checked?null:'09:00',endTime:e.target.checked?null:'10:00'})}/>종일 일정</label>
    <div className="lc-fields"><label>시작 날짜<input required type="date" min="1000-01-01" max="9999-12-31" value={editor.draft.startDate} onChange={e=>update({startDate:e.target.value})}/></label><label>종료 날짜<input required type="date" min="1000-01-01" max="9999-12-31" value={editor.draft.endDate} onChange={e=>update({endDate:e.target.value})}/></label>
    {!editor.draft.allDay&&<><label>시작 시간 KST<input required type="time" value={editor.draft.startTime??''} onChange={e=>update({startTime:e.target.value})}/></label><label>종료 시간 KST<input required type="time" value={editor.draft.endTime??''} onChange={e=>update({endTime:e.target.value})}/></label></>}</div>
    <p>종일 종료 날짜는 포함합니다. 시간 일정은 종료 시각을 포함하지 않습니다. 최대 366일.</p><label>분류<select value={editor.draft.category} onChange={e=>update({category:e.target.value as LocalEventDraft['category']})}>{EVENT_CATEGORIES.map(value=><option key={value}>{value}</option>)}</select></label>
    <label>장소<input maxLength={200} value={editor.draft.location} onChange={e=>update({location:e.target.value})}/></label><label>설명·메모<textarea rows={5} maxLength={4000} value={editor.draft.description} onChange={e=>update({description:e.target.value})}/></label>
    {overlaps.length>0&&<aside role="status">시간이 겹치는 일정 {overlaps.length}개: {overlaps.map(event=>event.title).join(', ')}. 저장 전에 확인하세요.</aside>}
    <div className="lc-actions"><button type="submit" disabled={data.busy||data.recovered||!data.document}>일정 저장</button><button type="button" onClick={discard}>일정 편집 취소</button></div>
   </fieldset></form>:detail?<><h2>{detail.title}</h2><p>{detail.startDate} ~ {detail.endDate} · {eventTimeLabel(detail)}</p><p>{detail.category} · {detail.location||'장소 없음'}</p><pre>{detail.description||'설명 없음'}</pre><p>생성 {detail.createdAt} / 수정 {detail.updatedAt} (UTC)</p><div className="lc-actions"><button disabled={pending||data.busy||data.recovered} onClick={()=>start(detail)}>일정 수정</button><button disabled={pending||data.busy||data.recovered} onClick={()=>void remove()}>일정 삭제</button></div></>:<p>일정을 선택하면 상세 내용을 보고 수정할 수 있습니다.</p>}
  </section></div></>}
 </div></SurfaceDialog>;
}
