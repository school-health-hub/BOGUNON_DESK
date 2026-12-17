import { Sparkles } from "lucide-react";
import { useWorkspaceData } from "../workspace-data/WorkspaceDataContext";
import { WorkspaceDataNotice } from "../workspace-data/WorkspaceDataNotice";
import { formatDday } from "../dashboard/dateSource";
import { useWidgetSession } from "../dashboard/WidgetSessionContext";
import { useOptionalDesktopPanels } from "../components/desktop/DesktopPanelContext";
import { formatWorkspaceDate } from "../workspace-data/workspaceDataAdapter";

export function TodaySummaryWidget({showProgress=false,modern=false}:{showProgress?:boolean;modern?:boolean}={}) {
  const { now } = useWidgetSession();
  const { state } = useWorkspaceData();
  const panels = useOptionalDesktopPanels();
  const openEvent = panels?.openCalendarEvent;
  const date = formatWorkspaceDate(now);
  const today = state.status === "ready" && openEvent ? state.data.calendarEvents.filter(event =>
    event.targetDate === date && (event.id.startsWith('local-event:') || event.id.startsWith('["GOOGLE_CALENDAR",'))) : [];
  const summary = state.status === "ready" ? state.data.summary : null;
  const completedCount=state.status==='ready'?state.data.todayTasks.filter(task=>task.completed).length:0;
  const progress=summary?.todayTaskCount?Math.round(completedCount/summary.todayTaskCount*100):0;
  const nearestDday = state.status === "ready" ? state.data.ddayItems[0] : undefined;
  if(modern)return <section className="mrc-widget mrc-summary" aria-labelledby="widget-today-summary-title"><header className="mrc-heading"><h1 id="widget-today-summary-title"><Sparkles size={15} aria-hidden="true"/>오늘의 보건실</h1><span>{new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',weekday:'long'}).format(now)}</span></header>
    <div className="mrc-summary-metrics"><button type="button" className="mrc-metric mrc-today" aria-label="오늘 일정 목록" disabled={!panels?.openCalendarDay} onClick={e=>panels?.openCalendarDay?.(date,e.currentTarget.getBoundingClientRect())}><strong data-summary-events>{summary?.todayEventCount??'—'}</strong><span>오늘 일정</span></button><div className="mrc-metric"><strong data-summary-remaining>{summary?.incompleteTaskCount??'—'}</strong><span>남은 업무</span></div></div>
    <div className="mrc-dday" title={nearestDday?.title}><span>가까운 D-Day</span><strong>{nearestDday?formatDday(nearestDday.targetDate,now):'—'}</strong><span className="mrc-dday-title">{nearestDday?.title??(summary?'등록된 마감 없음':'')}</span></div>
    {showProgress&&summary&&<p className="mrc-summary-progress">업무 달성률 {progress}%</p>}{state.status!=='ready'&&<WorkspaceDataNotice state={state}/>}</section>;
  return (
    <section className="summary-card widget-surface" aria-labelledby="widget-today-summary-title">
      <div className="summary-card__heading">
        <Sparkles size={15} />
        <h1 id="widget-today-summary-title">오늘의 보건실</h1>
      </div>
      {panels?.openCalendarDay && <button type="button" className="agenda-event-link" onClick={e=>panels.openCalendarDay?.(date,e.currentTarget.getBoundingClientRect())}>오늘 일정 목록</button>}
      {!panels?.openCalendarDay && openEvent && today.length > 0 && <details className="summary-calendar-links">
        <summary>오늘 일정 보기</summary>
        {today.map(event => <button type="button" className="agenda-event-link" key={event.id}
          onClick={() => openEvent(date, event.id.slice(0, -date.length - 1))}>{event.title}</button>)}
      </details>}
      <div className="summary-stats">
        <div className="summary-stats__today">
          <span>오늘</span>
          <strong>{summary?.todayEventCount ?? "—"} 일정 · {summary?.todayTaskCount ?? "—"} 업무</strong>
        </div>
        <div><span>남은 업무</span><strong className="summary-stats__urgent">{summary?.incompleteTaskCount ?? "—"}</strong></div>
        {showProgress&&<div><span>업무 달성률</span><strong>{summary?progress+"%":"—"}</strong></div>}
        <div className="summary-stats__dday"><span>가까운 D-Day</span><strong>{nearestDday === undefined ? "—" : `${formatDday(nearestDday.targetDate, now)} · ${nearestDday.title}`}</strong></div>
      </div>
      {state.status !== "ready" && <WorkspaceDataNotice state={state} />}
    </section>
  );
}
