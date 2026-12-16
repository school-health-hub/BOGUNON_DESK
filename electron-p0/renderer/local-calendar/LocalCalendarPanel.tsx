import {useOptionalLocalWorkspace} from '../local-tasks/LocalWorkspaceProvider';
import {taskDates,taskGroup} from '../local-tasks/selectors';
import {useOptionalDesktopPanels} from '../../../src/components/desktop/DesktopPanelContext';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {useNativeWorkspaceClose} from '../../../src/components/workspace/NativeWorkspaceContext';
import {WorkItemsPanel} from '../bogunon-calendar/WorkItemsPanel';
import {GOOGLE_CALENDAR_ENABLED} from '../../calendar-release';
import {useBogunonCalendar,submitBogunonWrite} from '../bogunon-calendar/BogunonCalendarRuntime';
import {BogunonEventEditor} from '../bogunon-calendar/BogunonEventEditor';
import {projectBogunon} from '../bogunon-calendar/model';
import {bogunonRestricted,type BogunonRow,type BogunonArea} from '../../bogunon-calendar-protocol';
import {useWorkConfirmation} from '../WorkConfirmation';
import {useEffect,useMemo,useRef,useState,type RefObject} from 'react';
import {CalendarDays,ChevronLeft,ChevronRight,Plus,RefreshCw,Settings2} from 'lucide-react';
import {getCalendarMonthCells} from '../../../src/widgets/CalendarWidget';
import {useWidgetSession} from '../../../src/dashboard/WidgetSessionContext';
import {validTaskDate} from '../../local-tasks';
import {EVENT_CATEGORIES,conflictingEvents,eventTimeLabel,kstDate,validateEventDraft,type LocalEvent,type LocalEventDraft} from '../../local-events';
import {SurfaceDialog} from '../SurfaceDialog';
import {useLocalCalendar} from './LocalCalendarProvider';
import {useGoogleCalendarRead} from '../google-calendar/GoogleCalendarReadProvider';
import {googleTimingLabel} from '../google-calendar/dashboard-projection';
import {useGoogleCalendarRuntime} from '../google-calendar/GoogleCalendarRuntime';
import {GoogleCalendarSettings} from '../google-calendar/GoogleCalendarSettings';
import {GoogleEventEditor} from '../google-calendar/GoogleEventEditor';
import type {GoogleEvent,UnifiedEvent} from '../google-calendar/read-model';
import {displayEventOnDate,displayInterval,eventKey,mergeDisplayEvents,shiftDate} from '../google-calendar/read-model';
import {submitGoogleWrite} from '../google-calendar/write-model';
import type {CalendarPrefill} from './calendarPrefill';
import './calendar.css';
import {formatCalendarTimestamp} from './calendarPresentation';
const dayKey=(year:number,month:number,day:number)=>`${String(year).padStart(4,'0')}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
const blank=(date:string):LocalEventDraft=>({id:crypto.randomUUID(),title:'',startDate:date,endDate:date,startTime:null,endTime:null,allDay:true,description:'',location:'',category:'행사'});
type Editor={draft:LocalEventDraft;original:string;expected:string|null};
const draftOf=({createdAt:_created,updatedAt:_updated,...draft}:LocalEvent)=>draft;
export function LocalCalendarPanel({date,initialEventKey,onClose,palette=false,compact=false,initialSettings=false,anchor,navigationGuard,initialDraft,onSaved,startNew=false}:{initialDraft?:CalendarPrefill;startNew?:boolean;onSaved?:()=>void;date?:string;initialEventKey?:string;onClose:()=>void;palette?:boolean;compact?:boolean;initialSettings?:boolean;anchor?:DOMRect;navigationGuard?:RefObject<(()=>Promise<boolean>)|null>}){
 const confirmWork=useWorkConfirmation();
 const local=useOptionalLocalWorkspace(),panels=useOptionalDesktopPanels();
 const tasks=local?.document?.tasks??[];
 const data=useLocalCalendar(),{now}=useWidgetSession(),today=kstDate(now),initial=date&&validTaskDate(date)?date:today;
 const [calendarSettings,setCalendarSettings]=useState(GOOGLE_CALENDAR_ENABLED&&initialSettings);
 const [calendarView,setCalendarView]=useState<'month'|'week'>('month');
 const [destination,setDestination]=useState('');
 const [creationTarget,setCreationTarget]=useState<'local'|'google'|'bogunon'>('local');
 const [bogunonSelected,setBogunonSelected]=useState<{row:BogunonRow;epoch:number}|null>(null);
 const [bogunonArea,setBogunonArea]=useState<BogunonArea>('healthWork');
 const [bogunonChoice,setBogunonChoice]=useState('');
 const [destinationAccount,setDestinationAccount]=useState<string>();
 const [selectedDate,setSelectedDate]=useState(initial),[month,setMonth]=useState(initial.slice(0,7)),[selected,setSelected]=useState<string|null>(null),[editor,setEditor]=useState<Editor|null>(()=>{if(!initialDraft)return startNew?{draft:blank(initial),original:'',expected:null}:null;const draft={...blank(initialDraft.date??initial),id:initialDraft.id,title:initialDraft.title,startDate:initialDraft.date??'',endDate:initialDraft.date??'',description:initialDraft.description};return {draft,original:'',expected:null};}),[pending,setPending]=useState(false),[notice,setNotice]=useState('');const locked=useRef(false),live=useRef(true);
 const titleInput=useRef<HTMLInputElement>(null);
 useEffect(()=>{
  if(!startNew)return;
  const frame=requestAnimationFrame(()=>titleInput.current?.focus());
  return()=>cancelAnimationFrame(frame);
 },[startNew]);
 const monthStart=month+'-01';
 const monthEnd=shiftDate(monthStart,palette?38:32);
 const runtime=useGoogleCalendarRuntime();
 const google=useGoogleCalendarRead({start:palette&&month!=='1000-01'?shiftDate(monthStart,-6):monthStart,endExclusive:monthEnd});
 const upcomingEnd=shiftDate(today,38);
 const todayRead=useGoogleCalendarRead({start:today,endExclusive:upcomingEnd});
 const bogunon=useBogunonCalendar({start:palette&&month!=='1000-01'?shiftDate(monthStart,-6):monthStart,endExclusive:monthEnd});
 const bogunonToday=useBogunonCalendar({start:today,endExclusive:upcomingEnd});
 const bogunonKey=bogunon.identity?bogunon.identity.accountId+':'+bogunon.identity.epoch:'';
 const bogunonIdentity=useRef(bogunon.identity);bogunonIdentity.current=bogunon.identity;
 const bogunonDetail=bogunonSelected&&bogunonSelected.row.user_id===bogunon.identity?.accountId&&bogunonSelected.epoch===bogunon.identity.epoch?bogunonSelected.row:null;
 const bogunonCurrent=bogunonDetail?bogunon.rows.find(row=>row.id===bogunonDetail.id):undefined;
 const bogunonCanCreate=bogunon.available&&!bogunon.pending&&!bogunon.failed&&!bogunon.stale&&navigator.onLine;

 const [googleSelected,setGoogleSelected]=useState<GoogleEvent|null>(null);
 const pendingEvent=useRef(initialEventKey);
 useEffect(()=>{
  const key=pendingEvent.current;
  if(!key)return;
  if(key.startsWith('local-event:')&&data.document){
   pendingEvent.current=undefined;
   const event=data.document.events.find(item=>'local-event:'+item.id===key);
   if(event)setSelected(event.id);
  }else if(key.startsWith('["BOGUNON",')&&bogunon.available&&!bogunon.pending){
   pendingEvent.current=undefined;const row=bogunon.rows.find(item=>eventKey(projectBogunon(item))===key);
   if(row&&bogunon.identity)setBogunonSelected({row,epoch:bogunon.identity.epoch});
  }else if(!key.startsWith('["BOGUNON",')&&google.available&&!google.pending){
   pendingEvent.current=undefined;
   const event=google.events.find(item=>eventKey(item)===key);
   if(event)setGoogleSelected(event);
  }
 },[data.document,google.available,google.pending,google.events,bogunon.available,bogunon.pending,bogunon.rows]);
 const googleDetail=googleSelected?.accountId===google.accountId &&
  !google.hidden.includes(googleSelected?.calendarId ?? '')?googleSelected:null;
 const googleConnected=GOOGLE_CALENDAR_ENABLED&&(runtime?runtime.status?.phase==='connected':google.available);
 const writable=google.stale?[]:google.calendars.filter(calendar=>calendar.accessRole==='owner'||calendar.accessRole==='writer');
 const googleCanCreate=googleConnected&&google.available&&!google.stale&&!google.pending&&!google.failed&&!!google.accountId;
 const localCanCreate=!!data.document&&!data.busy&&!data.recovered;
 const currentGoogleAccount=useRef(google.accountId);currentGoogleAccount.current=google.accountId;
 useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
 // The provider rejects stale writes even if a refresh occurs while this form is open.
 const events=data.document?.events??[],[year,monthNumber]=month.split('-').map(Number),cells=useMemo(()=>getCalendarMonthCells(year!,monthNumber!-1),[month]);
 const monthEvents=mergeDisplayEvents(events,google.events,bogunon.rows.map(projectBogunon));
 const todayEvents=mergeDisplayEvents(events,[...google.events,...todayRead.events],[...bogunon.rows,...bogunonToday.rows].map(projectBogunon));
 const dayEvents=monthEvents.filter(event=>displayEventOnDate(event,selectedDate));
 const weekOffset=new Date(selectedDate+'T00:00:00Z').getUTCDay();
 const displayDates=palette&&calendarView==='week'
  ? Array.from({length:7},(_,index)=>shiftDate(selectedDate,index-weekOffset))
  : cells.map(day=>day===null?null:dayKey(year!,monthNumber!,day));
 const detail=events.find(event=>event.id===selected);
 const [googleEditing,setGoogleEditing]=useState({dirty:false,busy:false});
 const dirty=(!!editor&&JSON.stringify(editor.draft)!==editor.original)||googleEditing.dirty;
 useUpdateWorkGuard('일정 편집',dirty||pending||googleEditing.busy);
 const confirmDiscard=()=>confirmWork({title:'일정 관리',message:'저장하지 않은 일정 입력을 닫을까요? 기존 저장 일정과 업무는 유지됩니다.',action:'편집 닫기',danger:true});
 useEffect(()=>{
  if(!navigationGuard)return;
  navigationGuard.current=async()=>!locked.current&&!googleEditing.busy&&(!dirty||await confirmDiscard());
  return()=>{navigationGuard.current=null;};
 });
 const discard=()=>{if(locked.current||googleEditing.busy)return false;pendingEvent.current=undefined;setEditor(null);setGoogleSelected(null);setBogunonSelected(null);setBogunonChoice('');setCreationTarget('local');setDestination('');setDestinationAccount(undefined);return true;};
 const close=async ()=>{if(((!dirty||await confirmDiscard())&&discard())){live.current=false;onClose();}};
 useNativeWorkspaceClose(()=>{void close();});
 const selectDate=async (value:string)=>{if(!((!dirty||await confirmDiscard())&&discard()))return false;setSelectedDate(value);setSelected(null);return true;};
 const move=async (delta:number)=>{if(!((!dirty||await confirmDiscard())&&discard()))return;const next=new Date(Date.UTC(year!,monthNumber!-1+delta,1));const key=dayKey(next.getUTCFullYear(),next.getUTCMonth()+1,1);if(!validTaskDate(key))return;setMonth(key.slice(0,7));setSelectedDate(key);setSelected(null);};
 const start=async (event?:LocalEvent)=>{if(!((!dirty||await confirmDiscard())&&discard()))return;const draft=event?draftOf(event):blank(selectedDate);setDestination('');setDestinationAccount(undefined);setCreationTarget('local');setSelected(event?.id??null);setEditor({draft,original:JSON.stringify(draft),expected:event?.updatedAt??null});setNotice('');};
 const update=(patch:Partial<LocalEventDraft>)=>setEditor(current=>current?{...current,draft:{...current.draft,...patch}}:null);
 let overlaps:readonly LocalEvent[]=[];if(editor){try{overlaps=conflictingEvents(validateEventDraft({...editor.draft,title:editor.draft.title.trim(),location:editor.draft.location.trim()}),events);}catch{/* Validation is reported on submit; no guessed times. */}}
 const save=async()=>{
  if(!editor||locked.current)return;
  if(creationTarget==='local'&&!localCanCreate)return;
  let draft;try{draft=validateEventDraft({...editor.draft,title:editor.draft.title.trim(),location:editor.draft.location.trim()});}catch(e){setNotice(e instanceof Error?e.message:'일정 입력을 확인해 주세요.');return;}
  if(creationTarget==='bogunon'){
   const identity=bogunon.identity;
   if(editor.expected||!identity||!bogunonCanCreate||bogunonChoice!==bogunonKey){setNotice('BOGUNON 연결 상태가 변경됐습니다. 현재 계정을 확인하고 저장 대상을 다시 선택해 주세요.');return;}
   locked.current=true;setPending(true);
   try{
    const saved=await submitBogunonWrite({...identity,action:'insert',requestId:draft.id,draft:{title:draft.title,area:bogunonArea,startDate:draft.startDate,endDate:draft.endDate,allDay:draft.allDay,startTime:draft.startTime,endTime:draft.endTime,location:draft.location,description:draft.description}});
    if(!saved)throw Error('BOGUNON 저장 결과를 확인하지 못했습니다.');
    if(live.current&&(bogunonIdentity.current?.accountId!==identity.accountId||bogunonIdentity.current?.epoch!==identity.epoch)){setNotice('계정이 바뀌어 이전 계정의 저장 결과를 표시하지 않습니다.');return;}
    if(live.current){setEditor(null);setSelected(null);setSelectedDate(draft.startDate);setMonth(draft.startDate.slice(0,7));setBogunonSelected(null);setCreationTarget('local');setNotice('온라인 BOGUNON에 저장했습니다. 서버 결과를 다시 조회합니다.');if(!initialDraft||draft.id===initialDraft.id)onSaved?.();}
   }catch(error){if(live.current)setNotice(error instanceof Error?error.message:'BOGUNON 저장에 실패했습니다.');}
   finally{locked.current=false;if(live.current)setPending(false);}
   return;
  }
  if(creationTarget==='google'){
   const calendar=writable.find(item=>item.id===destination);
   if(editor.expected||!googleCanCreate||!destination||!google.accountId||google.accountId!==destinationAccount||!calendar){setNotice('Google 연결과 캘린더 권한을 확인해 주세요.');return;}
   locked.current=true;setPending(true);
   try {
    const created=await submitGoogleWrite({action:'insert',accountId:google.accountId,calendarId:calendar.id,
     requestId:draft.id.replaceAll('-',''),draft:{title:draft.title,description:draft.description,
      location:draft.location,allDay:draft.allDay,
      start:draft.allDay?draft.startDate:`${draft.startDate}T${draft.startTime}:00+09:00`,
      endExclusive:draft.allDay?shiftDate(draft.endDate,1):`${draft.endDate}T${draft.endTime}:00+09:00`}});
    if(!created||created.source!=='GOOGLE_CALENDAR'||created.accountId!==google.accountId||created.calendarId!==calendar.id||!created.eventId)throw new Error('Google 저장 결과를 확인하지 못했습니다. 같은 요청으로 다시 확인해 주세요.');
    if(live.current&&currentGoogleAccount.current!==created.accountId){setNotice('Google 계정이 변경되었습니다. 현재 계정에서 저장 결과를 표시하지 않습니다.');return;}
    if(live.current){setEditor(null);setSelected(null);setSelectedDate(draft.startDate);setMonth(draft.startDate.slice(0,7));setGoogleSelected(created);setCreationTarget('local');setNotice('Google 일정에 저장했습니다.');if(!initialDraft||draft.id===initialDraft.id)onSaved?.();}
   } catch(error){if(live.current)setNotice(error instanceof Error?error.message:'Google 일정 저장 실패');}
   finally{locked.current=false;if(live.current)setPending(false);}
   return;
  }
  if(overlaps.length&&!(await confirmWork({title:"일정 관리",message:`시간이 겹치는 일정 ${overlaps.length}개가 있습니다. 검토한 일정을 저장할까요?`,action:"저장"})))return;
  locked.current=true;setPending(true);
  try{if(await data.save(draft,editor.expected)){if(live.current){setSelected(null);setSelectedDate(draft.startDate);setMonth(draft.startDate.slice(0,7));setEditor(null);setNotice('일정을 저장했습니다. 이 PC의 일정과 위젯에 반영됩니다.');if(!initialDraft||draft.id===initialDraft.id)onSaved?.();}}else if(live.current)setNotice('저장하지 못했습니다. 기존 자료와 입력을 유지합니다.');}
  finally{locked.current=false;if(live.current)setPending(false);}
 };
 const remove=async()=>{
  if(!detail||locked.current||data.busy||data.recovered||!(await confirmWork({title:"일정 관리",message:`'${detail.title}' 일정을 삭제할까요? 기존 업무는 삭제하지 않습니다.`,action:"일정 삭제",danger:true})))return;
  locked.current=true;setPending(true);try{if(await data.remove(detail.id,detail.updatedAt)&&live.current){setSelected(null);setEditor(null);setNotice('일정을 삭제했습니다. 기존 업무는 유지됩니다.');}}finally{locked.current=false;if(live.current)setPending(false);}
 };
 const upcoming=todayEvents.filter(event=>displayInterval(event)[1]>now.getTime() &&
  (!palette||!displayEventOnDate(event,selectedDate))).slice(0,5);
 const selectEvent=async (event:UnifiedEvent, jump=false)=>{
  if(!((!dirty||await confirmDiscard())&&discard()))return;
  if(jump){
   const date=kstDate(new Date(Math.max(displayInterval(event)[0],Date.parse(today+'T00:00:00+09:00'))));
   setMonth(date.slice(0,7));setSelectedDate(date);
  }
  if(event.source==='GOOGLE_CALENDAR'){setSelected(null);setGoogleSelected(event);}
  else if(event.source==='BOGUNON'&&bogunon.identity){setSelected(null);setBogunonSelected({row:event.row,epoch:bogunon.identity.epoch});}
  else setSelected(event.eventId);
 };
 const label=(event:UnifiedEvent)=>{
  if(event.source==='BOGUNON')return <>BOGUNON · {googleTimingLabel(event)} · {event.title}</>;
  if(event.source==='GOOGLE_CALENDAR')return <>Google · {event.color&&/^#[0-9a-f]{6}$/i.test(event.color)&&
    <span aria-hidden="true" style={{color:event.color}}>● </span>}{googleTimingLabel(event)} · {event.title}</>;
  const local=events.find(item=>item.id===event.eventId);
  return <>{local?eventTimeLabel(local):googleTimingLabel(event)} · {event.title}</>;
 };
 const stale=google.stale||todayRead.stale;
 const panelLeft=anchor&&anchor.right+398>window.innerWidth&&anchor.left>=398?anchor.left-398:(anchor?.right??0)+8;
 const bridge=GOOGLE_CALENDAR_ENABLED&&palette?window.electronGoogleCalendar:undefined;
 const hasDetail=!!(detail||editor||googleDetail||bogunonDetail);
 const inspector=useRef<HTMLElement>(null);
 useEffect(()=>{
  if(palette&&hasDetail)inspector.current?.focus({preventScroll:true});
 },[palette,hasDetail]);
 const back=async()=>{if((!dirty||await confirmDiscard())&&discard()){if(initialDraft){live.current=false;onClose();}else setSelected(null);}};
 const openCalendarSettings=async()=>{
  if(!GOOGLE_CALENDAR_ENABLED)return;
  if((!dirty||await confirmDiscard())&&discard()){setSelected(null);setCalendarSettings(value=>!value);}
 };
 const refresh=()=>{bogunon.refresh();void data.refresh();if(runtime?.phase==='failed')runtime.refresh();else google.refresh?.();};
 const goToday=async()=>{
  if((!dirty||await confirmDiscard())&&discard()){
   setMonth(today.slice(0,7));setSelectedDate(today);setSelected(null);
  }
 };
 const time=google.loadedAt??todayRead.loadedAt;
 const loading=google.pending||runtime?.phase==='loading';
 const failed=google.failed||runtime?.phase==='failed';
 const todayLoading=todayRead.pending||runtime?.phase==='loading'||bogunonToday.pending;
 const todayFailed=todayRead.failed||runtime?.phase==='failed'||bogunonToday.failed;
 const connected=runtime?.status?.phase==='connected'||google.available;
 const reauth=runtime?.status?.phase==='reauth-required';
 const monthUnknown=(loading||failed)&&!google.loadedAt||bogunon.pending||bogunon.failed||!data.document;
 const todayUnknown=todayLoading||todayFailed||!data.document;
 const visibleCalendars=google.calendars.filter(calendar=>!google.hidden.includes(calendar.id)).length;
 const dateLabel=(date:string)=>new Intl.DateTimeFormat('ko-KR',{
  month:'long',day:'numeric',weekday:'long',timeZone:'UTC',
 }).format(new Date(date+'T00:00:00Z'));
 const renderEntry=(event:UnifiedEvent,jump=false)=>{
  if(!palette)return <button type="button" disabled={pending} onClick={()=>void selectEvent(event,jump)}>
    {jump&&kstDate(new Date(displayInterval(event)[0]))+' · '}{label(event)}
  </button>;
  const tint=event.color&&/^#[0-9a-f]{6}$/i.test(event.color)?event.color:undefined;
  const restricted=event.source==='BOGUNON'?(bogunon.stale||bogunon.failed||bogunon.pending||bogunonRestricted(event.row)):event.source==='GOOGLE_CALENDAR'&&(stale||event.writeRestricted||
   google.calendars.find(item=>item.id===event.calendarId)?.accessRole==='reader');
  return <button type="button" className="lc-entry" disabled={pending} onClick={()=>void selectEvent(event,jump)}>
   <i className={event.source!=='DESK_LOCAL'?'lc-dot lc-google':'lc-dot'} style={{backgroundColor:tint}}/>
   <span><strong>{event.title}</strong><small>{jump&&kstDate(new Date(displayInterval(event)[0]))+' · '}
    {googleTimingLabel(event)} · {event.source==='GOOGLE_CALENDAR'?'Google':event.source==='BOGUNON'?'BOGUNON 온라인':'DESK 로컬'}{restricted?' · 읽기 전용':''}</small></span>
   <ChevronRight size={16} aria-hidden="true"/>
  </button>;
 };
 return <SurfaceDialog title={compact?(calendarSettings?'캘린더 연결':dateLabel(selectedDate)):palette?'일정 관리':google.available||bogunon.available?'일정':'독립 로컬 일정'} modal={!compact} overlayClassName={palette?(compact?'palette-calendar-overlay palette-day-overlay':'palette-calendar-overlay'):''}
  overlayStyle={compact&&anchor?{justifyItems:'start',alignItems:'start',paddingLeft:`clamp(12px, ${panelLeft}px, max(12px, calc(100vw - 402px)))`,paddingTop:`clamp(12px, ${anchor.top}px, max(12px, calc(100vh - min(490px, 75vh) - 12px)))`}:undefined} headerAction={compact&&!calendarSettings?<button type="button" className="lc-header-add"
    aria-label="일정 추가" title="일정 추가" disabled={pending||(!localCanCreate&&!googleCanCreate&&!bogunonCanCreate)}
    onClick={()=>void start()}><Plus size={18}/></button>:undefined} closeDisabled={pending} onClose={close}>
 <div className={`local-calendar${palette?' lc-palette lc-bento':''}${compact?' lc-day-panel':''}`}>
  {!palette&&<p>{google.available||bogunon.available?(GOOGLE_CALENDAR_ENABLED?'BOGUNON 온라인 · Google Calendar · DESK 로컬 일정':'BOGUNON 온라인 · DESK 로컬 일정'):'DESK 로컬 일정'} · 한국 표준시(KST). 학생 이름·질병·상담·투약 기록은 입력하지 마세요.</p>}
  {!palette&&Intl.DateTimeFormat().resolvedOptions().timeZone!=='Asia/Seoul'&&<p>이 일정창의 오늘과 시간은 KST입니다. Dashboard 날짜 위젯은 PC 날짜 기준을 유지합니다.</p>}
  {!data.available&&<p role="alert">이 실행본에는 일정 저장 연결이 없습니다.</p>}{data.error&&<p role="alert">{data.error}</p>}{data.recovered&&<p role="alert">백업을 읽기 전용으로 표시합니다. 원본을 덮어쓰지 않습니다.</p>}
  {!palette&&<button type="button" aria-label="일정 새로고침" disabled={pending} onClick={refresh}>새로고침</button>}
  {notice&&<p role="status">{notice}</p>}
  <details className="lc-account-details" aria-label="BOGUNON 온라인 연결 상태">
   <summary>BOGUNON 온라인 · {bogunon.available?'연결됨':'연결 안 됨'}</summary>
   <div><p>{bogunon.available?(bogunon.pending?'온라인 일정을 확인하는 중입니다.':bogunon.failed||bogunon.stale?'온라인 조회에 실패했습니다. 지난 일정은 읽기 전용입니다.':'온라인 일정 '+bogunon.rows.length+'개'):'DESK 로컬 일정은 연결 없이 사용할 수 있습니다. 온라인 일정은 앱 연결 설정에서 BOGUNON 계정을 연결해 주세요.'}</p><WorkItemsPanel queueOnly/>
   <button type="button" aria-label="BOGUNON 온라인 새로고침" disabled={pending||bogunon.pending} onClick={bogunon.refresh}>새로고침</button></div>
  </details>
  {calendarSettings&&bridge?<section className="lc-card lc-settings">
   <button type="button" onClick={()=>void openCalendarSettings()}>일정 목록으로</button>
   <GoogleCalendarSettings bridge={bridge}/>
  </section>:<div className={`lc-columns${hasDetail?' lc-has-detail':''}`}>
   <section className="lc-browser lc-card" hidden={compact}>
    <nav className="lc-toolbar" aria-label="일정 월 이동">
     <div className="lc-controls">
      <button disabled={pending||month==='1000-01'} aria-label="이전 달" onClick={()=>move(-1)}><ChevronLeft size={18}/></button>
      <h2>{year}년 {monthNumber}월</h2>
      <button disabled={pending||month==='9999-12'} aria-label="다음 달" onClick={()=>move(1)}><ChevronRight size={18}/></button>
     </div>
     <div className="lc-controls">
      <button disabled={pending} onClick={()=>void goToday()}>오늘로 이동</button>
      <button className="lc-primary" disabled={pending||(!localCanCreate&&!googleCanCreate&&!bogunonCanCreate)} onClick={()=>start()}><CalendarDays size={17}/>일정 추가</button>
     </div>
    </nav>
    {palette&&<div className="lc-view" aria-label="달력 보기">
     <button type="button" aria-pressed={calendarView==='month'} onClick={()=>setCalendarView('month')}>월간</button>
     <button type="button" aria-pressed={calendarView==='week'} onClick={()=>setCalendarView('week')}>주간</button>
     {calendarView==='week'&&[-7,7].map(offset=><button type="button" key={offset} disabled={pending} onClick={async()=>{
       const date=shiftDate(selectedDate,offset);
       if(validTaskDate(date)&&await selectDate(date))setMonth(date.slice(0,7));
     }}>{offset<0?'이전 주':'다음 주'}</button>)}
    </div>}
    <div className="lc-grid" aria-label={`${month} 달력`}>
     {['일','월','화','수','목','금','토'].map(value=><span className="lc-weekday" key={value}>{value}</span>)}
     {displayDates.map((date,index)=>{
      if(!date)return <span className="lc-spacer" key={`empty-${index}`}/>;
      const entries=monthEvents.filter(event=>displayEventOnDate(event,date));
      return <button className="lc-day" disabled={pending} key={date} aria-label={`${date} 일정 ${palette&&monthUnknown?(loading?'조회 중':'확인 불가'):`${entries.length}개`}`}
       aria-pressed={selectedDate===date} aria-current={date===today?'date':undefined} onClick={()=>{
        if(date.slice(0,7)!==month){void selectDate(date).then(accepted=>{if(accepted)setMonth(date.slice(0,7));});}
        else void selectDate(date);
       }}>
       <strong>{Number(date.slice(-2))}</strong>
       {tasks.some(t=>!t.completed&&t.dueDate===date)&&<span className="lc-chip">업무 마감</span>}
       {palette?entries.slice(0,2).map(event=><span className={`lc-chip${event.source==='GOOGLE_CALENDAR'?' lc-google':''}`} key={eventKey(event)}>
        <i className="lc-dot" style={{backgroundColor:event.color&&/^#[0-9a-f]{6}$/i.test(event.color)?event.color:undefined}}/>{event.title}
       </span>):<small>{entries.length||''}</small>}
       {palette&&entries.length>2&&<small className="lc-more">+{entries.length-2}개</small>}
      </button>;
     })}
    </div>
    {palette&&<footer className="lc-footer">
     <span><i className="lc-dot"/> DESK 로컬</span>{GOOGLE_CALENDAR_ENABLED&&<span><i className="lc-dot lc-google"/> Google 일정</span>}<span><i className="lc-dot" style={{backgroundColor:'#9c7891'}}/> BOGUNON 온라인</span>
     <span className="lc-sync" role="status">{loading?'동기화 중…':failed?'동기화 실패':time?<>마지막 동기화 <time dateTime={time}>{new Date(time).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'})}</time></>:'동기화 기록 없음'}</span>
     <button type="button" disabled={pending||loading} aria-label="일정 다시 불러오기" onClick={refresh}><RefreshCw size={15}/></button>
    </footer>}
   </section>
   <div className="lc-agenda">
    {GOOGLE_CALENDAR_ENABLED&&palette&&bridge&&!compact&&<section className="lc-card lc-connection">
     <div><strong>Google Calendar {connected?'연결됨':''}</strong>
      {runtime?.status?.email&&<small>{runtime.status.email}</small>}
      <small>{loading?'캘린더 조회 중…':failed?'캘린더 조회 실패':google.available?`표시 중인 캘린더 ${visibleCalendars}개`:reauth?'다시 연결해야 함':'연결된 계정 없음'}</small></div>
     <button type="button" disabled={pending} onClick={()=>void openCalendarSettings()}><Settings2 size={15}/>캘린더 연결</button>
    </section>}
    {stale?<p role="status">Google 일정은 마지막 동기화 기준이며 읽기 전용입니다.</p>
     :compact&&google.retained&&<p role="status">{google.failed?'지난 조회 결과 · 새로고침 실패':'지난 조회 결과 · 새로고침 중'}</p>}
    <section className="lc-card lc-agenda-card">
     <div className="lc-card-header"><h2>{compact?(selectedDate===today?'오늘 일정':'선택한 날 일정'):palette?dateLabel(selectedDate):`${selectedDate} 일정`}</h2>{palette&&<small>{monthUnknown?(loading?'조회 중':'확인 불가'):`${dayEvents.length}건`}</small>}</div>
     {local&&(local.error||local.recovered||!local.document)&&<p role="status">업무 조회 상태를 확인하세요.</p>}
     {tasks.filter(t=>taskDates(t).includes(selectedDate)).map(t=>
      <button key={'local:'+t.id} disabled={!panels||pending||!!editor} onClick={()=>void panels?.openBogunonTask(t.id,selectedDate)}>
       {t.completed?'완료':t.dueDate===selectedDate?'마감':'수행'} · {t.title}
      </button>)}
     {dayEvents.length?<ul>{dayEvents.map(event=><li key={eventKey(event)}>{!palette&&event.source==='DESK_LOCAL'&&<small>DESK 로컬</small>}{renderEntry(event)}</li>)}</ul>
      :loading?<p role="status">일정을 불러오는 중입니다.</p>
      :failed?<p role="alert">Google 일정을 불러오지 못했습니다.</p>
      :!data.document?<p>DESK 일정을 확인할 수 없습니다.</p>
      :<p>선택한 날짜에 일정이 없습니다. 업무 마감과 별도로 일정을 추가하세요.</p>}

    </section>
    <section className="lc-card lc-agenda-card" hidden={compact}><div className="lc-card-header"><h3>다가오는 일정</h3></div>
     {tasks.filter(t=>taskGroup(t,today)==='upcoming').map(t=>
      <button key={'up:'+t.id} disabled={!panels||pending||!!editor} onClick={()=>void panels?.openBogunonTask(t.id,t.dueDate)}>{t.dueDate} 마감 · {t.title}</button>)}
     {upcoming.length?<ul>{upcoming.map(event=><li key={eventKey(event)}>{!palette&&event.source==='DESK_LOCAL'&&<small>DESK 로컬</small>}{renderEntry(event,true)}</li>)}</ul>
      :<p>{todayLoading?'다가오는 일정을 불러오는 중입니다.':todayFailed?'다가오는 온라인 일정을 불러오지 못했습니다.':'다가오는 일정이 없습니다.'}</p>}
    </section>
    <h3 className="lc-today" hidden={compact}>오늘 일정 · {today} KST</h3><p hidden={compact}>{todayUnknown?(todayLoading?'조회 중':'확인 불가'):`${todayEvents.filter(event=>displayEventOnDate(event,today)).length}개`}</p>
   </div>
   <section className="lc-inspector lc-card" aria-label="일정 상세 편집" ref={inspector} tabIndex={palette?-1:undefined}>
   {palette&&hasDetail&&<button type="button" className="lc-back" disabled={pending} onClick={()=>void back()}>일정 목록으로</button>}
   {bogunonDetail&&<BogunonEventEditor key={bogunonKey+':'+bogunonDetail.id} row={bogunonDetail} identity={bogunon.identity} readOnly={bogunon.pending||bogunon.failed||bogunon.stale||!bogunonCurrent||bogunonCurrent.updated_at!==bogunonDetail.updated_at||bogunonCurrent.sync_version!==bogunonDetail.sync_version}
    onDraftState={setGoogleEditing} onChange={()=>{setGoogleEditing({dirty:false,busy:false});setBogunonSelected(null);setNotice('BOGUNON 온라인 일정 변경을 확인했습니다.');}}/>}
   {googleDetail&&<GoogleEventEditor key={JSON.stringify([googleDetail.calendarId,googleDetail.eventId])}
    onDraftState={setGoogleEditing} event={googleDetail} calendars={google.calendars} readOnly={stale||google.pending||google.failed||todayRead.pending}
    onChange={()=>{setGoogleEditing({dirty:false,busy:false});setGoogleSelected(null);setNotice('Google 일정 변경이 완료되었습니다.');}}/>}
   {initialDraft&&editor&&<aside role="note" className="lc-card"><strong>공문 분석 결과에서 가져온 일정 초안</strong><p>{initialDraft.review}</p><p>분석된 기한: {initialDraft.date??'확인 필요 · 날짜 자동 지정 없음'}</p></aside>}
   {editor?<form onSubmit={e=>{e.preventDefault();void save();}}><fieldset disabled={pending}><legend>{editor.expected?'일정 수정':creationTarget==='google'?'새 Google 일정':creationTarget==='bogunon'?'새 BOGUNON 온라인 일정':'새 일정'}</legend>
    {!editor.expected&&<>
     <div className="lc-destinations" role="group" aria-label="일정 저장 위치 선택">
      <button type="button" aria-pressed={creationTarget==='local'} disabled={!localCanCreate} onClick={()=>{setCreationTarget('local');setDestination('');setDestinationAccount(undefined);setNotice('');}}>DESK 로컬 일정</button>
      <button type="button" aria-pressed={creationTarget==='bogunon'} disabled={!bogunon.available} onClick={()=>{setCreationTarget('bogunon');setBogunonChoice(bogunonKey);setNotice('');}}>BOGUNON 온라인 일정</button>
      {GOOGLE_CALENDAR_ENABLED&&<button type="button" aria-pressed={creationTarget==='google'} disabled={!googleConnected} onClick={()=>{setCreationTarget('google');setDestination('');setDestinationAccount(google.accountId);setNotice('');}}>Google Calendar 일정</button>}
     </div>
     {creationTarget==='bogunon'&&<>
      <p role="status">현재 연결된 BOGUNON 계정의 온라인 일정에만 저장합니다. DESK 로컬과 별도이며 실패 시 대체 저장하지 않습니다.</p>
      {bogunonChoice!==bogunonKey&&<p role="alert">계정이 변경됐습니다. 저장 대상을 다시 선택하세요.</p>}
      <label>BOGUNON 일정 영역<select value={bogunonArea} onChange={e=>setBogunonArea(e.target.value as BogunonArea)}>
       <option value="healthWork">보건 업무</option><option value="schoolSchedule">학교 일정</option><option value="personal">개인</option>
      </select></label><small>반복·프로젝트·실무·운동·대회 연결 일정은 기존 BOGUNON 앱에서 관리하세요.</small>
     </>}
     {GOOGLE_CALENDAR_ENABLED&&!googleConnected&&<p role="status">Google 일정을 저장하려면 캘린더 연결에서 Google 계정을 연결해 주세요.</p>}
     {GOOGLE_CALENDAR_ENABLED&&creationTarget==='google'&&<>
      <label>Google 저장 캘린더<select value={destination} disabled={!googleCanCreate} onChange={e=>{setDestination(e.target.value);setDestinationAccount(google.accountId);setNotice('');}}>
       <option value="">저장할 Google 캘린더를 선택하세요</option>{writable.map(calendar=><option key={calendar.id} value={calendar.id}>{calendar.title}</option>)}
      </select></label>
      <p role="status">{!googleConnected?'Google 연결이 해제되었습니다. 연결을 확인해 주세요.':google.pending?'저장 가능한 캘린더를 불러오는 중입니다.':google.failed||google.stale?'최신 Google 연결과 캘린더 권한을 다시 확인해 주세요.':writable.length===0?'쓰기 권한이 있는 Google 캘린더가 없습니다.':'선택한 Google 캘린더에만 저장합니다. 실패 시 로컬 일정으로 저장하지 않습니다.'}</p>
     </>}
    </>}
    <label>일정 제목<input ref={titleInput} required maxLength={120} value={editor.draft.title} onChange={e=>update({title:e.target.value})}/></label>
    <label className="lc-check"><input type="checkbox" checked={editor.draft.allDay} onChange={e=>update({allDay:e.target.checked,startTime:e.target.checked?null:'09:00',endTime:e.target.checked?null:'10:00'})}/>종일 일정</label>
    <div className="lc-fields"><label>시작 날짜<input required type="date" min="1000-01-01" max="9999-12-31" value={editor.draft.startDate} onChange={e=>update({startDate:e.target.value})}/></label><label>종료 날짜<input required type="date" min="1000-01-01" max="9999-12-31" value={editor.draft.endDate} onChange={e=>update({endDate:e.target.value})}/></label>
    {!editor.draft.allDay&&<><label>시작 시간 KST<input required type="time" value={editor.draft.startTime??''} onChange={e=>update({startTime:e.target.value})}/></label><label>종료 시간 KST<input required type="time" value={editor.draft.endTime??''} onChange={e=>update({endTime:e.target.value})}/></label></>}</div>
    <p>종일 종료 날짜는 포함합니다. 시간 일정은 종료 시각을 포함하지 않습니다. 최대 366일.</p><label>분류<select value={editor.draft.category} onChange={e=>update({category:e.target.value as LocalEventDraft['category']})}>{EVENT_CATEGORIES.map(value=><option key={value}>{value}</option>)}</select></label>
    <label>장소<input maxLength={200} value={editor.draft.location} onChange={e=>update({location:e.target.value})}/></label><label>설명·메모<textarea rows={5} maxLength={4000} value={editor.draft.description} onChange={e=>update({description:e.target.value})}/></label>
    {creationTarget==='local'&&overlaps.length>0&&<aside role="status">시간이 겹치는 일정 {overlaps.length}개: {overlaps.map(event=>event.title).join(', ')}. 저장 전에 확인하세요.</aside>}
    <div className="lc-actions"><button type="submit" disabled={creationTarget==='google'?(!googleCanCreate||!destination||destinationAccount!==google.accountId):creationTarget==='bogunon'?(!bogunonCanCreate||bogunonChoice!==bogunonKey):!localCanCreate}>{creationTarget==='google'?'Google 일정 생성':creationTarget==='bogunon'?'BOGUNON 일정 생성':'일정 저장'}</button><button type="button" onClick={()=>{if(discard()&&initialDraft){live.current=false;onClose();}}}>일정 편집 취소</button></div>
   </fieldset></form>:detail?<><h2>{detail.title}</h2><p>{detail.startDate} ~ {detail.endDate} · {eventTimeLabel(detail)}</p><p>{detail.category} · {detail.location||'장소 없음'}</p><pre>{detail.description||'설명 없음'}</pre><p className="lc-audit">생성 <time dateTime={detail.createdAt}>{formatCalendarTimestamp(detail.createdAt)}</time> · 수정 <time dateTime={detail.updatedAt}>{formatCalendarTimestamp(detail.updatedAt)}</time></p><div className="lc-actions"><button disabled={pending||data.busy||data.recovered} onClick={()=>start(detail)}>일정 수정</button><button disabled={pending||data.busy||data.recovered} onClick={()=>void remove()}>일정 삭제</button></div></>:<p>일정을 선택하면 상세 내용을 보고 수정할 수 있습니다.</p>}
  </section></div>}
  {palette&&<p className="lc-privacy">학생 이름·질병·상담·투약 기록 등 민감한 개인정보를 입력하지 마세요.</p>}
 </div></SurfaceDialog>;
}
