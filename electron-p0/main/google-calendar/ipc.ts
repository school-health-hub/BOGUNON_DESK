import { ipcMain } from 'electron';
import { assertSender } from '../policy.js';
import { googleCalendarMethods } from '../../google-calendar-protocol.js';
import type { GoogleCalendarBridge } from '../../google-calendar-protocol.js';

export function registerGoogleCalendarIpc(
  contents: Parameters<typeof assertSender>[1], url: string, service: GoogleCalendarBridge,
  authorize = (event: Parameters<typeof assertSender>[0]) => assertSender(event, contents, url),
) {
  for (const method of googleCalendarMethods) {
    ipcMain.handle('p2:google-calendar:' + method, (event, ...args: unknown[]) => {
      try { authorize(event); }
      catch { throw new Error('허용되지 않은 캘린더 연결 요청입니다.'); }
      if (args.length) throw new Error('잘못된 캘린더 연결 요청입니다.');
      return service[method]();
    });
  }
  return () => {
    for (const method of googleCalendarMethods) ipcMain.removeHandler('p2:google-calendar:' + method);
  };
}
