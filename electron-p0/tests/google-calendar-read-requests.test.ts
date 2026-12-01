import { expect, it, vi } from 'vitest';
import { acquireCalendarRead, previousCalendarRead } from '../renderer/google-calendar/read-requests';
import type { GoogleReadSource } from '../renderer/google-calendar/read-model';

it('shares equivalent in-flight reads and keeps another consumer alive', async () => {
  const range = { start: '2026-11-01', endExclusive: '2026-12-01' };
  const source: GoogleReadSource = { accountId: 'fixture',
    listCalendars: vi.fn(async () => [{ id: 'work', title: 'Fixture', timeZone: 'Asia/Seoul', accessRole: 'reader' as const }]),
    listEvents: vi.fn(async () => []) };
  const first = acquireCalendarRead(source, 'range', range);
  const second = acquireCalendarRead(source, 'range', range);
  expect(first.result).toBe(second.result);
  first.release();
  await expect(second.result).resolves.toMatchObject({ events: [] });
  second.release();
  expect(source.listCalendars).toHaveBeenCalledOnce();
  expect(source.listEvents).toHaveBeenCalledOnce();
});

it('reuses a covering snapshot during refresh only for the same source', async () => {
  const month = { start: '2026-11-24', endExclusive: '2027-01-08' };
  const day = { start: '2026-12-01', endExclusive: '2026-12-02' };
  const source: GoogleReadSource = { accountId: 'fixture',
    listCalendars: async () => [{ id: 'work', title: 'Fixture', timeZone: 'Asia/Seoul', accessRole: 'reader' }],
    listEvents: async () => [],
  };
  const first = acquireCalendarRead(source, 'month', month);
  const previous = await first.result;
  first.release();
  const refreshed = acquireCalendarRead(source, 'refresh', day);
  expect(previousCalendarRead(source, day)).toBe(previous);
  expect(previousCalendarRead({...source}, day)).toBeUndefined();
  expect(previousCalendarRead(source, { ...day, endExclusive: '2027-01-09' })).toBeUndefined();
  await refreshed.result;
  refreshed.release();
});
