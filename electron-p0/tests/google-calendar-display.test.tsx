// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { GoogleCalendarRuntime } from '../renderer/google-calendar/GoogleCalendarRuntime';
import { LocalCalendarPanel } from '../renderer/local-calendar/LocalCalendarPanel';
import { GoogleCalendarReadProvider, useGoogleCalendarRead } from '../renderer/google-calendar/GoogleCalendarReadProvider';
import { emptyEvents } from '../local-events';
import { displayEventOnDate, mergeDisplayEvents } from '../renderer/google-calendar/read-model';
import type { GoogleEvent, GoogleReadSource } from '../renderer/google-calendar/read-model';

const { confirmDraft } = vi.hoisted(() => ({ confirmDraft: vi.fn<() => Promise<boolean>>() }));
vi.mock('../renderer/WorkConfirmation', () => ({ useWorkConfirmation: () => confirmDraft }));
vi.mock('../renderer/SurfaceDialog', () => ({ SurfaceDialog: ({ children, headerAction }: { children: ReactNode; headerAction?: ReactNode }) => <div>{headerAction}{children}</div> }));
vi.mock('../renderer/local-calendar/LocalCalendarProvider', () => ({
  useLocalCalendar: () => ({ document: emptyEvents(), available: true, refresh: vi.fn() }),
}));
vi.mock('../../src/dashboard/WidgetSessionContext', () => ({
  useWidgetSession: () => ({ now: new Date('2026-12-01T00:00:00Z') }),
}));
vi.mock('../renderer/google-calendar/GoogleEventEditor', () => ({
  GoogleEventEditor: ({ readOnly }: { readOnly: boolean }) => <p>{readOnly ? 'detail readonly' : 'detail editable'}</p>,
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); confirmDraft.mockReset(); });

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
  const day = await screen.findByRole('button', { name: '2026-12-01 일정 1개' });
  expect(day.textContent).toContain('Synthetic all-day');
  fireEvent.click(screen.getByRole('button', { name: '주간' }));
  expect(screen.getByRole('button', { name: '2026-12-02 일정 1개' })).toBeTruthy();
  fireEvent.click(screen.getAllByRole('button', { name: /Synthetic all-day/ })[0]!);
  expect(screen.getByText(/detail (editable|readonly)/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '일정 목록으로' }));
  expect(screen.queryByText(/detail (editable|readonly)/)).toBeNull();
  expect(close).not.toHaveBeenCalled();
});

it('keeps the restored account visible after a failed first read and recovers on refresh', async () => {
  const calendars = vi.fn().mockRejectedValueOnce(new Error('synthetic read failure')).mockResolvedValue({
    accountId: 'account', loadedAt: '2026-12-01T01:00:00Z',
    data: [{ id: 'qa', title: 'Synthetic', timeZone: 'Asia/Seoul', accessRole: 'owner' }],
  });
  const status = vi.fn().mockResolvedValue({ phase: 'reauth-required', reason: 'expired', email: 'fixture@example.test' });
  const refreshStatus = vi.fn().mockResolvedValue({ phase: 'connected', reason: null, email: 'fixture@example.test' });
  vi.stubGlobal('electronGoogleCalendar', { status, refreshStatus });
  vi.stubGlobal('electronGoogleCalendarRead', { calendars,
    events: vi.fn().mockResolvedValue({ accountId: 'account', data: [occurrence], loadedAt: '2026-12-01T01:00:00Z' }),
  });
  render(<GoogleCalendarRuntime><LocalCalendarPanel palette onClose={vi.fn()}/></GoogleCalendarRuntime>);
  expect(screen.getAllByText(/조회 중|동기화 중/).length).toBeGreaterThan(0);
  expect(await screen.findByText('캘린더 조회 실패')).toBeTruthy();
  expect(screen.getByText('Google Calendar 연결됨')).toBeTruthy();
  expect(screen.getByText('fixture@example.test')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '2026-12-01 일정 0개' })).toBeNull();
  expect(screen.queryByText(/선택한 날짜에 일정이 없습니다/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '일정 다시 불러오기' }));
  expect(await screen.findByRole('button', { name: '2026-12-01 일정 1개' })).toBeTruthy();
  expect(screen.getByText('표시 중인 캘린더 1개')).toBeTruthy();
  expect(screen.getByText(/마지막 동기화/)).toBeTruthy();
  expect(status).not.toHaveBeenCalled();
});

it('opens a date-only Palette panel without a modal backdrop and uses the existing add form', async () => {
  render(<GoogleCalendarReadProvider source={source}>
    <LocalCalendarPanel palette compact date="2026-12-01" onClose={vi.fn()}/>
  </GoogleCalendarReadProvider>);
  expect(await screen.findByRole('button', {name:/Synthetic all-day/})).toBeTruthy();
  expect(screen.queryByRole('navigation', {name:'일정 월 이동'})).toBeNull();
  expect(screen.queryByRole('heading', {name:'다가오는 일정'})).toBeNull();
  fireEvent.click(screen.getByRole('button', {name:'일정 추가'}));
  expect(screen.getByLabelText('시작 날짜')).toHaveProperty('value','2026-12-01');
});

it('retains a compact calendar draft when the user cancels a date change', async () => {
  const navigationGuard: {current:(()=>Promise<boolean>)|null} = {current:null};
  confirmDraft.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  render(<GoogleCalendarReadProvider source={source}>
    <LocalCalendarPanel palette compact date="2026-12-01" navigationGuard={navigationGuard} onClose={vi.fn()}/>
  </GoogleCalendarReadProvider>);
  await screen.findByRole('button',{name:/Synthetic all-day/});
  fireEvent.click(screen.getByRole('button',{name:'일정 추가'}));
  const title=screen.getByLabelText('일정 제목');
  fireEvent.change(title,{target:{value:'Unsaved fixture'}});
  expect(await navigationGuard.current?.()).toBe(false);
  expect(title).toHaveProperty('value','Unsaved fixture');
  expect(await navigationGuard.current?.()).toBe(true);
  expect(confirmDraft).toHaveBeenCalledTimes(2);
});
