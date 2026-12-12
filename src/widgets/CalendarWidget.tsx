export const calendarPreviewDensity=(width:number,cellHeight:number)=>width<260||cellHeight<36?0:Math.max(1,Math.min(3,Math.floor((cellHeight-36)/14)));
import { useEffect, useRef, useState } from "react";
import { Check, CalendarRange, ChevronLeft, ChevronRight, Link2, Settings2 } from "lucide-react";
import { scheduleCategories, type ScheduleCategory } from "../types/dashboard";
import { Panel } from "../components/Panel";
import { useDesktopPanels } from "../components/desktop/DesktopPanelContext";
import { isSameLocalDate } from "../dashboard/dateSource";
import { useWidgetSession } from "../dashboard/WidgetSessionContext";
import { useWorkspaceData } from "../workspace-data/WorkspaceDataContext";
import { WorkspaceDataEmpty, WorkspaceDataNotice } from "../workspace-data/WorkspaceDataNotice";
import { formatWorkspaceDate } from "../workspace-data/workspaceDataAdapter";
import type { WorkspaceCalendarEvent } from "../workspace-data/types";

const weekdays = ["일", "월", "화", "수", "목", "금", "토"] as const;
const categoryClass: Record<ScheduleCategory, string> = {
  교육: "education",
  검진: "checkup",
  행사: "event",
  보고: "report",
};

export const getCalendarMonthCells = (year: number, monthIndex: number): readonly (number | null)[] => {
  const leadingDays = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cellCount = Math.ceil((leadingDays + daysInMonth) / 7) * 7;
  return Array.from({ length: cellCount }, (_, index) => {
    const day = index - leadingDays + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });
};

export const getCalendarEventPreview = (
  events: readonly WorkspaceCalendarEvent[],
): { readonly firstEvent: WorkspaceCalendarEvent | null; readonly overflowCount: number } => ({
  firstEvent: events[0] ?? null,
  overflowCount: Math.max(0, events.length - 1),
});

/** Keep two readable task lines within the existing, user-sized date cell. */
export function visibleCalendarRows(events:readonly WorkspaceCalendarEvent[],density:number,space:number,modern:boolean){
 let used=0;const rows:WorkspaceCalendarEvent[]=[];
 for(const event of events){const height=modern&&(event.taskId||event.completionKey)?(space>=24?24:14):14;if(rows.length>=density||used+height>space)break;rows.push(event);used+=height;}
 return rows;
}

export const getCalendarDateKey = (year: number, monthIndex: number, day: number): string => (
  formatWorkspaceDate(new Date(year, monthIndex, day))
);

export const selectCalendarDate = (
  date: string,
  openQuickAddEventForDate: (selectedDate: string) => void,
): void => openQuickAddEventForDate(date);

export function CalendarWidget({modern=false}:{modern?:boolean}={}) {
  const panels = useDesktopPanels();
  const { now } = useWidgetSession();
  const [month, setMonth] = useState<Date>();
  const [selected, setSelected] = useState<string>();
  const [density, setDensity] = useState(1);
  const [eventSpace,setEventSpace]=useState(28);
  const grid = useRef<HTMLDivElement>(null);
  const viewed = month ?? now;
  const { state, calendarStatus, setEventCompleted, setTaskCompleted, pendingTaskId, taskMutationError } = useWorkspaceData(month);
  const [hideCompleted,setHideCompleted]=useState(false);
  const year = viewed.getFullYear();
  const monthIndex = viewed.getMonth();
  const cells = getCalendarMonthCells(year, monthIndex);
  const weekCount = cells.length / 7;
  const events = state.status === "ready" ? state.data.calendarEvents.filter(e=>!hideCompleted||(!e.taskId&&!e.completionKey)||!e.completed) : [];
  useEffect(() => {
    const node = grid.current;
    if (!panels.openCalendarDay || !node || !window.ResizeObserver) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const {width,height} = entry.contentRect;
      const rowHeight = node.querySelector(modern?'.mrc-day':'.calendar-cell')?.getBoundingClientRect().height || (height-(node.firstElementChild?.getBoundingClientRect().height??20))/weekCount;
      const eventRegion=modern?node.querySelector<HTMLElement>('.mrc-events')?.getBoundingClientRect().height:undefined;
      setEventSpace(Math.max(0,Math.floor(eventRegion??rowHeight-(modern?24:36))));
      // Date row (18), gap/padding/border (4), and the +N row (14) remain visible.
      setDensity(calendarPreviewDensity(width,rowHeight-(modern?3:0)));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [panels.openCalendarDay, weekCount,modern]);
  const move = (offset: number) => setMonth(new Date(year,monthIndex+offset,1,12));
  const openDay = (date: string, anchor?: DOMRect) => {
    setSelected(date);
    if (panels.openCalendarDay) panels.openCalendarDay(date,anchor);
    else selectCalendarDate(date,panels.openQuickAddEventForDate);
  };

  const [dropping,setDropping]=useState(false);
  const fileDrag=(event:React.DragEvent)=>Array.from(event.dataTransfer.types).includes('Files');
  const images=async(files:readonly File[])=>{setDropping(false);if(!panels.captureOfficial)return;if(!files.length||files.length>10||files.some(f=>!['image/png','image/jpeg'].includes(f.type)||f.size>10*1024*1024)){panels.notify('PNG/JPEG 공문 이미지만 넣어 주세요. 장당 10MiB, 최대 10장입니다.');return;}await panels.captureOfficial(files);};
  return (
    <Panel
      surfaceProps={{tabIndex:panels.captureOfficial?0:undefined,'aria-label':panels.captureOfficial?'월간 달력 · 공문 이미지 붙여넣기':undefined,
 onPaste:event=>{if(!panels.captureOfficial||event.target instanceof HTMLElement&&event.target.closest('input,textarea,[contenteditable=true]'))return;const files=Array.from(event.clipboardData.items).filter(i=>i.kind==='file'&&['image/png','image/jpeg'].includes(i.type)).map(i=>i.getAsFile()).filter((f):f is File=>f!==null);if(files.length){event.preventDefault();event.stopPropagation();void images(files);}},
 onDragEnter:event=>{if(panels.captureOfficial&&fileDrag(event)){event.preventDefault();event.stopPropagation();setDropping(true);}},
 onDragOver:event=>{if(panels.captureOfficial&&fileDrag(event)){event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect='copy';}},
 onDragLeave:event=>{if(!event.currentTarget.contains(event.relatedTarget as Node))setDropping(false);},
 onDrop:event=>{if(!panels.captureOfficial||!fileDrag(event))return;event.preventDefault();event.stopPropagation();void images(Array.from(event.dataTransfer.files));}
}}
      title={modern?`${monthIndex+1}월 ${year}`:"월간 실무일정"}
      icon={CalendarRange}
      className={(modern?"mrc-widget mrc-calendar":panels.openCalendarDay?"calendar-panel has-day-panel":"calendar-panel")+" calendar-capture-host"}
      action={<div className={modern?"mrc-calendar-controls":"calendar-nav"}>
        {panels.openCalendarDay&&<button type="button" aria-label="이전 달" onClick={()=>move(-1)}><ChevronLeft size={14}/></button>}
        {!modern&&<strong>{year}년 {monthIndex + 1}월</strong>}
        {panels.openCalendarDay&&<>
          <button type="button" aria-label="다음 달" onClick={()=>move(1)}><ChevronRight size={14}/></button>
          <button type="button" onClick={()=>{setMonth(undefined);setSelected(formatWorkspaceDate(now));}}>오늘</button>
          {panels.openCalendarSettings&&<><button type="button" aria-label="Google Calendar 연결 설정" title={calendarStatus?.connected?'Google Calendar 연결됨':'Google Calendar 연결 설정'}
            onClick={e=>panels.openCalendarSettings?.(e.currentTarget.getBoundingClientRect())}>
            <Link2 size={15}/>{calendarStatus?.connected&&<span className={modern?"mrc-connected-dot":"calendar-connected-dot"}/>}
          </button>
          <button type="button" aria-label="캘린더 표시 설정" onClick={e=>panels.openCalendarSettings?.(e.currentTarget.getBoundingClientRect())}><Settings2 size={14}/></button></>}
        </>}
      </div>}
    >
      {state.status !== "ready" ? <WorkspaceDataNotice state={state} /> : (calendarStatus?.pending||calendarStatus?.failed||calendarStatus?.bogunonPending||calendarStatus?.bogunonFailed||events.length===0) && (
        <><WorkspaceDataEmpty>{calendarStatus?.bogunonPending?'BOGUNON 온라인 일정을 불러오는 중입니다.':calendarStatus?.bogunonFailed?'BOGUNON 온라인 일정을 확인할 수 없습니다.':calendarStatus?.pending?'Google 일정을 불러오는 중입니다.':calendarStatus?.failed?'Google 일정을 확인할 수 없습니다.':'이번 달 등록된 일정이 없습니다.'}</WorkspaceDataEmpty>{events.length===0&&<button type="button" className="agenda-event-link" onClick={()=>panels.openQuickAddEventForDate(formatWorkspaceDate(now))}>일정 추가</button>}</>
      )}
      <div className={modern?"mrc-calendar-legend":"calendar-legend"} aria-label="일정 카테고리">
        {scheduleCategories.map((category) => <span key={category}><i className={categoryClass[category]} />{category}</span>)}
        <label className="mrc-calendar-completion-filter"><input type="checkbox" aria-label="달력 완료 업무 숨기기" checked={hideCompleted} onChange={e=>setHideCompleted(e.target.checked)}/>완료 숨김</label>
      </div>

      {taskMutationError&&<p role="status">{taskMutationError}</p>}
      <div ref={grid} className={`${modern?"mrc-calendar-grid":"calendar-grid"} has-${weekCount}-weeks density-${density} ${eventSpace<24?'task-lines-1':'task-lines-2'}`}>
        {weekdays.map((day) => <div className={modern?"mrc-weekday":"calendar-weekday"} key={day}>{day}</div>)}
        {cells.map((day, index) => {
          const date = day === null ? null : new Date(year, monthIndex, day);
          const dateKey = day === null ? null : getCalendarDateKey(year, monthIndex, day);
          const dateEvents = dateKey === null ? [] : events.filter((event) => event.targetDate === dateKey);
          const preview = visibleCalendarRows(dateEvents,density,eventSpace,modern);
          const overflow = dateEvents.length-preview.length;
          const overflowTitle = overflow > 0 ? dateEvents.slice(preview.length).map(event => event.title).join(' · ') : undefined;
          return (
            <div className={`${modern?"mrc-day":"calendar-cell"}${date !== null && isSameLocalDate(now, date) ? " is-today" : ""}${dateKey!==null&&dateKey===selected?" is-selected":""}`} key={`widget-cell-${index}`}>
              {day !== null && <>
                <button
                  type="button"
                  className={modern?"mrc-date":"calendar-date calendar-date-action"}
                  aria-label={`${year}년 ${monthIndex + 1}월 ${day}일 일정 추가`}
                  title={`${monthIndex + 1}월 ${day}일 일정 추가`}
                  onClick={e=>{if(dateKey)openDay(dateKey,e.currentTarget.getBoundingClientRect());}}
                >
                  {day}
                </button>
                <div className={modern?"mrc-events":"calendar-events"}>
                  {preview.map(event=>{
                    const id=event.id.slice(0,-event.targetDate.length-1);
                    const linked=id.startsWith('local-event:')||id.startsWith('["GOOGLE_CALENDAR",')||id.startsWith('["BOGUNON",');
                    const style=event.calendarColor&&/^#[0-9a-f]{6}$/i.test(event.calendarColor)?{borderInlineStartColor:event.calendarColor,color:density===0?event.calendarColor:undefined}:undefined;
                    const className=`${modern?"mrc-event":"calendar-event"} ${categoryClass[event.category]}`;
                    const label=<>{density>=3&&event.timingLabel&&event.timingLabel!=='종일'&&<small>{event.timingLabel.replace(' KST','')} </small>}{event.title}</>;
                    if(event.taskId||event.completionKey&&setEventCompleted)return <span key={event.id} className={`mrc-calendar-task ${categoryClass[event.category]}${event.completed?' is-complete':''}`}>
                      <button type="button" role="checkbox" aria-checked={event.completed===true} aria-label={event.title+(event.completed?' 완료 해제':' 완료 처리')} title={event.completionKey?'이 PC에서 나만 완료 표시합니다. 원본 일정과 학교 전체 상태는 변경하지 않습니다.':undefined} style={event.calendarColor&&!event.completed?{color:event.calendarColor}:undefined} className="mrc-calendar-check" disabled={pendingTaskId!==null} onClick={()=>{if(event.taskId)void setTaskCompleted(event.taskId,!event.completed);else if(event.completionKey)void setEventCompleted?.(event.completionKey,!event.completed);}}>{event.completed&&<Check size={8}/>}</button>
                      <button type="button" className={className} style={style} title={event.title} onClick={e=>{if(event.taskId)void panels.openBogunonTask(event.taskId,dateKey);else if(dateKey)panels.openCalendarEvent?.(dateKey,id,e.currentTarget.getBoundingClientRect());}}>{label}</button>
                    </span>;
                    return panels.openCalendarDay&&panels.openCalendarEvent&&linked&&dateKey
                      ? <button key={event.id} type="button" className={className} title={event.title} style={style}
                          onClick={e=>panels.openCalendarEvent?.(dateKey,id,e.currentTarget.getBoundingClientRect())}>{label}</button>
                      : <span key={event.id} className={className} style={style} title={event.title}>{label}</span>;
                  })}
                  {overflow>0&&(panels.openCalendarDay&&dateKey
                    ? <button type="button" className={modern?"mrc-more":"calendar-event-overflow"} title={overflowTitle} aria-label={`${overflow}개 일정 더 있음`}
                        onClick={event=>openDay(dateKey,event.currentTarget.getBoundingClientRect())}>+{overflow}</button>
                    : <span className={modern?"mrc-more":"calendar-event-overflow"} title={overflowTitle} aria-label={`${overflow}개 일정 더 있음`}>+{overflow}</span>)}
                </div>
              </>}
            </div>
          );
        })}
      </div>
    {dropping&&<div className="calendar-capture-drop" role="status">공문 이미지를 놓으면 업무를 생성할 수 있어요.</div>}
    </Panel>
  );
}
