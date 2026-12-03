import type {BogunonDisplayEvent} from '../bogunon-calendar/model';
import { adaptWorkspaceData, formatWorkspaceDate } from '../../../src/workspace-data/workspaceDataAdapter';
import type { WorkspaceDataState } from '../../../src/workspace-data/types';
import { displayEventOnDate, eventKey, mergeDisplayEvents, shiftDate } from './read-model';
import type { GoogleEvent, UnifiedEvent } from './read-model';

function koreanDate(value: string, lastMoment = false) {
  const epoch = Date.parse(value);
  return Number.isFinite(epoch)
    ? new Date(epoch + 9 * 3600000 - (lastMoment ? 1 : 0)).toISOString().slice(0, 10)
    : null;
}

export const googleEventOnDate = displayEventOnDate;

export function googleTimingLabel(event: UnifiedEvent) {
  if (event.timing.allDay) return '종일';
  if(event.source==='BOGUNON'&&event.endUnspecified)return event.row.start_time!.slice(0,5)+' KST · 종료 미지정';
  const time = Date.parse(event.timing.start);
  return Number.isFinite(time) ? new Date(time + 9 * 3600000).toISOString().slice(11, 16) + ' KST' : '';
}

function categoryColor(color?: string) {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return 'blue';
  const r = Number.parseInt(color.slice(1, 3), 16);
  const g = Number.parseInt(color.slice(3, 5), 16);
  const b = Number.parseInt(color.slice(5, 7), 16);
  if (g >= r && g > b) return 'mint';
  if (r >= g && g > b) return 'yellow';
  if (r > g) return 'lavender';
  return 'blue';
}

export function googleDashboardRange(now: Date) {
  const today = formatWorkspaceDate(now);
  const first = today.slice(0, 8) + '01';
  return { start: shiftDate(first, -7), endExclusive: shiftDate(today, 38) };
}

export function withGoogleEvents(state: WorkspaceDataState, events: readonly (GoogleEvent|BogunonDisplayEvent)[], now: Date): WorkspaceDataState {
  if (state.status !== 'ready' || events.length === 0) return state;
  const rows = mergeDisplayEvents([], events.filter((event):event is GoogleEvent=>event.source==='GOOGLE_CALENDAR'),events.filter((event):event is BogunonDisplayEvent=>event.source==='BOGUNON')).flatMap(event => {
    const { timing } = event;
    const start = timing.allDay ? timing.start : koreanDate(timing.start);
    const end = timing.allDay ? shiftDate(timing.endExclusive, -1) : koreanDate(timing.endExclusive, true);
    if (!start || !end || end < start || timing.endExclusive === timing.start) return [];
    return [{ id: eventKey(event), title: (event.source==='BOGUNON'?'BOGUNON · ':'Google · ') + googleTimingLabel(event) + ' · ' + event.title, area: 'healthWork' as const,
      start_date: start, end_date: end, is_all_day: timing.allDay, start_time: null, end_time: null,
      color_key: categoryColor(event.color) }];
  });
  const byId = new Map(events.map(event=>[eventKey(event),event]));
  const projection = adaptWorkspaceData({ tasks: [], events: rows, ddayTasks: [], ddayEvents: [], notificationTasks: [] },
    now, ['healthWork']);
  const base = state.data;
  return { status: 'ready', data: { ...base, calendarEvents: [...base.calendarEvents, ...projection.calendarEvents.map(cell=>{
     const source=byId.get(cell.id.slice(0,-cell.targetDate.length-1));
     return source?{...cell,title:source.title,calendarColor:source.color,timingLabel:googleTimingLabel(source)}:cell;
    })],
    weekSchedule: base.weekSchedule.map(day => ({ ...day,
      items: [...day.items, ...(projection.weekSchedule.find(row => row.date === day.date)?.items ?? [])] })),
    upcomingEvents: [...base.upcomingEvents, ...projection.upcomingEvents]
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate) || a.title.localeCompare(b.title)).slice(0, 5),
    summary: { ...base.summary, todayEventCount: base.summary.todayEventCount + projection.summary.todayEventCount } } };
}
