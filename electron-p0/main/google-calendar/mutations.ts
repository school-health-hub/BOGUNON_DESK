import { CalendarApiError, GoogleCalendarApi, field, parseRange, record, segment } from './calendar-api.js';

type WritableFields = Readonly<{
  summary: string; description: string; location: string;
  start: Readonly<{ date: string } | { dateTime: string }>;
  end: Readonly<{ date: string } | { dateTime: string }>;
  colorId?: string;
}>;

function draft(input: unknown): WritableFields {
  const row = record(input);
  const summary = field(row.title)?.trim();
  const start = field(row.start);
  const endExclusive = field(row.endExclusive);
  const description = field(row.description) ?? '';
  const location = field(row.location) ?? '';
  const colorId = field(row.colorId);
  if (!summary || summary.length > 1024 || !start || !endExclusive ||
      description.length > 16000 || location.length > 1024 ||
      (colorId && !/^(?:[1-9]|10|11)$/.test(colorId))) throw new CalendarApiError(400);
  const common = { summary, description, location, ...(colorId ? { colorId } : {}) };
  if (row.allDay === true) {
    parseRange({ start, endExclusive });
    return { ...common, start: { date: start }, end: { date: endExclusive } };
  }
  const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/;
  if (row.allDay !== false || !timestamp.test(start) || !timestamp.test(endExclusive) ||
      !(Date.parse(endExclusive) > Date.parse(start))) throw new CalendarApiError(400);
  return { ...common, start: { dateTime: start }, end: { dateTime: endExclusive } };
}

async function writable(api: GoogleCalendarApi, calendarId: string) {
  segment(calendarId);
  const calendar = (await api.calendars()).find(item => item.id === calendarId);
  if (!calendar || calendar.accessRole === 'reader') throw new CalendarApiError(403);
  return calendar;
}

function safeEvent(row: Record<string, unknown>) {
  if (row.status === 'cancelled') throw new CalendarApiError(404);
  if (row.locked === true || row.attendeesOmitted === true ||
      (Array.isArray(row.attendees) && row.attendees.length !== 0) ||
      (row.eventType !== undefined && row.eventType !== 'default') ||
      (row.organizer && record(row.organizer).self !== true)) throw new CalendarApiError(403);
}

export async function mutateGoogleEvent(api: GoogleCalendarApi, input: unknown) {
  const command = record(input);
  const calendarId = field(command.calendarId);
  if (command.accountId !== api.accountId || !calendarId) throw new CalendarApiError(400);
  const calendar = await writable(api, calendarId);
  const base = 'calendars/' + segment(calendarId) + '/events';
  const query = new URLSearchParams({ sendUpdates: 'none' });
  if (command.action === 'insert') {
    const id = field(command.requestId);
    if (!id || !/^[a-v0-9]{20,64}$/.test(id)) throw new CalendarApiError(400);
    const body = draft(command.draft);
    try {
      const row = await api.request(base, query, { method: 'POST',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, id }) });
      return api.event(calendar, row);
    } catch (error) {
      if (!(error instanceof CalendarApiError) || (error.status !== 409 && error.status !== 0)) throw error;
      const existing = await api.get(calendarId, id);
      safeEvent(existing);
      const sameDate = (key: 'start' | 'end') => {
        const actual = record(existing[key]);
        const value = body[key];
        return 'date' in value ? actual.date === value.date :
          typeof actual.dateTime === 'string' && Date.parse(actual.dateTime) === Date.parse(value.dateTime);
      };
      if (existing.id !== id || existing.summary !== body.summary || !sameDate('start') || !sameDate('end') ||
          (existing.description ?? '') !== body.description || (existing.location ?? '') !== body.location ||
          (body.colorId && existing.colorId !== body.colorId)) throw new CalendarApiError(409);
      return api.event(calendar, existing);
    }
  }
  if (command.action !== 'patch' && command.action !== 'delete' && command.action !== 'move') {
    throw new CalendarApiError(400);
  }
  const chosenId = field(command.eventId);
  const etag = field(command.etag);
  if (!chosenId || !etag || !/^"[!-~]{1,256}"$/.test(etag) ||
      (command.scope !== 'instance' && command.scope !== 'series')) throw new CalendarApiError(400);
  const chosen = await api.get(calendarId, chosenId);
  safeEvent(chosen);
  const master = field(chosen.recurringEventId);
  if (Array.isArray(chosen.recurrence) && command.scope !== 'series') throw new CalendarApiError(400);
  const targetId = command.scope === 'series' && master ? master : chosenId;
  const target = targetId === chosenId ? chosen : await api.get(calendarId, targetId);
  safeEvent(target);
  if (target.etag !== etag) throw new CalendarApiError(412);
  const path = base + '/' + segment(targetId);
  const headers = { 'If-Match': etag, 'Content-Type': 'application/json' };
  if (command.action === 'delete') {
    await api.request(path, query, { method: 'DELETE', headers });
    return null;
  }
  if (command.action === 'move') {
    const destination = field(command.destinationCalendarId);
    if (!destination || destination === calendarId || master || Array.isArray(target.recurrence)) {
      throw new CalendarApiError(400);
    }
    const destinationCalendar = await writable(api, destination);
    query.set('destination', destination);
    return api.event(destinationCalendar, await api.request(path + '/move', query, { method: 'POST', headers }));
  }
  const body = draft(command.draft);
  if (Array.isArray(target.recurrence)) {
    const unchanged = (value: WritableFields['start'], previous: unknown) => {
      const stored = record(previous);
      return 'date' in value ? stored.date === value.date :
        typeof stored.dateTime === 'string' && Date.parse(stored.dateTime) === Date.parse(value.dateTime);
    };
    if (!unchanged(body.start, target.start) || !unchanged(body.end, target.end)) throw new CalendarApiError(400);
  }
  const patch = Array.isArray(target.recurrence)
    ? { summary: body.summary, description: body.description, location: body.location, colorId: body.colorId }
    : body;
  return api.event(calendar, await api.request(path, query, { method: 'PATCH', headers, body: JSON.stringify(patch) }));
}
