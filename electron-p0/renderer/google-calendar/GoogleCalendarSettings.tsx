import { useEffect, useRef, useState } from 'react';
import { useGoogleCalendarRuntime } from './GoogleCalendarRuntime';
import { GoogleCalendarVisibility } from './GoogleCalendarVisibility';
import './google-calendar.css';
import type { GoogleCalendarBridge, GoogleCalendarStatus } from '../../google-calendar-protocol';

declare global {
  interface Window {
    readonly electronGoogleCalendar?: GoogleCalendarBridge;
    readonly electronGoogleCalendarPrivacy?: Readonly<{ open: () => Promise<void> }>;
  }
}

const labels: Record<GoogleCalendarStatus['phase'], string> = {
  unavailable: '연결할 수 없음', disconnected: '연결되지 않음', connecting: '브라우저에서 로그인 진행 중',
  connected: '연결됨', refreshing: '인증을 갱신하는 중', 'reauth-required': '다시 연결해야 함',
  disconnecting: '연결 해제 중', error: '연결 오류',
};
const messages: Record<NonNullable<GoogleCalendarStatus['reason']>, string> = {
  config: 'Google 연결 설정이 아직 준비되지 않았습니다.',
  storage: '보안 저장소를 사용할 수 없거나 인증정보를 저장하지 못했습니다.',
  cancelled: '계정 연결을 취소했습니다.',
  denied: 'Google 계정의 접근 권한이 거부되었습니다.',
  timeout: '로그인 시간이 초과되었습니다. 다시 시도해 주세요.',
  oauth: '인증을 완료하지 못했습니다. 다시 시도해 주세요.',
  expired: 'Google 인증이 만료되었거나 철회되었습니다.',
  'client-changed': 'Google 연결 구성이 변경되었습니다. 계정을 다시 연결해 주세요.',
  revoked: 'Google 인증이 철회되었습니다. 다시 연결해 주세요.',
  revocation: '이 PC의 인증정보와 일정 캐시를 삭제했습니다. Google 계정에서 접근 권한을 직접 철회해 주세요.',
  removal: '이 PC의 인증정보 또는 일정 캐시 삭제를 완료하지 못했습니다. 연결 해제를 다시 시도해 주세요.',
};

export function GoogleCalendarSettings({ bridge }: Readonly<{ bridge: GoogleCalendarBridge }>) {
  const runtime = useGoogleCalendarRuntime();
  const [standaloneStatus, setStatus] = useState<GoogleCalendarStatus>();
  const status = standaloneStatus ?? runtime?.status;
  const [pending, setPending] = useState<keyof GoogleCalendarBridge>();
  const [failed, setFailed] = useState(false);
  const [privacyFailed, setPrivacyFailed] = useState(false);
  const ticket = useRef(0);
  const currentStatus = useRef<GoogleCalendarStatus | undefined>(undefined);
  const authPending = pending === 'connect' || pending === 'reconnect' || pending === 'switchAccount';
  const apply = (next: GoogleCalendarStatus) => { currentStatus.current = next; setStatus(next); };
  const publish = () => window.dispatchEvent(new Event('google-calendar-session-change'));
  useEffect(() => {
    const request = ++ticket.current;
    void bridge.refreshStatus().then(result => {
      if (ticket.current === request) apply(result);
    }, () => { if (ticket.current === request) setFailed(true); });
    return () => { ticket.current += 1; };
  }, [bridge]);

  // Runtime changes from other account actions remain authoritative when this screen has no operation.
  useEffect(() => {
    if (runtime?.status && !pending) apply(runtime.status);
  }, [runtime?.status, pending]);

  useEffect(() => {
    let closed = false;
    let reading = false;
    async function sync() {
      if (reading) return;
      const request = ticket.current;
      reading = true;
      try {
        const next = await bridge.status();
        if (closed || request !== ticket.current) return;
        const terminalAttempt = (authPending || currentStatus.current?.phase === 'connecting') &&
          next.phase !== 'connecting' && next.phase !== 'refreshing';
        if (terminalAttempt) {
          ticket.current += 1; // Ignore a delayed connect response after authoritative Main status settled.
          setPending(undefined);
        }
        apply(next);
        if (terminalAttempt) publish();
      } catch { if (!closed && request === ticket.current) setFailed(true); }
      finally { reading = false; }
    }
    const focused = () => { void sync(); };
    window.addEventListener('focus', focused);
    const poll = authPending || status?.phase === 'connecting' ? setInterval(focused, 1000) : undefined;
    return () => { closed = true; clearInterval(poll); window.removeEventListener('focus', focused); };
  }, [bridge, authPending, status?.phase]);

  async function run(method: keyof GoogleCalendarBridge) {
    const request = ++ticket.current;
    const before = currentStatus.current ?? runtime?.status;
    setPending(method);
    setFailed(false);
    if (method === 'connect' || method === 'reconnect' || method === 'switchAccount') {
      apply({ phase: 'connecting', reason: null, email: before?.email ?? null });
    }
    try {
      const response = bridge[method]();
      if (method === 'connect' || method === 'reconnect' || method === 'switchAccount') publish();
      const result = await response;
      if (ticket.current === request) { apply(result); publish(); }
    } catch {
      if (ticket.current === request) { if (before) apply(before); setFailed(true); publish(); }
    } finally { if (ticket.current === request) setPending(undefined); }
  }
  const connecting = authPending || status?.phase === 'connecting';
  // Cancel stops only a login attempt; a surviving connected session is not an error or a logout.
  const reason = status?.phase === 'connected' && status.reason === 'cancelled' ? null : status?.reason;
  const unavailable = status?.phase === 'unavailable';
  const connected = status?.phase === 'connected';
  const reauth = status?.phase === 'reauth-required';
  const canRemove = connected || reauth || status?.phase === 'error';
  return <div className="gc-settings">
    <section className="gc-settings-card" aria-labelledby="gc-connection-heading">
    <h2 id="gc-connection-heading">Google Calendar</h2>
    <p>Google 계정 연결은 선택 사항입니다. 캘린더 목록과 일정 접근 권한은 일정 조회·관리 및 연결 복원을 위해 사용합니다. 인증정보와 조회 캐시는 이 PC에서 Windows 보안 저장 기능으로 보호합니다.</p>
    <p>연결 전에 개인정보처리방침에서 Google 데이터의 이용·보관·삭제 방법을 확인해 주세요.</p>
    <div className="gc-actions"><button type="button" disabled={!window.electronGoogleCalendarPrivacy}
      onClick={() => {
        setPrivacyFailed(false);
        void window.electronGoogleCalendarPrivacy?.open().catch(() => setPrivacyFailed(true));
      }}>개인정보처리방침 보기 (외부 브라우저)</button></div>
    {privacyFailed && <p role="alert">개인정보처리방침을 열지 못했습니다. 공식 홈페이지에서 확인해 주세요.</p>}
    <p className="gc-status" role="status">{connecting ? labels.connecting : pending === 'disconnect' ? labels.disconnecting :
      status ? labels[status.phase] : '연결 상태 확인 중'}</p>
    {status?.email && <p>{status.email}</p>}
    {reason && <p>{messages[reason]}</p>}
    {failed && <p role="alert">캘린더 연결 요청을 완료하지 못했습니다.</p>}
    {runtime?.phase === 'loading' && status?.phase === 'connected' && <p role="status">캘린더를 불러오는 중입니다.</p>}
    {runtime?.phase === 'failed' && <div><p role="alert">Google 캘린더를 불러오지 못했습니다.</p>
      <button type="button" onClick={runtime.refresh}>다시 불러오기</button></div>}
    <div className="gc-actions">
    {connecting ? <><button type="button" onClick={() => void run('cancel')}>연결 취소</button><p>로그인 시도만 취소합니다. 기존 계정의 연결 해제와 다릅니다.</p></> : <>
      {!connected && !reauth && <button className="rose-primary" type="button" disabled={!status || unavailable || reason === 'removal' || !!pending}
        onClick={() => void run('connect')}>Google 계정 연결</button>}
      {(connected || reauth) && <button type="button" disabled={!!pending}
        onClick={() => void run('reconnect')}>다시 연결</button>}
      {connected && <button type="button" disabled={!!pending}
        onClick={() => void run('switchAccount')}>계정 변경</button>}
      {canRemove && <button type="button" disabled={!!pending}
        onClick={() => void run('disconnect')}>연결 해제</button>}
    </>}
    </div>
    </section>
    <GoogleCalendarVisibility/>
    <p>선택한 Google 캘린더를 DESK에서 확인하고, 편집 권한이 있는 일정은 추가·수정·삭제할 수 있습니다. DESK 로컬 일정은 Google Calendar로 자동 복제되지 않습니다.</p>
  </div>;
}
