import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { GoogleCalendarReadProvider } from './GoogleCalendarReadProvider';
import type { CalendarRange, GoogleCalendar, GoogleEvent, GoogleReadSource } from './read-model';
import { readMetadata } from './read-requests';

type Reply<T> = Readonly<{ accountId: string; data: T; stale?: boolean; loadedAt?: string }>;
type CalendarReadBridge = Readonly<{
  calendars(): Promise<Reply<readonly GoogleCalendar[]>>;
  events(id: string, range: CalendarRange): Promise<Reply<readonly GoogleEvent[]>>;
  event(id: string, eventId: string): Promise<Reply<GoogleEvent | null>>;
}>;
declare global {
  interface Window { readonly electronGoogleCalendarRead?: CalendarReadBridge }
}

export function GoogleCalendarRuntime({ children }: Readonly<{ children: ReactNode }>) {
  const [source, setSource] = useState<GoogleReadSource | null>(null);
  useEffect(() => {
    let closed = false;
    let revision = 0;
    const authentication = window.electronGoogleCalendar;
    const read = window.electronGoogleCalendarRead;
    if (!authentication || !read) return;
    async function update() {
      if (!authentication || !read) return;
      const ticket = ++revision;
      try {
        const status = await authentication.status();
        if (status.phase !== 'connected' && !(status.phase === 'reauth-required' && status.reason === 'expired')) {
          if (!closed && ticket === revision) setSource(null);
          return;
        }
        const initial = await read.calendars();
        if (closed || ticket !== revision) return;
        const checked = <T extends object,>(reply: Reply<T>, signal: AbortSignal) => {
          signal.throwIfAborted();
          if (reply.accountId !== initial.accountId) throw new Error('Google 계정이 변경되었습니다.');
          if (reply.loadedAt) readMetadata.set(reply.data, { loadedAt: reply.loadedAt, stale: reply.stale === true });
          return reply.data;
        };
        setSource(previous => previous?.accountId === initial.accountId ? previous : {
          accountId: initial.accountId,
          listCalendars: signal => read.calendars().then(reply => checked(reply, signal)),
          listEvents: (id, range, signal) => read.events(id, range).then(reply => checked(reply, signal)),
        });
      } catch { if (!closed && ticket === revision) setSource(null); }
    }
    const changed = () => { setSource(null); void update(); };
    void update();
    window.addEventListener('google-calendar-session-change', changed);
    return () => { closed = true; window.removeEventListener('google-calendar-session-change', changed); };
  }, []);
  return <GoogleCalendarReadProvider source={source}>{children}</GoogleCalendarReadProvider>;
}
