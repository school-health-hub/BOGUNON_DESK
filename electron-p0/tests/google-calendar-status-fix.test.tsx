// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { GoogleCalendarSettings } from '../renderer/google-calendar/GoogleCalendarSettings';
import { GoogleCalendarRuntime, useGoogleCalendarRuntime } from '../renderer/google-calendar/GoogleCalendarRuntime';
import type { GoogleCalendarStatus } from '../google-calendar-protocol';
vi.mock('../../src/dashboard/WidgetSessionContext', () => ({
  useWidgetSession: () => ({ now: new Date('2026-12-01T00:00:00Z') }),
}));
const state = (phase: GoogleCalendarStatus['phase'], reason: GoogleCalendarStatus['reason'] = null): GoogleCalendarStatus =>
  ({ phase, reason, email: phase === 'connected' ? 'synthetic@example.test' : null });
function fixture() {
  let current = state('disconnected');
  let finish!: (value: GoogleCalendarStatus) => void;
  const bridge = {
    status: vi.fn(async () => current), refreshStatus: vi.fn(async () => current),
    connect: vi.fn(() => { current = state('connecting'); return new Promise<GoogleCalendarStatus>(resolve => { finish = resolve; }); }),
    cancel: vi.fn(async () => { current = state('disconnected', 'cancelled'); return current; }),
    reconnect: vi.fn(async () => current), switchAccount: vi.fn(async () => current), disconnect: vi.fn(async () => current),
  };
  return { bridge, set: (next: GoogleCalendarStatus) => { current = next; }, finish: (next: GoogleCalendarStatus) => finish(next) };
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it('reconciles a managed login on browser focus without cancel and ignores a delayed stale response', async () => {
  const f = fixture();
  vi.stubGlobal('electronGoogleCalendar', f.bridge);
  const calendars = vi.fn(async () => ({ accountId: 'synthetic-account', data: [] }));
  vi.stubGlobal('electronGoogleCalendarRead', { calendars, events: vi.fn() });
  render(<GoogleCalendarRuntime><GoogleCalendarSettings bridge={f.bridge}/></GoogleCalendarRuntime>);
  await screen.findByText('연결되지 않음');
  fireEvent.click(screen.getByRole('button', { name: 'Google 계정 연결' }));
  await screen.findByText('브라우저에서 로그인 진행 중');
  f.set(state('connected')); fireEvent(window, new Event('focus'));
  await screen.findByText('연결됨');
  expect(screen.queryByRole('button', { name: '연결 취소' })).toBeNull();
  expect(f.bridge.cancel).not.toHaveBeenCalled();
  await waitFor(() => expect(calendars).toHaveBeenCalled());
  await act(async () => { f.finish(state('disconnected', 'denied')); });
  expect(screen.getByText('연결됨')).toBeTruthy();
  expect(screen.queryByText('Google 계정의 접근 권한이 거부되었습니다.')).toBeNull();
});
it('polls an outstanding login to completion when no focus event arrives', async () => {
  const f = fixture(); render(<GoogleCalendarSettings bridge={f.bridge}/>);
  await screen.findByText('연결되지 않음');
  fireEvent.click(screen.getByRole('button', { name: 'Google 계정 연결' }));
  f.set(state('connected'));
  await screen.findByText('연결됨', {}, { timeout: 2500 });
  expect(screen.queryByRole('button', { name: '연결 취소' })).toBeNull();
  expect(f.bridge.cancel).not.toHaveBeenCalled();
});
it('does not show a cancellation error for an already connected session', async () => {
  const f = fixture(); f.set(state('connected', 'cancelled'));
  render(<GoogleCalendarSettings bridge={f.bridge}/>);
  await screen.findByText('연결됨');
  expect(screen.queryByText('계정 연결을 취소했습니다.')).toBeNull();
  expect(screen.queryByRole('button', { name: '연결 취소' })).toBeNull();
  expect(screen.getByRole('button', { name: '연결 해제' })).toBeTruthy();
});
it('settles a failed login and keeps cancellation distinct from disconnection', async () => {
  const f = fixture(); render(<GoogleCalendarSettings bridge={f.bridge}/>);
  await screen.findByText('연결되지 않음');
  fireEvent.click(screen.getByRole('button', { name: 'Google 계정 연결' }));
  f.set(state('disconnected', 'timeout')); fireEvent(window, new Event('focus'));
  await screen.findByText('로그인 시간이 초과되었습니다. 다시 시도해 주세요.');
  expect(screen.queryByRole('button', { name: '연결 취소' })).toBeNull();
  expect(f.bridge.disconnect).not.toHaveBeenCalled();
});

it('reflects a runtime session change from another screen without a local pending operation', async () => {
  const f = fixture(); f.set(state('connected'));
  vi.stubGlobal('electronGoogleCalendar', f.bridge);
  vi.stubGlobal('electronGoogleCalendarRead', { calendars: vi.fn(async () => ({ accountId: 'synthetic-account', data: [] })), events: vi.fn() });
  function RefreshFromElsewhere() {
    const runtime = useGoogleCalendarRuntime();
    return <button onClick={() => runtime?.refresh()}>synthetic external session refresh</button>;
  }
  render(<GoogleCalendarRuntime><RefreshFromElsewhere/><GoogleCalendarSettings bridge={f.bridge}/></GoogleCalendarRuntime>);
  await screen.findByText('연결됨');
  f.set(state('disconnected'));
  fireEvent.click(screen.getByRole('button', { name: 'synthetic external session refresh' }));
  await screen.findByText('연결되지 않음');
  expect(screen.queryByRole('button', { name: '연결 해제' })).toBeNull();
});
