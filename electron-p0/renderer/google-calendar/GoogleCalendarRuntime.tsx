import {GOOGLE_CALENDAR_ENABLED} from '../../calendar-release';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { GoogleCalendarStatus } from '../../google-calendar-protocol';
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

type RuntimeState = Readonly<{
  status?: GoogleCalendarStatus;
  phase: 'loading' | 'inactive' | 'ready' | 'failed';
  refresh(): void;
}>;
const RuntimeContext = createContext<RuntimeState | null>(null);
export const useGoogleCalendarRuntime = () => useContext(RuntimeContext);

export function GoogleCalendarRuntime({ children }: Readonly<{ children: ReactNode }>) {
  const [source, setSource] = useState<GoogleReadSource | null>(null);
  const [status, setStatus] = useState<GoogleCalendarStatus>();
  const [phase, setPhase] = useState<RuntimeState['phase']>(GOOGLE_CALENDAR_ENABLED?'loading':'inactive');
  const retry = useRef<() => void>(() => undefined);
  useEffect(() => {
    if(!GOOGLE_CALENDAR_ENABLED)return;
    let closed = false;
    let revision = 0;
    let poll: ReturnType<typeof setTimeout> | undefined;
    const authentication = window.electronGoogleCalendar;
    const read = window.electronGoogleCalendarRead;
    if (!authentication || !read) { setPhase('inactive'); return; }
    async function update() {
      if (!authentication || !read) return;
      clearTimeout(poll);
      const ticket = ++revision;
      const current = () => !closed && ticket === revision;
      setPhase('loading');
      try {
        const next = await authentication.refreshStatus();
        if (!current()) return;
        setStatus(next);
        if (next.phase !== 'connected' && !(next.phase === 'reauth-required' && next.reason === 'expired')) {
          setSource(null);
          setPhase('inactive');
          if (next.phase === 'connecting') poll = setTimeout(() => { void update(); }, 1000);
          return;
        }
        const initial = await read.calendars();
        if (!current()) return;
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
        setPhase('ready');
      } catch {
        if (current()) { setSource(null); setPhase('failed'); }
      }
    }
    const changed = () => { setSource(null); setStatus(undefined); void update(); };
    const online = () => { void update(); };
    retry.current = online;
    void update();
    window.addEventListener('google-calendar-session-change', changed);
    window.addEventListener('online', online);
    window.addEventListener('focus', online);
    return () => {
      closed = true;
      clearTimeout(poll);
      retry.current = () => undefined;
      window.removeEventListener('google-calendar-session-change', changed);
      window.removeEventListener('online', online);
      window.removeEventListener('focus', online);
    };
  }, []);
  return <RuntimeContext.Provider value={{status,phase,refresh:()=>retry.current()}}>
    <GoogleCalendarReadProvider source={source}>{children}</GoogleCalendarReadProvider>
  </RuntimeContext.Provider>;
}
