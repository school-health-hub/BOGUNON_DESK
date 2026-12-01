import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { CalendarRange, GoogleCalendar, GoogleEvent, GoogleReadSource } from './read-model';
import { acquireCalendarRead, previousCalendarRead } from './read-requests';

const SourceContext = createContext<GoogleReadSource | null>(null);
const VisibilityContext = createContext<Readonly<{
  hidden: readonly string[];
  toggle(calendarId: string): void;
  revision: number;
  refresh(): void;
}> | null>(null);
export const useGoogleCalendarSourceAvailable = () => useContext(SourceContext) !== null;

export function GoogleCalendarReadProvider({ source, children }: Readonly<{
  source: GoogleReadSource | null; children: ReactNode;
}>) {
  const [hiddenKeys, setHiddenKeys] = useState<readonly string[]>([]);
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(value => value + 1);
  useEffect(() => {
    let lastFocus = 0;
    const focus = () => {
      if (Date.now() - lastFocus < 60_000) return;
      lastFocus = Date.now();
      refresh();
    };
    window.addEventListener('focus', focus);
    window.addEventListener('online', focus);
    window.addEventListener('google-calendar-data-change', refresh);
    return () => {
      window.removeEventListener('focus', focus);
      window.removeEventListener('online', focus);
      window.removeEventListener('google-calendar-data-change', refresh);
    };
  }, []);
  const hiddenPrefix = JSON.stringify(source?.accountId ?? null) + ':';
  const visibility = {
    revision, refresh,
    hidden: hiddenKeys.filter(key => key.startsWith(hiddenPrefix)).map(key => key.slice(hiddenPrefix.length)),
    toggle: (id: string) => {
      const key = hiddenPrefix + id;
      setHiddenKeys(previous => previous.includes(key) ? previous.filter(item => item !== key) : [...previous, key]);
    },
  };
  return <SourceContext.Provider value={source}>
    <VisibilityContext.Provider value={visibility}>{children}</VisibilityContext.Provider>
  </SourceContext.Provider>;
}

export function useGoogleCalendarRead(range: CalendarRange, revision = 0) {
  const source = useContext(SourceContext);
  const visibility = useContext(VisibilityContext);
  const [result, setResult] = useState<Readonly<{
    source: GoogleReadSource; key: string; calendars: readonly GoogleCalendar[];
    events: readonly GoogleEvent[]; failed: boolean; loadedAt?: string; stale?: boolean;
  }> | null>(null);
  const { start, endExclusive } = range;
  const key = JSON.stringify([start, endExclusive, revision, visibility?.revision]);
  useEffect(() => {
    if (!source) return;
    let active = true;
    const pending = acquireCalendarRead(source, key, { start, endExclusive });
    void pending.result.then(snapshot => {
      if (active) setResult({ source, key, ...snapshot, failed: false });
    }, () => {
      if (active) setResult(previous => previous?.source === source && previous.loadedAt &&
        previous.key.startsWith(JSON.stringify([start, endExclusive]).slice(0, -1) + ',')
        ? { ...previous, key, failed: true } : { source, key, calendars: [], events: [], failed: true });
    });
    return () => { active = false; pending.release(); };
  }, [source, start, endExclusive, key]);
  const current = source && result?.source === source && result.key === key ? result : null;
  const previous = source && (!current || (current.failed && !current.loadedAt))
    ? previousCalendarRead(source, { start, endExclusive }) : undefined;
  const displayed = current?.loadedAt ? current : previous;
  return { retained: !!previous, available: source !== null, pending: source !== null && current === null,
    accountId: source?.accountId,
    refresh: visibility?.refresh,
    stale: displayed?.stale === true || (current?.failed === true && !!current.loadedAt),
    failed: current?.failed ?? false, calendars: displayed?.calendars ?? [],
    loadedAt: displayed?.loadedAt,
    toggle: visibility?.toggle,
    hidden: visibility?.hidden ?? [],
    events: displayed?.events.filter(event => !visibility?.hidden.includes(event.calendarId)) ?? [] };
}
