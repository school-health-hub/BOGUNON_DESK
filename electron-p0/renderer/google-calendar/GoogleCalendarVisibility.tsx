import { useWidgetSession } from '../../../src/dashboard/WidgetSessionContext';
import { googleDashboardRange } from './dashboard-projection';
import { useGoogleCalendarRead, useGoogleCalendarSourceAvailable } from './GoogleCalendarReadProvider';

export function GoogleCalendarVisibility() {
  return useGoogleCalendarSourceAvailable() ? <CalendarChoices/> : null;
}

function CalendarChoices() {
  const { now } = useWidgetSession();
  const calendar = useGoogleCalendarRead(googleDashboardRange(now));
  if (!calendar.available) return null;
  return <section className="gc-settings-card" aria-label="Google 캘린더 표시">
    <h3>표시할 캘린더</h3>
    <div className="gc-actions">
    <button type="button" disabled={calendar.pending} onClick={() => calendar.refresh?.()}>새로고침</button>
    <button type="button" onClick={() => calendar.calendars.filter(item => calendar.hidden.includes(item.id))
      .forEach(item => calendar.toggle?.(item.id))}>전체 표시</button>
    <button type="button" onClick={() => calendar.calendars.filter(item => !calendar.hidden.includes(item.id))
      .forEach(item => calendar.toggle?.(item.id))}>전체 숨기기</button>
    </div>
    {calendar.loadedAt && <p>마지막 조회 <time dateTime={calendar.loadedAt}>
      {new Date(calendar.loadedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</time></p>}
    {calendar.pending && <p role="status">캘린더를 불러오는 중입니다.</p>}
    {(calendar.failed || calendar.stale) && <p role="alert">{calendar.stale
      ? '마지막 조회 결과를 읽기 전용으로 표시합니다. Google 일정이 최신 상태가 아닐 수 있습니다.'
      : '캘린더를 불러오지 못했습니다.'}</p>}
    {!calendar.pending && !calendar.failed && !calendar.calendars.length && <p>표시할 캘린더가 없습니다.</p>}
    <div className="gc-calendar-list">
    {calendar.calendars.map(item => <label key={item.id}>
      <input type="checkbox" checked={!calendar.hidden.includes(item.id)}
        onChange={() => calendar.toggle?.(item.id)}/>
      {item.color && /^#[0-9a-f]{6}$/i.test(item.color) &&
        <span aria-hidden="true" style={{ color: item.color }}>● </span>}
      <span>{item.title}{item.accessRole === 'reader' ? ' · 읽기 전용' : ''}</span>
    </label>)}
    </div>
  </section>;
}
