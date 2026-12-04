// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GoogleCalendarSettings } from '../renderer/google-calendar/GoogleCalendarSettings';
import { SurfaceSettings } from '../renderer/SurfaceSettings';
import type { GoogleCalendarStatus } from '../google-calendar-protocol';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const status = (phase: GoogleCalendarStatus['phase'], reason: GoogleCalendarStatus['reason'] = null,
  email: string | null = null): GoogleCalendarStatus => ({ phase, reason, email });
const bridge = (initial: GoogleCalendarStatus) => ({
  status: vi.fn(async () => initial), refreshStatus: vi.fn(async () => initial),
  connect: vi.fn(async () => status('disconnected', 'denied')),
  cancel: vi.fn(async () => status('disconnected', 'cancelled')),
  reconnect: vi.fn(async () => status('connected', null, 'fixture@example.test')),
  switchAccount: vi.fn(async () => status('connected', null, 'other@example.test')),
  disconnect: vi.fn(async () => status('error', 'removal')),
});
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

it('shows configuration unavailable without initiating authentication', async () => {
  const api = bridge(status('unavailable', 'config'));
  render(<GoogleCalendarSettings bridge={api}/>);
  await screen.findByText('Google 연결 설정이 아직 준비되지 않았습니다.');
  expect(screen.getByRole('button', { name: 'Google 계정 연결' })).toHaveProperty('disabled', true);
  expect(api.connect).not.toHaveBeenCalled();
});

it('keeps the school settings and Google Calendar actions independent', async () => {
  const api = bridge(status('unavailable', 'config'));
  const school = vi.fn();
  vi.stubGlobal('electronGoogleCalendar', api);
  render(<SurfaceSettings appearance={null} widgets={null} dock={null} about={null} saveStatus=""
    school={<button type="button" onClick={school}>합성 학교 설정</button>}/>);
  click('학교 프로필');
  click('합성 학교 설정');
  expect(school).toHaveBeenCalledOnce();
  expect(api.refreshStatus).not.toHaveBeenCalled();
  click('캘린더 연결');
  await screen.findByText('Google 연결 설정이 아직 준비되지 않았습니다.');
  expect(school).toHaveBeenCalledOnce();
  expect(api.connect).not.toHaveBeenCalled();
});

it('lets the user cancel an attempt and ignores the stale result', async () => {
  const api = bridge(status('disconnected'));
  let complete: (value: GoogleCalendarStatus) => void = () => {};
  const delayed = new Promise<GoogleCalendarStatus>(resolve => { complete = resolve; });
  api.connect.mockReturnValueOnce(delayed);
  render(<GoogleCalendarSettings bridge={api}/>);
  await screen.findByText('연결되지 않음');
  click('Google 계정 연결');
  expect(screen.getByRole('status').textContent).toBe('브라우저에서 로그인 진행 중');
  click('연결 취소');
  await screen.findByText('계정 연결을 취소했습니다.');
  complete(status('connected', null, 'stale@example.test'));
  await delayed;
  expect(screen.queryByText('stale@example.test')).toBeNull();
  click('Google 계정 연결');
  await screen.findByText('Google 계정의 접근 권한이 거부되었습니다.');
});

it('reconnects, switches the displayed email, and distinguishes removal failure', async () => {
  const api = bridge(status('reauth-required', 'revoked'));
  render(<GoogleCalendarSettings bridge={api}/>);
  await screen.findByText('다시 연결해야 함');
  click('다시 연결');
  await screen.findByText('fixture@example.test');
  click('계정 변경');
  await screen.findByText('other@example.test');
  click('연결 해제');
  await screen.findByText('이 PC의 인증정보 또는 일정 캐시 삭제를 완료하지 못했습니다. 연결 해제를 다시 시도해 주세요.');
  expect(screen.getByRole('status').textContent).toBe('연결 오류');
  expect(screen.getByRole('button', { name: '연결 해제' }).hasAttribute('disabled')).toBe(false);
  expect(screen.getByRole('button', { name: 'Google 계정 연결' }).hasAttribute('disabled')).toBe(true);
});

it('offers the privacy policy before connecting, even without OAuth configuration', async () => {
  const api = bridge(status('unavailable', 'config'));
  const open = vi.fn(async () => {});
  vi.stubGlobal('electronGoogleCalendarPrivacy', { open });
  render(<GoogleCalendarSettings bridge={api}/>);
  await screen.findByText('Google 연결 설정이 아직 준비되지 않았습니다.');
  click('개인정보처리방침 보기 (외부 브라우저)');
  expect(open).toHaveBeenCalledExactlyOnceWith();
  expect(api.connect).not.toHaveBeenCalled();
  open.mockRejectedValueOnce(new Error('fixture'));
  click('개인정보처리방침 보기 (외부 브라우저)');
  await screen.findByText('개인정보처리방침을 열지 못했습니다. 공식 홈페이지에서 확인해 주세요.');
});
