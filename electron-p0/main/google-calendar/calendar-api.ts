import type { CalendarRange, GoogleCalendar, GoogleEvent } from '../../renderer/google-calendar/read-model.js';
import { setTimeout as delay } from 'node:timers/promises';

export class CalendarApiError extends Error {
  constructor(readonly status: number, readonly reason: 'quota' | 'permission' | null = null) {
    super('Google Calendar request failed (' + status + (reason ? ', ' + reason : '') + ')');
  }
}

export const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new CalendarApiError(502);
  return Object.fromEntries(Object.entries(value));
};
export const field = (value: unknown) => typeof value === 'string' ? value : undefined;
export function segment(value: string) {
  if (!value || value.length > 1024 || value === '.' || value === '..' || /[\x00-\x20/\\]/.test(value)) {
    throw new CalendarApiError(400);
  }
  return encodeURIComponent(value);
}

export function parseRange(value: unknown): CalendarRange {
  const { start, endExclusive } = record(value);
  const day = (input: unknown): input is string => {
    if (typeof input !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input)) return false;
    const parsed = Date.parse(input);
    return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === input;
  };
  if (!day(start) || !day(endExclusive) || endExclusive <= start ||
      Date.parse(endExclusive) - Date.parse(start) > 93 * 86400000) throw new CalendarApiError(400);
  return { start, endExclusive };
}

export class GoogleCalendarApi {
  constructor(private readonly send: typeof fetch, private readonly token: string,
    readonly accountId: string, private readonly sessionSignal: AbortSignal) {}

  async request(path: string, query = new URLSearchParams(), init: RequestInit = {}) {
    const url = new URL('https://www.googleapis.com/calendar/v3/' + path);
    url.search = query.toString();
    const headers = new Headers(init.headers);
    headers.set('Authorization', 'Bearer ' + this.token);
    let response: Response;
    try {
      response = await this.send(url, { ...init, headers, redirect: 'error',
        signal: AbortSignal.any([this.sessionSignal, AbortSignal.timeout(15000)]) });
    } catch { throw new CalendarApiError(0); }
    if (!response.ok && response.status !== 403) {
      await response.body?.cancel().catch(() => undefined);
      throw new CalendarApiError(response.status);
    }
    const reader = response.body?.getReader();
    if (!reader) {
      if (response.status === 403) throw new CalendarApiError(403, 'permission');
      return {};
    }
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    try {
      for (;;) {
        const part = await reader.read();
        if (part.done) break;
        bytes += part.value.length;
        if (bytes > 4 * 1024 * 1024) {
          void reader.cancel().catch(() => undefined);
          throw new CalendarApiError(502);
        }
        chunks.push(part.value);
      }
      const parsed = bytes ? record(JSON.parse(Buffer.concat(chunks).toString('utf8'))) : {};
      if (response.status === 403) {
        const error = parsed.error ? record(parsed.error) : {};
        const reasons = Array.isArray(error.errors) ? error.errors.map(item => record(item).reason) : [];
        throw new CalendarApiError(403, reasons.some(reason => typeof reason === 'string' &&
          ['rateLimitExceeded', 'userRateLimitExceeded', 'quotaExceeded', 'dailyLimitExceeded'].includes(reason))
          ? 'quota' : 'permission');
      }
      return parsed;
    } catch (error) {
      if (error instanceof CalendarApiError) throw error;
      throw response.status === 403 ? new CalendarApiError(403, 'permission') : new CalendarApiError(502);
    }
    finally { reader.releaseLock(); }
  }

  async pages(path: string, query: URLSearchParams) {
    const result: unknown[] = [];
    const seen = new Set<string>();
    for (let page = 0; page < 50; page++) {
      this.sessionSignal.throwIfAborted();
      const value = await this.read(path, query);
      if (value.items !== undefined && !Array.isArray(value.items)) throw new CalendarApiError(502);
      if (Array.isArray(value.items)) result.push(...value.items);
      const next = field(value.nextPageToken);
      if (!next) return result;
      if (seen.has(next)) break;
      seen.add(next);
      query.set('pageToken', next);
    }
    throw new CalendarApiError(502);
  }

  async calendars(): Promise<readonly GoogleCalendar[]> {
    return (await this.pages('users/me/calendarList', new URLSearchParams({ minAccessRole: 'reader' })))
      .flatMap(item => {
        const row = record(item);
        const id = field(row.id);
        const accessRole = row.accessRole;
        if (!id || row.deleted === true || (accessRole !== 'reader' && accessRole !== 'writer' && accessRole !== 'owner')) return [];
        return [{ id, accessRole, title: field(row.summaryOverride) ?? field(row.summary) ?? id,
          timeZone: field(row.timeZone) ?? 'Asia/Seoul', color: field(row.backgroundColor) }];
      });
  }

  async events(calendar: GoogleCalendar, range: CalendarRange, masterId?: string) {
    const path = 'calendars/' + segment(calendar.id) + '/events' +
      (masterId ? '/' + segment(masterId) + '/instances' : '');
    const timeZone = '+09:00';
    const query = new URLSearchParams({ timeMin: range.start + 'T00:00:00' + timeZone,
      timeMax: range.endExclusive + 'T00:00:00' + timeZone, showDeleted: 'false',
      ...(masterId ? {} : { singleEvents: 'true' }) });
    return (await this.pages(path, query)).flatMap(item => {
      const event = this.event(calendar, record(item));
      return event ? [event] : [];
    });
  }

  get(calendarId: string, eventId: string) {
    return this.read('calendars/' + segment(calendarId) + '/events/' + segment(eventId));
  }

  private async read(path: string, query?: URLSearchParams) {
    for (let attempt = 0; ; attempt++) {
      this.sessionSignal.throwIfAborted();
      try { return await this.request(path, query); }
      catch (error) {
        if (!(error instanceof CalendarApiError) || attempt >= 1 ||
            (error.status !== 429 && (error.status < 500 || error.status > 599))) throw error;
        await delay(500 + Math.floor(Math.random() * 250), undefined, { signal: this.sessionSignal });
      }
    }
  }

  event(calendar: GoogleCalendar, row: Record<string, unknown>): GoogleEvent | null {
    const eventId = field(row.id);
    if (!eventId || row.status === 'cancelled' || !row.start || !row.end) return null;
    const start = record(row.start);
    const end = record(row.end);
    const allDay = typeof start.date === 'string';
    const from = field(allDay ? start.date : start.dateTime);
    const to = field(allDay ? end.date : end.dateTime);
    if (!from || !to || !Number.isFinite(Date.parse(from)) || !(Date.parse(to) > Date.parse(from))) return null;
    const original = row.originalStartTime ? record(row.originalStartTime) : {};
    return { source: 'GOOGLE_CALENDAR', accountId: this.accountId, calendarId: calendar.id, eventId,
      title: field(row.summary) ?? '(제목 없음)', timeZone: field(start.timeZone) ?? calendar.timeZone,
      timing: allDay ? { allDay: true, start: from, endExclusive: to } : { allDay: false, start: from, endExclusive: to },
      description: field(row.description), location: field(row.location), color: calendar.color,
      etag: field(row.etag), recurringEventId: field(row.recurringEventId),
      originalStartTime: field(original.date) ?? field(original.dateTime), colorId: field(row.colorId),
      writeRestricted: row.locked === true || row.attendeesOmitted === true ||
        (Array.isArray(row.attendees) && row.attendees.length > 0) ||
        (row.eventType !== undefined && row.eventType !== 'default') ||
        (!!row.organizer && record(row.organizer).self !== true),
      movable: !row.recurringEventId && !Array.isArray(row.recurrence) &&
        (row.eventType === undefined || row.eventType === 'default') };
  }
}
