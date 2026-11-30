// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GoogleCalendarReadProvider, useGoogleCalendarRead } from '../renderer/google-calendar/GoogleCalendarReadProvider';
import { eventKey, projectDeskEvent } from '../renderer/google-calendar/read-model';
import { googleEventOnDate, googleTimingLabel } from '../renderer/google-calendar/dashboard-projection';
import type { GoogleEvent, GoogleReadSource } from '../renderer/google-calendar/read-model';

afterEach(cleanup);
const range = { start: '2026-11-01', endExclusive: '2026-12-01' };
const event: GoogleEvent = { source: 'GOOGLE_CALENDAR', accountId: 'fixture', calendarId: 'work',
  eventId: 'one', title: '합성 일정', timeZone: 'Asia/Seoul',
  timing: { allDay: true, start: '2026-11-11', endExclusive: '2026-11-12' } };

it('labels timed entries in KST and preserves exclusive day boundaries', () => {
  expect(googleTimingLabel(event)).toBe('종일');
  expect(googleEventOnDate(event, '2026-11-12')).toBe(false);
  const timed: GoogleEvent = { ...event, timing: { allDay: false,
    start: '2026-11-11T14:00:00Z', endExclusive: '2026-11-11T15:00:00Z' } };
  expect(googleTimingLabel(timed)).toBe('23:00 KST');
  expect(googleEventOnDate(timed, '2026-11-11')).toBe(true);
  expect(googleEventOnDate(timed, '2026-11-12')).toBe(false);
});

function ReadFixture() {
  const read = useGoogleCalendarRead(range);
  return <>
    {read.calendars.map(calendar => <button key={calendar.id} type="button"
      onClick={() => read.toggle?.(calendar.id)}>{calendar.title}</button>)}
    {read.events.map(item => <p key={eventKey(item)}>{item.title}</p>)}
  </>;
}

it('loads synthetic calendars, rejects foreign account rows and toggles visibility', async () => {
  const listEvents = vi.fn(async () => [event, { ...event, accountId: 'other', title: '다른 계정' }]);
  const source: GoogleReadSource = { accountId: 'fixture',
    listCalendars: async () => [{ id: 'work', title: '업무', timeZone: 'Asia/Seoul', accessRole: 'reader' }],
    listEvents };
  const { rerender } = render(<GoogleCalendarReadProvider source={source}><ReadFixture/></GoogleCalendarReadProvider>);
  await screen.findByText('합성 일정');
  expect(screen.queryByText('다른 계정')).toBeNull();
  const calendar = screen.getByRole('button', { name: '업무' });
  fireEvent.click(calendar);
  expect(screen.queryByText('합성 일정')).toBeNull();
  fireEvent.click(calendar);
  expect(screen.getByText('합성 일정')).toBeTruthy();
  expect(listEvents).toHaveBeenCalledOnce();
  rerender(<GoogleCalendarReadProvider source={null}><ReadFixture/></GoogleCalendarReadProvider>);
  expect(screen.queryByText('합성 일정')).toBeNull();
});

it('keeps local and Google identities distinct and normalizes local inclusive end dates', () => {
  const local = projectDeskEvent({ id: 'one', title: event.title, allDay: true, startDate: '2026-11-11',
    endDate: '2026-11-11', startTime: null, endTime: null, description: '', location: '', category: '교육',
    createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z' });
  expect(local.timing).toEqual(event.timing);
  expect(eventKey(local)).not.toBe(eventKey(event));
});
