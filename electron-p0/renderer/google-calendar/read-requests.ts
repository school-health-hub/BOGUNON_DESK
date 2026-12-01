import type { CalendarRange, GoogleCalendar, GoogleEvent, GoogleReadSource } from './read-model';

type Snapshot = Readonly<{ calendars: readonly GoogleCalendar[]; events: readonly GoogleEvent[]; loadedAt: string; stale: boolean }>;
export const readMetadata = new WeakMap<object, Readonly<{ loadedAt: string; stale: boolean }>>();
type Pending = { readonly abort: AbortController; readonly result: Promise<Snapshot>; consumers: number };
const snapshots = new WeakMap<GoogleReadSource, Map<string, {range: CalendarRange; snapshot: Snapshot}>>();
export function previousCalendarRead(source: GoogleReadSource, range: CalendarRange) {
  const entries = snapshots.get(source);
  if (!entries) return undefined;
  const exact = entries.get(JSON.stringify(range));
  if (exact) return exact.snapshot;
  return [...entries.values()].reverse().find(entry =>
    entry.range.start <= range.start && entry.range.endExclusive >= range.endExclusive)?.snapshot;
}
const requests = new WeakMap<GoogleReadSource, Map<string, Pending>>();

export function acquireCalendarRead(source: GoogleReadSource, key: string, range: CalendarRange) {
  let queries = requests.get(source);
  if (!queries) { queries = new Map(); requests.set(source, queries); }
  const pendingQueries = queries;
  let entry = queries.get(key);
  if (!entry) {
    const abort = new AbortController();
    const { signal } = abort;
    const result = (async () => {
      const calendars = await source.listCalendars(signal);
      const cached = [readMetadata.get(calendars)].filter(item => item?.stale);
      signal.throwIfAborted();
      const events: GoogleEvent[] = [];
      for (const calendar of calendars) {
        signal.throwIfAborted();
        const rows = await source.listEvents(calendar.id, range, signal);
        const metadata = readMetadata.get(rows);
        if (metadata?.stale) cached.push(metadata);
        events.push(...rows.filter(event => event.accountId === source.accountId && event.calendarId === calendar.id));
      }
      signal.throwIfAborted();
      const snapshot = { calendars, events, stale: cached.length > 0,
        loadedAt: cached.flatMap(item => item ? [item.loadedAt] : []).sort()[0] ?? new Date().toISOString() };
      const history = snapshots.get(source) ?? new Map();
      const rangeKey = JSON.stringify(range);
      history.delete(rangeKey);
      history.set(rangeKey, { range, snapshot });
      if (history.size > 8) {
        const oldest = history.keys().next().value;
        if (oldest) history.delete(oldest);
      }
      snapshots.set(source, history);
      return snapshot;
    })();
    entry = { abort, result, consumers: 0 };
    const created = entry;
    const clear = () => { if (pendingQueries.get(key) === created) pendingQueries.delete(key); };
    void result.then(clear, clear);
    queries.set(key, entry);
  }
  const request = entry;
  request.consumers++;
  let released = false;
  return { result: request.result, release() {
    if (released) return;
    released = true;
    if (--request.consumers !== 0) return;
    if (pendingQueries.get(key) === request) pendingQueries.delete(key);
    request.abort.abort();
  } };
}
