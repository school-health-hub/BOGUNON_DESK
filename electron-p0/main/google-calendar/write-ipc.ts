import { ipcMain } from 'electron';
import { assertSender } from '../policy.js';
import { CalendarApiError, GoogleCalendarApi } from './calendar-api.js';
import { mutateGoogleEvent } from './mutations.js';
import type { GoogleCalendarService } from './service.js';

export function registerCalendarWrite(contents: Parameters<typeof assertSender>[1], url: string,
  service: GoogleCalendarService, send: typeof fetch,
  authorize = (event: Parameters<typeof assertSender>[0]) => assertSender(event, contents, url)) {
  const channel = 'p2:google-calendar:write';
  ipcMain.handle(channel, async (event, ...args: unknown[]) => {
    authorize(event);
    if (args.length !== 1) return { ok: false, status: 400 };
    try {
      return await service.withCalendarSession(async (accountId, token, signal) => ({
        ok: true,
        data: await mutateGoogleEvent(new GoogleCalendarApi(send, token, accountId, signal), args[0]),
      }));
    } catch (error) {
      return { ok: false, status: error instanceof CalendarApiError ? error.status :
        error instanceof Error && error.name === 'AbortError' ? 409 : 401 };
    }
  });
  return () => ipcMain.removeHandler(channel);
}
