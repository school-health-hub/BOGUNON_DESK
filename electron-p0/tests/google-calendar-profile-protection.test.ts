import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { GoogleCalendarApi } from '../main/google-calendar/calendar-api.js';
import { GoogleCalendarCache } from '../main/google-calendar/calendar-cache.js';
import { mutateGoogleEvent } from '../main/google-calendar/mutations.js';

it('keeps synthetic local profile bytes through Google reads, writes and cache cleanup', async () => {
  const root = await mkdtemp(join(tmpdir(), 'desk-calendar-profile-'));
  const names = ['work-data/bogunon-account/session.bin', 'work-data/local-events/events.json',
    'work-data/local-events/events.backup.json', 'work-data/local-tasks/tasks.json',
    'poc-settings/layout.json', 'poc-settings/desktop.json'];
  const signal = new AbortController().signal;
  const calendar = { id: 'work', summary: 'Fixture', accessRole: 'writer' };
  const requestId = 'abcdef01234567890123';
  const draft = { title: 'Synthetic', allDay: true, start: '2026-11-01', endExclusive: '2026-11-02' };
  const row = { id: requestId, etag: '"v1"', summary: draft.title, start: { date: draft.start },
    end: { date: draft.endExclusive }, eventType: 'default' };
  const accountId = 'fixture';
  const target = { accountId, calendarId: calendar.id };
  const existing = { ...target, eventId: requestId, etag: row.etag, scope: 'instance' };
  const cipher = { available: true, encrypt: (text: string) => Buffer.from(Buffer.from(text).map(byte => byte ^ 42)),
    decrypt: (bytes: Buffer) => Buffer.from(bytes.map(byte => byte ^ 42)).toString('utf8') };
  const send = vi.fn<typeof fetch>(async (input, init) => {
    const path = new URL(String(input)).pathname;
    if (path.endsWith('/calendarList')) return Response.json({ items: [calendar] });
    if (init?.method === 'DELETE') return new Response(null, { status: 204 });
    return Response.json(row);
  });
  try {
    const originals = await Promise.all(names.map(async (name, index) => {
      const path = join(root, name);
      const bytes = Buffer.from('synthetic protected fixture ' + index);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes);
      return { path, bytes };
    }));
    const check = async () => {
      for (const item of originals) expect(await readFile(item.path)).toEqual(item.bytes);
    };
    const api = new GoogleCalendarApi(send, 'fixture', accountId, signal);
    const calendars = await api.calendars();
    await check();
    await mutateGoogleEvent(api, { ...target, action: 'insert', requestId, draft });
    await check();
    await mutateGoogleEvent(api, { ...existing, action: 'patch', draft });
    await check();
    await mutateGoogleEvent(api, { ...existing, action: 'delete' });
    await check();
    const cache = new GoogleCalendarCache(root, cipher);
    await cache.write(accountId, { key: 'calendars', loadedAt: '2026-11-30T00:00:00Z', data: calendars }, signal);
    expect(await cache.read('another-account', 'calendars', signal)).toBeUndefined();
    await check();
    await cache.remove(accountId);
    await check();
  } finally { await rm(root, { recursive: true, force: true }); }
});
