// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LocalCalendarPanel } from '../renderer/local-calendar/LocalCalendarPanel';
import { GoogleCalendarReadProvider } from '../renderer/google-calendar/GoogleCalendarReadProvider';
import { emptyEvents } from '../local-events';
import type { GoogleEvent, GoogleReadSource } from '../renderer/google-calendar/read-model';

const fixture = vi.hoisted(() => ({ save: vi.fn(), confirm: vi.fn() }));
vi.mock('../renderer/WorkConfirmation', () => ({ useWorkConfirmation: () => fixture.confirm }));
vi.mock('../renderer/SurfaceDialog', () => ({ SurfaceDialog: ({ children, headerAction }: { children: ReactNode; headerAction?: ReactNode }) => <div>{headerAction}{children}</div> }));
vi.mock('../renderer/local-calendar/LocalCalendarProvider', () => ({
  useLocalCalendar: () => ({ document: emptyEvents(), available: true, refresh: vi.fn(), save: fixture.save }),
}));
vi.mock('../../src/dashboard/WidgetSessionContext', () => ({
  useWidgetSession: () => ({ now: new Date('2026-12-01T00:00:00Z') }),
}));
const calendars = [
  { id: 'qa-calendar', title: 'QA calendar', timeZone: 'Asia/Seoul', accessRole: 'owner' as const },
  { id: 'shared-calendar', title: 'Shared calendar', timeZone: 'Asia/Seoul', accessRole: 'writer' as const },
  { id: 'readonly-calendar', title: 'Readonly calendar', timeZone: 'Asia/Seoul', accessRole: 'reader' as const },
];
const created: GoogleEvent = { source: 'GOOGLE_CALENDAR', accountId: 'qa-account', calendarId: 'qa-calendar',
  eventId: 'server-event', etag: '"server-v1"', title: 'Synthetic event', timeZone: 'Asia/Seoul',
  timing: { allDay: true, start: '2026-12-01', endExclusive: '2026-12-02' } };
const makeSource = (accountId = 'qa-account') => ({
  accountId, listCalendars: vi.fn(async () => calendars), listEvents: vi.fn(async () => [] as GoogleEvent[]),
} satisfies GoogleReadSource);
const submit = vi.fn();
beforeEach(() => {
  fixture.save.mockReset().mockResolvedValue(true); fixture.confirm.mockReset().mockResolvedValue(true);
  submit.mockReset().mockResolvedValue({ ok: true, data: created });
  vi.stubGlobal('electronGoogleCalendarWrite', { submit });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
async function open(source: GoogleReadSource | null = makeSource()) {
  const view = render(<GoogleCalendarReadProvider source={source}><LocalCalendarPanel date="2026-12-01" onClose={vi.fn()}/></GoogleCalendarReadProvider>);
  if (source) await waitFor(() => expect(screen.getByRole('button', { name: '일정 추가' })).toHaveProperty('disabled', false));
  fireEvent.click(screen.getByRole('button', { name: '일정 추가' }));
  await screen.findByLabelText('일정 제목');
  fireEvent.change(screen.getByLabelText('일정 제목'), { target: { value: 'Synthetic event' } });
  return view;
}
async function googleTarget() {
  fireEvent.click(screen.getByRole('button', { name: 'Google Calendar 일정' }));
  await waitFor(() => expect(screen.getByLabelText('Google 저장 캘린더')).toHaveProperty('disabled', false));
  fireEvent.change(screen.getByLabelText('Google 저장 캘린더'), { target: { value: 'qa-calendar' } });
}
it('keeps DESK local creation as the explicit default and never calls Google for it', async () => {
  await open();
  expect(screen.getByRole('button', { name: 'DESK 로컬 일정' }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: '일정 저장' }));
  await screen.findByText(/독립 로컬 일정을 저장했습니다/);
  expect(fixture.save).toHaveBeenCalledOnce(); expect(submit).not.toHaveBeenCalled();
});
it('disables Google creation when disconnected while retaining local creation', async () => {
  await open(null);
  expect(screen.getByRole('button', { name: 'Google Calendar 일정' })).toHaveProperty('disabled', true);
  expect(screen.getByText(/캘린더 연결에서 Google 계정을 연결/)).toBeTruthy();
  expect(screen.getByRole('button', { name: '일정 저장' })).toHaveProperty('disabled', false);
});
it('requires an explicit writable calendar, retains server identity and refreshes readers after insert', async () => {
  const source = makeSource(); source.listEvents.mockImplementation(async () => submit.mock.calls.length ? [created] : []);
  await open(source);
  fireEvent.click(screen.getByRole('button', { name: 'Google Calendar 일정' }));
  expect(screen.getByRole('button', { name: 'Google 일정 생성' })).toHaveProperty('disabled', true);
  await screen.findByRole('option', { name: 'QA calendar' });
  expect(screen.getByRole('option', { name: 'Shared calendar' })).toBeTruthy();
  expect(screen.queryByRole('option', { name: 'Readonly calendar' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Google 저장 캘린더'), { target: { value: 'qa-calendar' } });
  fireEvent.click(screen.getByRole('button', { name: 'Google 일정 생성' }));
  await screen.findByText('Google 일정에 저장했습니다.');
  expect(submit).toHaveBeenCalledOnce();
  expect(submit.mock.calls[0]![0]).toMatchObject({ action: 'insert', accountId: 'qa-account', calendarId: 'qa-calendar',
    draft: { title: 'Synthetic event', allDay: true, start: '2026-12-01', endExclusive: '2026-12-02' } });
  expect(submit.mock.calls[0]![0].requestId).toMatch(/^[a-f0-9]{32}$/);
  await screen.findByRole('button', { name: '2026-12-01 일정 1개' });
  await screen.findByRole('heading', { name: 'Synthetic event · Google' });
  expect(fixture.save).not.toHaveBeenCalled();
});
it('preserves the draft and UUID on failure/retry, with no local fallback or duplicate in-flight submit', async () => {
  let resolve!: (value: unknown) => void;
  submit.mockReturnValueOnce(new Promise(done => { resolve = done; }));
  await open(); await googleTarget();
  const button = screen.getByRole('button', { name: 'Google 일정 생성' });
  fireEvent.submit(button.closest('form')!); fireEvent.submit(button.closest('form')!);
  expect(submit).toHaveBeenCalledOnce();
  resolve({ ok: false, status: 403 });
  await screen.findByText(/권한/);
  expect(screen.queryByText('Google 일정에 저장했습니다.')).toBeNull();
  expect(screen.getByLabelText('일정 제목')).toHaveProperty('value', 'Synthetic event');
  expect(fixture.save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Google 일정 생성' }));
  await screen.findByText('Google 일정에 저장했습니다.');
  expect(submit).toHaveBeenCalledTimes(2);
  expect(submit.mock.calls[1]![0].requestId).toBe(submit.mock.calls[0]![0].requestId);
});
it('uses KST instants for timed Google events and does not confuse calendar and event identifiers', async () => {
  await open(); await googleTarget();
  fireEvent.click(screen.getByLabelText('종일 일정'));
  fireEvent.click(screen.getByRole('button', { name: 'Google 일정 생성' }));
  await screen.findByText('Google 일정에 저장했습니다.');
  expect(submit.mock.calls[0]![0]).toMatchObject({ calendarId: 'qa-calendar', draft: {
    allDay: false, start: '2026-12-01T09:00:00+09:00', endExclusive: '2026-12-01T10:00:00+09:00' } });
  expect(submit.mock.calls[0]![0]).not.toHaveProperty('eventId');
});
it('rejects an invalid success DTO instead of claiming saved', async () => {
  submit.mockResolvedValueOnce({ ok: true, data: { ...created, calendarId: 'different-calendar' } });
  await open(); await googleTarget(); fireEvent.click(screen.getByRole('button', { name: 'Google 일정 생성' }));
  await screen.findByText(/Google 저장 결과를 확인하지 못했습니다/);
  expect(screen.getByLabelText('일정 제목')).toHaveProperty('value', 'Synthetic event');
  expect(fixture.save).not.toHaveBeenCalled();
});
it('requires a new explicit destination after the account changes while editing', async () => {
  const view = await open(); await googleTarget();
  view.rerender(<GoogleCalendarReadProvider source={makeSource('other-account')}><LocalCalendarPanel date="2026-12-01" onClose={vi.fn()}/></GoogleCalendarReadProvider>);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Google 일정 생성' })).toHaveProperty('disabled', true));
  fireEvent.submit(screen.getByRole('button', { name: 'Google 일정 생성' }).closest('form')!);
  await screen.findByText('Google 연결과 캘린더 권한을 확인해 주세요.');
  expect(submit).not.toHaveBeenCalled(); expect(fixture.save).not.toHaveBeenCalled();
});
it('preserves existing Google edit/delete ETags and explicit confirmation', async () => {
  const source = makeSource(); source.listEvents.mockResolvedValue([created]);
  await open(source); fireEvent.click(screen.getByRole('button', { name: '일정 편집 취소' }));
  fireEvent.click(screen.getAllByRole('button', { name: /Google · .*Synthetic event/ })[0]!);
  fireEvent.change(screen.getByLabelText('제목'), { target: { value: 'Edited synthetic' } });
  fireEvent.click(screen.getByRole('button', { name: 'Google 일정 저장' }));
  await waitFor(() => expect(submit).toHaveBeenCalledOnce());
  expect(submit.mock.calls[0]![0]).toMatchObject({ action: 'patch', calendarId: 'qa-calendar', eventId: 'server-event', etag: '"server-v1"', draft: { title: 'Edited synthetic' } });
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Google 일정 저장' })).toBeNull());
  fireEvent.click(screen.getAllByRole('button', { name: /Google · .*Synthetic event/ })[0]!);
  const deleteButton = await screen.findByRole('button', { name: 'Google 일정 삭제' });
  fixture.confirm.mockClear();
  fireEvent.click(deleteButton);
  await waitFor(() => expect(submit).toHaveBeenCalledTimes(2));
  expect(submit.mock.calls[1]![0]).toMatchObject({ action: 'delete', calendarId: 'qa-calendar', eventId: 'server-event', etag: '"server-v1"' });
  expect(fixture.confirm).toHaveBeenCalledOnce(); expect(fixture.save).not.toHaveBeenCalled();
});
