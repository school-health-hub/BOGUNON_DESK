import { expect, it, vi } from 'vitest';
import { acquireCalendarRead } from '../renderer/google-calendar/read-requests';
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
