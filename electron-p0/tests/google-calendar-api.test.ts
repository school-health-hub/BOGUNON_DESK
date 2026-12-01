import { expect, it, vi } from 'vitest';
import { GoogleCalendarApi, parseRange } from '../main/google-calendar/calendar-api.js';

it.each([['rateLimitExceeded', 'quota'], ['forbidden', 'permission']])(
  'classifies 403 %s without exposing the upstream body', async (reason, expected) => {
    const send = vi.fn<typeof fetch>().mockResolvedValueOnce(
      Response.json({ error: { message: 'synthetic private body', errors: [{ reason }] } }, { status: 403 }),
    );
    const api = new GoogleCalendarApi(send, 'fixture', 'account', new AbortController().signal);
    await expect(api.get('work', 'event')).rejects.toMatchObject({
      status: 403, reason: expected, message: 'Google Calendar request failed (403, ' + expected + ')',
    });
    expect(send).toHaveBeenCalledOnce();
  },
);

it('paginates cursors and excludes cancelled occurrences while preserving identity and bounds', async () => {
  const send = vi.fn<typeof fetch>();
  const calendar = { id: 'work', summary: 'Fixture', accessRole: 'reader', timeZone: 'Asia/Seoul' };
  send.mockResolvedValueOnce(Response.json({ items: [], nextPageToken: 'next' }));
  send.mockResolvedValueOnce(Response.json({ items: [calendar] }));
  send.mockResolvedValueOnce(Response.json({ items: [{ id: 'deleted', status: 'cancelled' }], nextPageToken: 'next' }));
  send.mockResolvedValueOnce(Response.json({ items: [{ id: 'instance', recurringEventId: 'master', etag: '"v1"',
    start: { date: '2026-11-01' }, end: { date: '2026-11-03' }, originalStartTime: { date: '2026-11-01' } }] }));
  const api = new GoogleCalendarApi(send, 'fixture', 'account', new AbortController().signal);
  const [entry] = await api.calendars();
  if (!entry) throw new Error('Missing synthetic calendar');
  const events = await api.events(entry, parseRange({ start: '2026-11-01', endExclusive: '2026-12-01' }));
  expect(events).toMatchObject([{ eventId: 'instance', recurringEventId: 'master', etag: '"v1"',
    timing: { allDay: true, start: '2026-11-01', endExclusive: '2026-11-03' } }]);
  expect(send.mock.calls[3]?.[0]).toBeInstanceOf(URL);
  expect(String(send.mock.calls[3]?.[0])).toContain('pageToken=next');
});
