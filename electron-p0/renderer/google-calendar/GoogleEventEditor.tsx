import { useEffect, useRef, useState } from 'react';
import { useWorkConfirmation } from '../WorkConfirmation';
import type { GoogleCalendar, GoogleEvent } from './read-model';
import { submitGoogleWrite } from './write-model';
import type { GoogleDraft, GoogleWriteCommand } from './write-model';

const draftOf = (event: GoogleEvent): GoogleDraft => ({ title: event.title, description: event.description ?? '',
  location: event.location ?? '', ...event.timing, colorId: event.colorId });

export function GoogleEventEditor({ event, calendars, readOnly, onChange, onDraftState }: Readonly<{
  event: GoogleEvent; calendars: readonly GoogleCalendar[]; readOnly: boolean; onChange(): void;
  onDraftState?: (state: {dirty:boolean;busy:boolean}) => void;
}>) {
  const confirm = useWorkConfirmation();
  const [draft, setDraft] = useState(() => draftOf(event));
  const [target, setTarget] = useState(event);
  const [scope, setScope] = useState<'instance' | 'series'>('instance');
  const [destination, setDestination] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const dirty=JSON.stringify(draft)!==JSON.stringify(draftOf(target))||destination!=='';
  useEffect(()=>{onDraftState?.({dirty,busy:pending});},[onDraftState,dirty,pending]);
  useEffect(()=>()=>onDraftState?.({dirty:false,busy:false}),[onDraftState]);
  const calendar = calendars.find(item => item.id === event.calendarId);
  const blocked = readOnly || !calendar || calendar.accessRole === 'reader' || event.writeRestricted ||
    target.writeRestricted || !target.etag;
  const update = (patch: Partial<GoogleDraft>) => setDraft(value => ({ ...value, ...patch }));
  async function selectScope(next: 'instance' | 'series') {
    if (locked.current) return;
    locked.current = true; setPending(true);
    try {
      const id = next === 'series' ? event.recurringEventId : event.eventId;
      const api = window.electronGoogleCalendarRead;
      if (!id || !api) throw new Error('일정 상세를 다시 불러오지 못했습니다.');
      const reply = await api.event(event.calendarId, id);
      if (reply.accountId !== event.accountId || !reply.data) throw new Error('계정 또는 일정이 변경되었습니다.');
      if (live.current) { setTarget(reply.data); setDraft(draftOf(reply.data)); setScope(next); setMessage(''); }
    } catch (error) { if (live.current) setMessage(error instanceof Error ? error.message : '조회 실패'); }
    finally { locked.current = false; if (live.current) setPending(false); }
  }
  async function write(action: 'patch' | 'delete' | 'move') {
    if (blocked || locked.current || !target.etag) return;
    locked.current = true; setPending(true); setMessage('');
    try {
      if (action === 'delete' && !await confirm({ title: 'Google 일정 삭제',
        message: `'${target.title}' · ${scope === 'series' ? '전체 반복 일정' : '선택한 일정'}을 삭제할까요?`,
        action: '일정 삭제', danger: true })) return;
      if (!live.current) return;
      const base = { accountId: event.accountId, calendarId: event.calendarId, eventId: event.eventId,
        etag: target.etag, scope };
      const command: GoogleWriteCommand = action === 'patch' ? { ...base, action, draft } :
        action === 'move' ? { ...base, action, destinationCalendarId: destination } : { ...base, action };
      await submitGoogleWrite(command);
      if (live.current) onChange();
    } catch (error) { if (live.current) setMessage(error instanceof Error ? error.message : '변경 실패'); }
    finally { locked.current = false; if (live.current) setPending(false); }
  }
  return <form onSubmit={event => { event.preventDefault(); void write('patch'); }}>
    <h2>{event.title} · Google</h2>
    {blocked && <p role="status">{event.writeRestricted || target.writeRestricted
      ? '참석자, 주최자 또는 일정 유형 제한으로 변경할 수 없습니다.' : '읽기 전용 일정입니다.'}</p>}
    {message && <p role="alert">{message}</p>}
    {pending && <p role="status">Google 일정 요청 중</p>}
    <fieldset disabled={!!blocked || pending}>
      <legend>{calendar?.title ?? 'Google 캘린더'} 일정 정보</legend>
      {event.recurringEventId && <label>반복 변경 범위 <select value={scope}
        onChange={e => void selectScope(e.target.value === 'series' ? 'series' : 'instance')}>
        <option value="instance">이번 일정만</option><option value="series">전체 반복 일정</option>
      </select></label>}
      {scope === 'series' && <p>전체 반복 일정의 날짜와 시각은 이 화면에서 변경할 수 없습니다.</p>}
      <label>제목<input required value={draft.title} onChange={e => update({ title: e.target.value })}/></label>
      <label>시작<input required type={draft.allDay ? 'date' : 'text'} readOnly={scope === 'series'} value={draft.start}
        onChange={e => update({ start: e.target.value })}/></label>
      <label>종료{draft.allDay ? ' (미포함)' : ''}<input required type={draft.allDay ? 'date' : 'text'}
        readOnly={scope === 'series'} value={draft.endExclusive}
        onChange={e => update({ endExclusive: e.target.value })}/></label>
      <label>장소<input value={draft.location} onChange={e => update({ location: e.target.value })}/></label>
      <label>설명<textarea value={draft.description} onChange={e => update({ description: e.target.value })}/></label>
      <label>색상<select value={draft.colorId ?? ''} onChange={e => update({ colorId: e.target.value })}>
        <option value="">기존 색상 유지</option>
        {Array.from({ length: 11 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label>
      <div className="lc-actions">
        <button type="submit" className="rose-primary">Google 일정 저장</button>
        <button type="button" onClick={() => void write('delete')}>Google 일정 삭제</button>
      </div>
      {event.movable && <><label>이동할 캘린더<select value={destination} onChange={e => setDestination(e.target.value)}>
        <option value="">선택</option>{calendars.filter(item => item.id !== event.calendarId && item.accessRole !== 'reader')
          .map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <button type="button" disabled={!destination} onClick={() => void write('move')}>캘린더 이동</button></>}
    </fieldset>
  </form>;
}
