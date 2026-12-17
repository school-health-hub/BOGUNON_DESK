import { ipcMain } from 'electron';
import { assertSender } from '../policy.js';
import { CalendarApiError, GoogleCalendarApi, parseRange, segment } from './calendar-api.js';
import type { GoogleCalendarService } from './service.js';
import type { GoogleCalendarCache } from './calendar-cache.js';

export function registerCalendarRead(contents: Parameters<typeof assertSender>[1], url: string,
  service: GoogleCalendarService, send: typeof fetch, cache?: GoogleCalendarCache,
  authorize = (event: Parameters<typeof assertSender>[0]) => assertSender(event, contents, url)) {
  const handlers = {
    calendars: (api: GoogleCalendarApi, args: unknown[]) => {
      if (args.length) throw new CalendarApiError(400);
      return api.calendars();
    },
    events: async (api: GoogleCalendarApi, args: unknown[]) => {
      const [calendarId, input, masterId] = args;
      if ((args.length !== 2 && args.length !== 3) || typeof calendarId !== 'string' ||
          (args.length === 3 && typeof masterId !== 'string')) throw new CalendarApiError(400);
      segment(calendarId);
      if (typeof masterId === 'string') segment(masterId);
      const range = parseRange(input);
      const calendar = (await api.calendars()).find(row => row.id === calendarId);
      if (!calendar) throw new CalendarApiError(403);
      return api.events(calendar, range, typeof masterId === 'string' ? masterId : undefined);
    },
    event: async (api: GoogleCalendarApi, args: unknown[]) => {
      const [calendarId, eventId] = args;
      if (args.length !== 2 || typeof calendarId !== 'string' || typeof eventId !== 'string') throw new CalendarApiError(400);
      segment(calendarId);
      segment(eventId);
      const calendar = (await api.calendars()).find(row => row.id === calendarId);
      if (!calendar) throw new CalendarApiError(403);
      return api.event(calendar, await api.get(calendarId, eventId));
    },
  };
  for (const [method, handle] of Object.entries(handlers)) {
    ipcMain.handle('p2:google-calendar-read:' + method, async (event, ...args: unknown[]) => {
      authorize(event);
      const key = method === 'calendars' && !args.length ? 'calendars' :
        method === 'events' && args.length === 2 && typeof args[0] === 'string'
          ? JSON.stringify([segment(args[0]), parseRange(args[1])]) : undefined;
      let attemptedAccount: string | undefined;
      const read = () => service.withCalendarSession(async (accountId, token, signal) => {
        if (attemptedAccount !== undefined && attemptedAccount !== accountId) throw new CalendarApiError(409);
        attemptedAccount = accountId;
        const data = await handle(new GoogleCalendarApi(send, token, accountId, signal), args);
        const loadedAt = new Date().toISOString();
        if (key && Array.isArray(data)) await cache?.write(accountId, { key, data, loadedAt }, signal)
          .catch(() => undefined);
        return { accountId, data, loadedAt, stale: false };
      });
      try { return await read(); }
      catch (error) {
        if (key && cache && (error instanceof CalendarApiError
          ? error.status === 0 || error.status === 429 || error.status >= 500
          : error instanceof Error && error.message === 'Google Calendar authentication required')) {
          return service.withCalendarCache(async (accountId, signal) => {
            if (attemptedAccount && accountId !== attemptedAccount) throw new CalendarApiError(409);
            const entry = await cache.read(accountId, key, signal);
            if (!entry) throw error;
            return { accountId, data: entry.data, loadedAt: entry.loadedAt, stale: true };
          });
        }
        if (!(error instanceof CalendarApiError) || error.status !== 401 || !attemptedAccount ||
            !await service.refreshCalendarAuthorization(attemptedAccount)) throw error;
        authorize(event);
        return read();
      }
    });
  }
  return () => {
    for (const method of Object.keys(handlers)) ipcMain.removeHandler('p2:google-calendar-read:' + method);
  };
}
