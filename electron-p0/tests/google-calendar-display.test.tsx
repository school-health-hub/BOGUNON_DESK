// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { LocalCalendarPanel } from '../renderer/local-calendar/LocalCalendarPanel';
import { GoogleCalendarReadProvider, useGoogleCalendarRead } from '../renderer/google-calendar/GoogleCalendarReadProvider';
import { emptyEvents } from '../local-events';
import { displayEventOnDate, mergeDisplayEvents } from '../renderer/google-calendar/read-model';
import type { GoogleEvent, GoogleReadSource } from '../renderer/google-calendar/read-model';

vi.mock('../renderer/WorkConfirmation', () => ({ useWorkConfirmation: () => vi.fn() }));
vi.mock('../renderer/SurfaceDialog', () => ({ SurfaceDialog: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('../renderer/local-calendar/LocalCalendarProvider', () => ({
  useLocalCalendar: () => ({ document: emptyEvents(), available: true, refresh: vi.fn() }),
}));
vi.mock('../../src/dashboard/WidgetSessionContext', () => ({
  useWidgetSession: () => ({ now: new Date('2026-12-01T00:00:00Z') }),
}));
vi.mock('../renderer/google-calendar/GoogleEventEditor', () => ({
  GoogleEventEditor: ({ readOnly }: { readOnly: boolean }) => <p>{readOnly ? 'detail readonly' : 'detail editable'}</p>,
}));
afterEach(cleanup);

const occurrence: GoogleEvent = { source: 'GOOGLE_CALENDAR', accountId: 'account', calendarId: 'qa', eventId: 'instance',
  title: 'Synthetic all-day', timeZone: 'Asia/Seoul', recurringEventId: 'series',
  timing: { allDay: true, start: '2026-12-01', endExclusive: '2026-12-03' } };
const source: GoogleReadSource = { accountId: 'account',
  listCalendars: async () => [{ id: 'qa', title: 'Synthetic', timeZone: 'Asia/Seoul', accessRole: 'owner' }],
  listEvents: async () => [occurrence],
};

function VisibilityToggle() {
  const read = useGoogleCalendarRead({ start: '2026-12-01', endExclusive: '2027-01-02' });
  return <button onClick={() => read.toggle?.('qa')}>toggle fixture</button>;
}

it('uses one visible occurrence in month, selected day and today even across overlapping reads', async () => {
  render(<GoogleCalendarReadProvider source={source}>
    <VisibilityToggle/><LocalCalendarPanel date="2026-12-01" onClose={vi.fn()}/>
  </GoogleCalendarReadProvider>);
  expect(await screen.findByRole('button', { name: '2026-12-01 일정 1개' })).toBeTruthy();
  expect(screen.getByRole('button', { name: '2026-12-02 일정 1개' })).toBeTruthy();
  expect(screen.getByRole('button', { name: '2026-12-03 일정 0개' })).toBeTruthy();
  expect(screen.queryByText(/선택한 날짜에 일정이 없습니다/)).toBeNull();
  expect(screen.getByText('1개', { selector: 'p' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /^Google · .*Synthetic all-day$/ }));
  expect(screen.getByText(/detail (editable|readonly)/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'toggle fixture' }));
  expect(screen.getByRole('button', { name: '2026-12-01 일정 0개' })).toBeTruthy();
  expect(screen.getByText(/선택한 날짜에 일정이 없습니다/)).toBeTruthy();
  expect(screen.queryByText(/detail (editable|readonly)/)).toBeNull();
});

it('sorts by KST instants and handles cross-midnight and exclusive ends', () => {
  const timed: GoogleEvent = { ...occurrence, eventId: 'timed',
    timing: { allDay: false, start: '2026-12-01T14:45:00Z', endExclusive: '2026-12-02T15:00:00Z' } };
  const local = { id: occurrence.eventId, title: 'Local', allDay: true, startDate: '2026-12-01', endDate: '2026-12-01',
    startTime: null, endTime: null, description: '', location: '', category: '행사' as const, createdAt: '', updatedAt: '' };
  const merged = mergeDisplayEvents([local], [timed, occurrence, occurrence]);
  expect(merged.map(event => event.title)).toEqual(['Local', 'Synthetic all-day', 'Synthetic all-day']);
  expect(merged.filter(event => displayEventOnDate(event, '2026-12-02'))).toHaveLength(2);
  expect(merged.filter(event => displayEventOnDate(event, '2026-12-03'))).toHaveLength(0);
});

it('opens the event inspector within the Palette calendar and returns to the list', async () => {
  const close = vi.fn();
  render(<GoogleCalendarReadProvider source={source}>
    <LocalCalendarPanel palette date="2026-12-01" onClose={close}/>
  </GoogleCalendarReadProvider>);
  fireEvent.click(await screen.findByRole('button', { name: /^Google · .*Synthetic all-day$/ }));
  expect(screen.getByText(/detail (editable|readonly)/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '일정 목록으로' }));
  expect(screen.queryByText(/detail (editable|readonly)/)).toBeNull();
  expect(close).not.toHaveBeenCalled();
});
