import type {BogunonDisplayEvent} from '../bogunon-calendar/model.js';
import type { LocalEvent } from '../../local-events.js';

type Timing = Readonly<{ allDay: true; start: string; endExclusive: string }> |
  Readonly<{ allDay: false; start: string; endExclusive: string }>;

type OriginalEvent = Readonly<{
  title: string;
  timeZone: string;
  timing: Timing;
  description?: string;
  location?: string;
  color?: string;
}> & (Readonly<{ source: 'DESK_LOCAL'; accountId: null; calendarId: 'desk-local'; eventId: string }> |
  Readonly<{ source: 'GOOGLE_CALENDAR'; accountId: string; calendarId: string; eventId: string;
    etag?: string; recurringEventId?: string; originalStartTime?: string;
    colorId?: string; writeRestricted?: boolean; movable?: boolean }>);

export type UnifiedEvent = OriginalEvent | BogunonDisplayEvent;
export type GoogleEvent = Extract<UnifiedEvent, { source: 'GOOGLE_CALENDAR' }>;
export type GoogleCalendar = Readonly<{ id: string; title: string; timeZone: string;
  color?: string;
  accessRole: 'reader' | 'writer' | 'owner' }>;
export type CalendarRange = Readonly<{ start: string; endExclusive: string }>;
export type GoogleReadSource = Readonly<{
  accountId: string;
  listCalendars(signal: AbortSignal): Promise<readonly GoogleCalendar[]>;
  listEvents(calendarId: string, range: CalendarRange, signal: AbortSignal): Promise<readonly GoogleEvent[]>;
}>;

export const eventKey = (event: UnifiedEvent) =>
  JSON.stringify([event.source, event.accountId, event.calendarId, event.eventId]);

export function shiftDate(date: string, days: number) {
  return new Date(Date.parse(date + 'T00:00:00Z') + days * 86400000).toISOString().slice(0, 10);
}

export function projectDeskEvent(event: LocalEvent): Extract<UnifiedEvent, { source: 'DESK_LOCAL' }> {
  const timing: Timing = event.allDay
    ? { allDay: true, start: event.startDate, endExclusive: shiftDate(event.endDate, 1) }
    : { allDay: false, start: event.startDate + 'T' + event.startTime + ':00+09:00',
      endExclusive: event.endDate + 'T' + event.endTime + ':00+09:00' };
  return { source: 'DESK_LOCAL', accountId: null, calendarId: 'desk-local', eventId: event.id,
    title: event.title, description: event.description, location: event.location, color: event.category,
    timeZone: 'Asia/Seoul', timing };
}

export function displayInterval(event: UnifiedEvent): readonly [number, number] {
  const { timing } = event;
  const instant = (value: string) => Date.parse(timing.allDay ? value + 'T00:00:00+09:00' : value);
  return [instant(timing.start), instant(timing.endExclusive)];
}

export function displayEventOnDate(event: UnifiedEvent, date: string) {
  const [start, end] = displayInterval(event);
  const midnight = Date.parse(date + 'T00:00:00+09:00');
  return start < midnight + 86400000 && end > midnight;
}

export function mergeDisplayEvents(local: readonly LocalEvent[], google: readonly GoogleEvent[], bogunon: readonly BogunonDisplayEvent[] = []) {
  const events = [...local.map(projectDeskEvent), ...google, ...bogunon];
  return [...new Map(events.map(event => [eventKey(event), event])).values()].sort((a, b) =>
    displayInterval(a)[0] - displayInterval(b)[0] || a.title.localeCompare(b.title));
}
