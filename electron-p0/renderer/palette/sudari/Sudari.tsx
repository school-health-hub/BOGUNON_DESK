import {CompactWorkspace} from './CompactWorkspace';
import {useUpdateWorkGuard} from '../../../../src/components/workspace/UpdateWorkGuard';
import {SkillPanel} from '../../skills/SkillPanel';
import {SurfaceDialog} from '../../SurfaceDialog';
import type {SkillId} from '../../../skill-protocol';
import {SkillDialog} from '../../skills/SkillPanel';
import { createPortal } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { CalendarDays, ClipboardPlus, ListTodo, BellOff, EyeOff, Settings2, RefreshCw, Power, PanelsTopLeft } from 'lucide-react';
import type { SudariClaim, SudariPreferences } from '../../../sudari-protocol';
import { useWidgetSession } from '../../../../src/dashboard/WidgetSessionContext';
import { useWorkspaceData } from '../../adapters/workspace';
import { useLocalWorkspace } from '../../local-tasks/LocalWorkspaceProvider';
import { koreaTime, planSudari, type SudariSnapshot, type SudariNotice, type SudariPose } from './rules';
import { placeSudari, placeSudariPanel, placeCompactSudariPanel } from './placement';
import './sudari.css';

type Status = { version: string | null; suppressed: boolean };
type Bridge = {
  read(): Promise<SudariPreferences>;
  save(preferences: SudariPreferences): Promise<SudariPreferences>;
  claim(keys: readonly string[]): Promise<SudariClaim>;
  status(): Promise<Status>;
  onStatusChanged(listener: () => void): () => void;
  action(action: 'updates' | 'quit' | 'capture'): Promise<void>;
};
declare global { interface Window { readonly electronSudari?: Bridge } }

const sprites = import.meta.glob('./assets/*.png', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const art: Record<SudariPose, readonly [number, number, number]> = {
  idle: [644, 110, 1159], greeting: [627, 122, 1167], reminder: [627, 121, 1167],
  urgent: [628, 122, 1169], focus: [627, 120, 1169], success: [628, 123, 1168],
  'all-done': [627, 123, 1169], goodbye: [627, 120, 1168], update: [627, 122, 1167],
};
type Point = { x: number; y: number };
type View = { width: number; height: number };
type Props = {
  blocked: boolean;
  controls: HTMLDivElement | null;
  view: View;
  openTasks(): Promise<void>;
  openCalendar(): Promise<void>;
  openDesk(): Promise<void>;
};

function useOccupied() {
  const [occupied, setOccupied] = useState<DOMRect[]>([]);
  useLayoutEffect(() => {
    let frame = 0;
    const selector = '[data-widget-type], .palette-dock-region, .palette-edit-controls, .palette-empty, .palette-toolbox, .compact-school-launcher, .compact-school-launcher__popup';
    const resize = new ResizeObserver(() => schedule());
    const observed = new Set<Element>();
    function schedule() {
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        const elements = Array.from(document.querySelectorAll(selector));
        for (const element of observed) if (!element.isConnected) { resize.unobserve(element); observed.delete(element); }
        for (const element of elements) if (!observed.has(element)) { resize.observe(element); observed.add(element); }
        const rects = elements.map(element => element.getBoundingClientRect()).filter(rect => rect.width > 0 && rect.height > 0);
        setOccupied(old => old.length === rects.length && old.every((rect, i) => {
          const next = rects[i];
          return rect.x === next.x && rect.y === next.y && rect.width === next.width && rect.height === next.height;
        }) ? old : rects);
      });
    }
    const changes = new MutationObserver(records => {
      if (records.some(record => !(record.target instanceof Element && record.target.closest('[data-sudari]')))) schedule();
    });
    const root = document.querySelector('.desktop-palette');
    if (root) changes.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    window.addEventListener('resize', schedule);
    schedule();
    return () => { cancelAnimationFrame(frame); changes.disconnect(); resize.disconnect(); window.removeEventListener('resize', schedule); };
  }, []);
  return occupied;
}

async function hashKey(value: string) {
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(raw), part => part.toString(16).padStart(2, '0')).join('');
}

function useNotice(api: Bridge, preferences: SudariPreferences, blocked: boolean) {
  const { now } = useWidgetSession();
  const local = useLocalWorkspace();
  const { state } = useWorkspaceData();
  const [status, setStatus] = useState<Status>({ version: null, suppressed: true });
  const [visible, setVisible] = useState(() => !document.hidden && !document.fullscreenElement);
  const [notice, setNotice] = useState<SudariNotice | null>(null);
  const [retry, setRetry] = useState(0);
  const previous = useRef<{ day: string; snapshot: SudariSnapshot } | null>(null);
  const completion = useRef<SudariNotice | null>(null);
  const processed = useRef(new Set<string>());
  const pending = useRef(false);
  const held = useRef(false);
  const { day } = koreaTime(now);
  const notificationsEnabled = !status.suppressed && visible && preferences.pausedUntil <= now.getTime();
  const allowed = !blocked && notificationsEnabled;
  const ready = local.document && !local.recovered && !local.error && state.status === 'ready';
  const plan = ready && local.document && state.status === 'ready'
    ? planSudari(now, local.document.tasks, state.data, previous.current?.day === day ? previous.current.snapshot : undefined, status.version ?? undefined)
    : null;
  const nextCompletion = plan?.notices.find(item => item.pose === 'success' || item.pose === 'all-done');
  const queue = (plan?.notices ?? []).filter(item => item.pose !== 'success' && item.pose !== 'all-done');
  const pendingCompletion = completion.current;
  const completionCandidate = nextCompletion ?? (pendingCompletion && plan &&
    pendingCompletion.keys.every(key => plan.today.get(key.slice('completed:'.length, -11)) === true)
      ? pendingCompletion : null);
  if (completionCandidate) queue.push(completionCandidate);
  const signature = JSON.stringify(queue.sort((a, b) => b.priority - a.priority));

  useEffect(() => {
    let active = true;
    const refresh = () => { void api.status().then(value => { if (active) setStatus(value); }).catch(() => {}); };
    const visibility = () => { setVisible(!document.hidden && !document.fullscreenElement); refresh(); };
    const resume = () => {
      if (held.current) { held.current = false; setRetry(value => value + 1); }
      refresh();
    };
    const dispose = api.onStatusChanged(resume);
    window.addEventListener('focus', resume);
    document.addEventListener('pointerdown', resume);
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('fullscreenchange', visibility);
    refresh();
    return () => {
      active = false; dispose();
      window.removeEventListener('focus', resume);
      document.removeEventListener('pointerdown', resume);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('fullscreenchange', visibility);
    };
  }, [api]);

  useEffect(() => {
    if (previous.current?.day !== day) {
      completion.current = null;
      processed.current.clear();
    }
    if (plan) previous.current = { day, snapshot: { today: plan.today } };
    if (plan) completion.current = notificationsEnabled ? completionCandidate : null;
    if (!notificationsEnabled) completion.current = null;
    if (!allowed) setNotice(null);
  });

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(current => current === notice ? null : current), notice.seconds * 1000);
    return () => clearTimeout(timeout);
  }, [notice]);

  const current = useRef({ signature, allowed });
  current.current = { signature, allowed };
  useEffect(() => {
    if (!allowed || pending.current || held.current) return;
    const candidates: SudariNotice[] = JSON.parse(signature);
    const next = candidates.find(item => (!notice || item.priority > notice.priority) && item.keys.some(key => !processed.current.has(key)));
    if (!next) return;
    pending.current = true;
    const keys = next.keys.filter(key => !processed.current.has(key));
    // One persisted claim per group. Candidate text only comes from the fixed templates.
    void Promise.all(keys.map(hashKey)).then(digests => api.claim(digests)).then(claimed => {
      if (!current.current.allowed) return;
      if (claimed === 'suppressed') { held.current = true; setNotice(null); return; }
      for (const key of next.keys) processed.current.add(key);
      if (completion.current?.keys.some(key => next.keys.includes(key))) completion.current = null;
      const latest: SudariNotice[] = JSON.parse(current.current.signature);
      if (claimed === 'shown' && latest.some(item => next.keys.some(key => item.keys.includes(key)))) setNotice(next);
    }).catch(() => {
      for (const key of next.keys) processed.current.add(key);
    }).finally(() => { pending.current = false; setRetry(value => value + 1); });
  }, [signature, allowed, notice, retry, api]);
  return allowed ? notice : null;
}

function ActiveSudari({ api, preferences, blocked, view, position, occupied, menu, settings, drag, input, onInput, openMenu, perform, save, onDrag, onSettings, close, openTasks, openCalendar, openDesk }: Props & {
  api: Bridge; preferences: SudariPreferences; position: Point; occupied: DOMRect[]; menu: boolean; settings: boolean; drag: Point | null;
  openMenu(): void; perform(action: () => Promise<void>): void; save(value: SudariPreferences): void;
  input:string; onInput(value:string):void;
  onDrag(point: Point | null): void; onSettings(): void; close(): void;
}) {
  const [more,setMore]=useState(false),[details,setDetails]=useState<'all'|'history'|null>(null);
  const notice = useNotice(api, preferences, blocked || menu || settings || drag !== null);
  const pose = notice?.pose ?? 'idle', [center, top, foot] = art[pose];
  const h = Math.min(preferences.height, Math.max(24, view.height - 30), Math.max(24, view.width - 30));
  const w = h * .94, scale = h / (foot - top);
  const point = position;
  const obstacles = [...occupied, { ...point, width: w, height: h }];
  const capture = useRef<{ pointer: number; x: number; y: number; origin: Point; moved: boolean } | null>(null);
  const button = useRef<HTMLButtonElement>(null), panel = useRef<HTMLElement>(null);
  const skipClick = useRef(false);
  const panelPlacement=menu&&!more?placeCompactSudariPanel(view,{...point,width:w,height:h},occupied):placeSudariPanel(view,{...point,width:w,height:h},occupied,settings?300:365);
  useEffect(()=>{if(!menu)setMore(false);},[menu]);
  const menuWidth = Math.min(260, view.width - 16);
  const bubblePosition = placeSudari(view, { width: menuWidth, height: 78 },
    { x: point.x + w / 2 - menuWidth / 2, y: point.y - 86 }, obstacles);


  useEffect(() => {
    if ((!menu && !settings) || details) return;
    (panel.current?.querySelector<HTMLTextAreaElement>('textarea')??panel.current?.querySelector<HTMLButtonElement>('button'))?.focus();
    const outside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !button.current?.contains(event.target)) close();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); button.current?.focus(); }
      if (!menu || event.target instanceof HTMLTextAreaElement || !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
      const items = Array.from(panel.current?.querySelectorAll('button') ?? []);
      if (!items.length) return;
      event.preventDefault();
      const current = items.indexOf(document.activeElement as HTMLButtonElement);
      const target = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
        (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[target]?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key); };
  }, [menu, settings, close, details]);

  const endDrag = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const current = capture.current;
    if (!current || current.pointer !== event.pointerId) return;
    capture.current = null;
    if (current.moved) {
      skipClick.current = !cancelled;
      if (!cancelled) save({ ...preferences, position: {
        x: Math.max(0, Math.min(1, point.x / Math.max(1, view.width - w))),
        y: Math.max(0, Math.min(1, point.y / Math.max(1, view.height - h))),
      } });
    }
    onDrag(null);
  };

  const menuItems = [
    ...(window.electronSkills?([['sudari.write','글쓰기 도와줘'],['sudari.document-review','공문 로컬 핵심정리'],['sudari.official-summary','공문 요약'],['sudari.official-tasks','공문 업무 추출 · 지원 대기'],['sudari.official-draft','기안문 작성'],['sudari.family-letter','안내문·가정통신문 작성']] as const).map(([id,label])=>[ClipboardPlus,label,()=>perform(async()=>{window.dispatchEvent(new CustomEvent('sudari-skill-open',{detail:id}));})] as const):[]),
    ...(window.electronSkills?[[ListTodo, '오늘의 업무 조회', () => perform(async()=>{window.dispatchEvent(new CustomEvent('sudari-skill-open',{detail:'sudari.today'}));})],[ClipboardPlus, '업무 등록 도움', () => perform(async()=>{window.dispatchEvent(new CustomEvent('sudari-skill-open',{detail:'sudari.task-draft'}));})]] as const:[]),
    [ListTodo, '오늘의 보건업무', () => perform(openTasks)],
    [CalendarDays, '통합 캘린더', () => perform(openCalendar)],
    [ClipboardPlus, '공문 캡처로 업무 생성', () => perform(() => api.action('capture'))],
    [PanelsTopLeft, 'BOGUNON DESK 열기', () => perform(openDesk)],
    [BellOff, '알림 잠시 끄기', onSettings],
    [EyeOff, '수다리 잠시 숨기기', () => { close(); save({ ...preferences, hidden: true }); }],
    [Settings2, '환경설정', onSettings],
    [RefreshCw, '업데이트 확인', () => perform(() => api.action('updates'))],
    [Power, '프로그램 종료', () => perform(() => api.action('quit'))],
  ] as const;

  const openSkill=(id:SkillId)=>perform(async()=>{window.dispatchEvent(new CustomEvent('sudari-skill-open',{detail:id}));});
  if (blocked) return null;
  return <div data-sudari className="sudari">
    <button type="button" ref={button} className="sudari-character" data-palette-interactive aria-label="수다리 메뉴"
      aria-expanded={menu} onClick={() => { if (skipClick.current) { skipClick.current = false; return; } openMenu(); }}
      style={{ left: point.x, top: point.y, width: w, height: h }}
      onPointerDown={event => {
        if (event.button !== 0) return;
        skipClick.current = false;
        capture.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, origin: point, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const current = capture.current;
        if (!current || event.pointerId !== current.pointer) return;
        const dx = event.clientX - current.x, dy = event.clientY - current.y;
        if (!current.moved && Math.hypot(dx, dy) < 5) return;
        if (!current.moved) close();
        current.moved = true;
        onDrag({ x: Math.min(Math.max(0, current.origin.x + dx), view.width - w), y: Math.min(Math.max(0, current.origin.y + dy), view.height - h) });
      }}
      onPointerUp={event => endDrag(event)} onPointerCancel={event => endDrag(event, true)} onLostPointerCapture={event => endDrag(event, true)}>
      <img src={sprites[`./assets/${pose}.png`]} alt="" draggable={false}
        style={{ width: 1254 * scale, left: w / 2 - center * scale, top: -top * scale }} />
    </button>
    {notice && bubblePosition && !menu && !settings && !drag && <div className={`sudari-bubble ${notice.pose === 'urgent' ? 'sudari-bubble-urgent' : ''}`}
      role="status" style={{ left: bubblePosition.x, top: bubblePosition.y, width: menuWidth }}>
      <strong>수다리</strong><span>{notice.text}</span>
    </div>}
    {(menu || settings) && panelPlacement && <section ref={panel} data-palette-interactive className={`sudari-panel ${menu&&!more?'sudari-panel-compact':''}`} aria-label={settings ? '수다리 환경설정' : '수다리 클릭 메뉴'}
      style={{ left: panelPlacement.x, top: panelPlacement.y, width: panelPlacement.width, maxHeight: panelPlacement.height, ...(menu&&!more?{height:panelPlacement.height}:{}) }}>
      {menu&&!more?<CompactWorkspace input={input} onInput={onInput} onSkill={openSkill} onAll={()=>setDetails('all')} onHistory={()=>setDetails('history')} onSettings={onSettings} onMore={()=>setMore(true)} onClose={close} onCalendar={()=>perform(openCalendar)} onTasks={()=>perform(openTasks)}/>:menu ? <><button onClick={()=>setMore(false)}>← 업무 비서</button><header>SUDARI <span>수다리</span></header>{menuItems.map(([Icon, label, action]) =>
        <button type="button" key={label} onClick={action}><Icon size={16} aria-hidden="true"/>{label}</button>)}</> :
        <SudariControls preferences={preferences} save={save} close={close}/>}
    </section>}
    {details&&<SurfaceDialog title={details==='history'?'수다리 실행 기록':'수다리 전체 업무'} onClose={()=>setDetails(null)}><SkillPanel historyOnly={details==='history'}/></SurfaceDialog>}
  </div>;
}

function SudariControls({ preferences, save, close }: { preferences: SudariPreferences; save(value: SudariPreferences): void; close(): void }) {
  const [height, setHeight] = useState(preferences.height);
  const paused = preferences.pausedUntil > Date.now();
  return <>
    <header>수다리 환경설정 <button type="button" onClick={close} aria-label="수다리 환경설정 닫기">×</button></header>
    <label><input type="checkbox" checked={preferences.enabled} onChange={e => save({ ...preferences, enabled: e.target.checked, hidden: false })}/> 수다리 사용</label>
    <label>캐릭터 크기 <output>기본의 {Math.round(height / 160 * 100)}%</output><input type="range" aria-label="캐릭터 높이" aria-valuetext={`기본 크기의 ${Math.round(height / 160 * 100)}퍼센트`} min="100" max="240" step="1" value={height} onChange={e => setHeight(Number(e.target.value))}/></label>
    <button type="button" onClick={() => save({ ...preferences, height })}>크기 저장</button>
    <button type="button" onClick={() => save({ ...preferences, position: null })}>기본 위치로 복원</button>
    <strong>알림 잠시 끄기{paused ? ' · 일시 중지 중' : ''}</strong>
    <div className="sudari-pause">
      {([['30분', 30], ['1시간', 60], ['오늘 하루', 0]] as const).map(([label, minutes]) => <button type="button" key={label}
        onClick={() => save({ ...preferences, pausedUntil: minutes ? Date.now() + minutes * 60000 : koreaTime(new Date()).midnight })}>{label}</button>)}
    </div>
    {paused && <button type="button" onClick={() => save({ ...preferences, pausedUntil: 0 })}>알림 다시 켜기</button>}
  </>;
}

export function Sudari(props: Props) {
  const [input,setInput]=useState('');
  useUpdateWorkGuard('수다리 업무 찾기',!!input.trim());
  const api = window.electronSudari;
  const [preferences, setPreferences] = useState<SudariPreferences | null>(null);
  const [skill,setSkill]=useState<SkillId|null>(null);
  useEffect(()=>{const open=(e:Event)=>{const id=(e as CustomEvent).detail;if(['sudari.today','sudari.task-draft','sudari.document-review','sudari.official-summary','sudari.official-tasks','sudari.official-draft','sudari.family-letter','sudari.write'].includes(id))setSkill(id);};window.addEventListener('sudari-skill-open',open);return()=>window.removeEventListener('sudari-skill-open',open);},[]);
  const [panel, setPanel] = useState<'menu' | 'settings' | null>(null);
  const [drag, setDrag] = useState<Point | null>(null);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const occupied = useOccupied();
  const savingRef = useRef(false);
  const close = useRef(() => setPanel(null)).current;
  useEffect(() => {
    let active = true;
    void api?.read().then(value => { if (active) setPreferences(value); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [api]);
  useEffect(() => { if (props.blocked) { setPanel(null); setDrag(null); } }, [props.blocked]);
  if (!api) return null;
  if (!preferences) return error ? <span role="status">수다리 설정을 불러오지 못했습니다.</span> : null;
  const save = (value: SudariPreferences) => {
    if (savingRef.current) return;
    savingRef.current = true; setSaving(true); setError(false);
    void api.save(value).then(setPreferences).catch(() => setError(true)).finally(() => {
      savingRef.current = false; setSaving(false);
    });
  };
  const perform = (action: () => Promise<void>) => {
    close(); setError(false); void action().catch(() => setError(true));
  };
  const { view } = props;
  const h = Math.min(preferences.height, Math.max(24, view.height - 30), Math.max(24, view.width - 30));
  const size = { width: h * .94, height: h };
  const anchor = preferences.position ? {
    x: preferences.position.x * (view.width - size.width), y: preferences.position.y * (view.height - size.height),
  } : { x: view.width - size.width - 22, y: view.height - size.height - 22 };
  const position = placeSudari(view, size, drag ?? anchor, occupied);
  const active = preferences.enabled && !preferences.hidden;
  return <>
    {props.controls && !props.blocked && createPortal(<><button type="button" className="sudari-restore" disabled={saving} onClick={() => {
      if (preferences.hidden) save({ ...preferences, hidden: false });
      else setPanel(panel === 'settings' ? null : 'settings');
    }}>{preferences.hidden ? '수다리 다시 표시' : '수다리 설정'}</button>
    {error && <span role="status">수다리 설정을 저장하거나 기능을 열지 못했습니다.</span>}</>, props.controls)}
    {skill&&!props.blocked&&<SkillDialog initial={skill} onClose={()=>setSkill(null)}/>}
    {active && <ActiveSudari {...props} api={api} preferences={preferences} position={position ?? { x: 0, y: 0 }} blocked={props.blocked || !position} occupied={occupied} menu={panel === 'menu'}
      input={input} onInput={setInput} settings={panel === 'settings'} drag={drag} onDrag={setDrag} openMenu={() => setPanel(panel === 'menu' ? null : 'menu')}
      perform={perform} save={save} onSettings={() => setPanel('settings')} close={close}/>}
    {(!active || !position) && !props.blocked && panel === 'settings' && <section className="sudari-panel sudari-panel-fallback" data-palette-interactive data-sudari
        aria-label="수다리 환경설정"><SudariControls preferences={preferences} save={save} close={close}/></section>}
  </>;
}
