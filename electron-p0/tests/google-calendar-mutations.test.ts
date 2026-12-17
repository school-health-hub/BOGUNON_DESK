import { expect, it, vi } from 'vitest';
import { GoogleCalendarApi } from '../main/google-calendar/calendar-api.js';
import { mutateGoogleEvent } from '../main/google-calendar/mutations.js';

const calendar = { id: 'work', summary: 'Fixture', accessRole: 'writer' };
const draft = { title: 'Synthetic', allDay: true, start: '2026-11-01', endExclusive: '2026-11-02' };
const row = { id: 'event', etag: '"v1"', summary: 'Synthetic', start: { date: draft.start },
  end: { date: draft.endExclusive }, eventType: 'default' };
const input = { accountId: 'fixture', calendarId: 'work', eventId: 'event', scope: 'instance', etag: '"v1"' };
const api = (send: typeof fetch) => new GoogleCalendarApi(send, 'synthetic', 'fixture', new AbortController().signal);

it('blocks read-only writes, even when the renderer supplies an ETag', async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ items: [{ ...calendar, accessRole: 'reader' }] }));
  await expect(mutateGoogleEvent(api(send), { ...input, action: 'delete' })).rejects.toMatchObject({ status: 403 });
  expect(send).toHaveBeenCalledOnce();
});

it('patches only editable fields and surfaces 412 without retrying', async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ items: [calendar] }))
    .mockResolvedValueOnce(Response.json({ ...row, reminders: { useDefault: false } }))
    .mockResolvedValueOnce(new Response(null, { status: 412 }));
  await expect(mutateGoogleEvent(api(send), { ...input, action: 'patch', draft })).rejects.toMatchObject({ status: 412 });
  expect(send).toHaveBeenCalledTimes(3);
  const request = send.mock.calls[2]?.[1];
  expect(request?.method).toBe('PATCH');
  expect(new Headers(request?.headers).get('If-Match')).toBe('"v1"');
  expect(request?.body).not.toContain('reminders');
  expect(request?.body).not.toContain('attendees');
});

it.each(['instance', 'series'] as const)('deletes the selected %s only with the correct ETag', async scope => {
  const send = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ items: [calendar] }))
    .mockResolvedValueOnce(Response.json({ ...row, recurringEventId: 'master' }));
  if (scope === 'series') send.mockResolvedValueOnce(Response.json({ ...row, id: 'master', etag: '"series"',
    recurrence: ['RRULE:FREQ=WEEKLY'] }));
  send.mockResolvedValueOnce(new Response(null, { status: 204 }));
  await expect(mutateGoogleEvent(api(send), { ...input, action: 'delete', scope,
    etag: scope === 'series' ? '"series"' : '"v1"' })).resolves.toBeNull();
  expect(String(send.mock.calls.at(-1)?.[0])).toContain('/' + (scope === 'series' ? 'master' : 'event') + '?');
});

it('reconciles a duplicate insert by request ID without issuing a second write', async () => {
  const requestId = 'abcdef01234567890123';
  const send = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ items: [calendar] }))
    .mockResolvedValueOnce(new Response(null, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ ...row, id: requestId }));
  await expect(mutateGoogleEvent(api(send), { ...input, action: 'insert', requestId, draft }))
    .resolves.toMatchObject({ eventId: requestId });
  expect(send.mock.calls.map(([, options]) => options?.method ?? 'GET')).toEqual(['GET', 'POST', 'GET']);
});
