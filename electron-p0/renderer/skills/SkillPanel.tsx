import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {useEffect,useRef,useState} from 'react';
import {ListTodo,ClipboardPlus,FileText} from 'lucide-react';
import type {SkillId,SkillState,SkillRun,SkillReply} from '../../skill-protocol';
import {LocalTaskComposer} from '../local-tasks/LocalTaskComposer';
import {SurfaceDialog} from '../SurfaceDialog';
import {koreaTime} from '../palette/sudari/rules';
import {todayView} from './today';
import './skills.css';
const unwrap=<T,>(v:SkillReply<T>):T=>{if(!v.ok)throw Error(v.error.code);return v.data;};
const safeError=(e:unknown)=>e instanceof Error&&/^(DISABLED|UNAVAILABLE|BUSY|FORBIDDEN|INVALID_INPUT|EXPIRED|CANCELLED|STORAGE_ERROR|INVALID_RESULT)$/.test(e.message)?e.message:'STORAGE_ERROR';
const statusText={succeeded:'완료',failed:'실패',cancelled:'취소'};
export function SkillPanel({initial}:{initial?:SkillId}){
 const api=window.electronSkills;
 const [state,setState]=useState<SkillState|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[run,setRun]=useState<SkillRun|null>(null),[message,setMessage]=useState('');
 const [title,setTitle]=useState(''),[date,setDate]=useState(()=>koreaTime(new Date()).day);
 useUpdateWorkGuard('수다리 업무 등록',run?.result.kind==='composer'||busy);
 const live=useRef(true),epoch=useRef(0),lock=useRef(false),saved=useRef(false),auto=useRef(false);
 const refresh=async()=>{if(api){const v=unwrap(await api.state());if(live.current)setState(v);}};
 useEffect(()=>{live.current=true;void refresh().catch(e=>{if(live.current)setError(safeError(e));});return()=>{live.current=false;epoch.current++;void api?.cancel();};},[api]);
 const execute=async(id:SkillId)=>{
  if(!api||lock.current)return;lock.current=true;const ticket=++epoch.current;setBusy(true);setError('');setMessage('');
  try{
   const grant=unwrap(await api.prepare(id,id==='sudari.task-draft'?{title,date}:{}));
   if(!live.current||ticket!==epoch.current){await api.cancel();return;}
   const next=unwrap(await api.execute(grant.grant));if(live.current&&ticket===epoch.current){saved.current=false;setRun(next);}await refresh();
  }catch(e){if(live.current&&ticket===epoch.current)setError(safeError(e));}
  finally{lock.current=false;if(live.current)setBusy(false);}
 };
 useEffect(()=>{if(initial&&state&&!auto.current){auto.current=true;void execute(initial);}},[state,initial]);
 const finish=async(outcome:'saved'|'cancelled'|'failed',taskId?:string)=>{if(!api||!run)return;try{unwrap(await api.finish(run.runId,outcome,taskId));if(live.current)setMessage(outcome==='saved'?'기존 업무 목록에 등록했습니다.':outcome==='failed'?'저장 실패 · 입력과 기존 업무를 유지합니다.':'등록을 취소했습니다.');}catch(e){if(live.current)setError(safeError(e));}await refresh().catch(e=>{if(live.current)setError(safeError(e));});};
 if(!api)return <p role="status">이 실행 환경에서는 수다리 스킬을 사용할 수 없습니다.</p>;
 const view=run?.result.kind==='today'?todayView(run.result.tasks,run.result.events,new Date()):null;
 return <section className="sudari-skills" aria-label="수다리 스킬 관리">
  <h2>수다리 스킬</h2><p>필요할 때만 실행합니다. AI 사용 안 함 · 외부 전송 없음</p>
  {error&&<p role="alert">사용 불가 또는 실행 오류: {error}. 기존 업무는 유지됩니다.</p>}
  {message&&<p role="status">{message}</p>}
  {!state?<p role="status">스킬 상태를 불러오는 중…</p>:<>
   <div className="skill-list">{state.skills.map(s=>{const Icon=s.icon==='list'?ListTodo:s.icon==='plus'?ClipboardPlus:FileText;const last=state.history.find(h=>h.skillId===s.id);return <article key={s.id} className="skill-card">
    <h3><Icon size={18} aria-hidden="true"/> {s.name}</h3><p>{s.description}</p>
    <p>{s.type==='builtin'?'내장':'외부 도구'} · {s.supported?(s.enabled?'사용 가능':'비활성'):'검증 대기'} · AI 사용 안 함</p>
    <p>권한: {s.permission==='workspace.read'?'기존 업무·일정 읽기':s.permission==='task-draft.open'?'등록 초안 열기 · 저장은 기존 등록창에서 확인':'권한 없음'}</p>
    <p>최근 실행: {last?`${statusText[last.status]}${last.code?' · '+last.code:''}`:'실행 기록 없음'}</p>
    {s.supported?<div className="skill-actions"><label><input type="checkbox" aria-label={`${s.name} 활성화`} checked={s.enabled} disabled={busy||run?.result.kind==='composer'} onChange={e=>{const checked=e.target.checked;lock.current=true;setBusy(true);setState({...state,skills:state.skills.map(row=>row.id===s.id?{...row,enabled:checked}:row)});void api.setEnabled(s.id,checked).then(unwrap).then(setState).catch(e=>{setState(state);setError(safeError(e));}).finally(()=>{lock.current=false;if(live.current)setBusy(false);});}}/> 활성화</label><button type="button" disabled={!s.enabled||busy||run?.result.kind==='composer'} onClick={()=>void execute(s.id)}>{s.id==='sudari.today'?'오늘 업무 확인':'기존 등록창 열기'}</button></div>:<p>Windows 검증 후 연결 가능 · 설치 및 실행 불가</p>}
   </article>;})}</div>
   <fieldset disabled={busy||run?.result.kind==='composer'} className="skill-draft"><legend>업무 등록 초안 (선택)</legend><label>초안 제목<input maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>초안 날짜<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label></fieldset>
   {busy&&<button type="button" onClick={()=>{epoch.current++;void api.cancel();setBusy(false);}}>실행 취소</button>}
   {view&&<section aria-label="오늘의 업무 조회 결과"><h3>오늘의 업무 · {view.day} 한국 날짜</h3><p>오늘 수행 {view.counts.scheduled} · 오늘 마감 {view.counts.due} · 긴급 {view.counts.urgent} · 기한 초과 {view.counts.overdue}</p><p>완료 업무 제외 · 같은 업무는 한 번만 표시 · 연결된 온라인 일정은 기존 통합 캘린더에서 확인하세요.</p>{view.rows.length?<ul>{view.rows.map(t=><li key={t.id}>{t.title}</li>)}</ul>:<p>처리할 업무가 없습니다.</p>}<h4>이 PC의 오늘 일정</h4>{view.calendar.length?<ul>{view.calendar.map(e=><li key={e.id}>{e.title}</li>)}</ul>:<p>추가 일정이 없습니다.</p>}</section>}
   <details><summary>실행 기록 ({state.history.length})</summary><ul>{state.history.map((h,i)=><li key={i}>{h.skillId} · {new Date(h.startedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})} · {statusText[h.status]} · {h.durationMs}ms {h.code??''}</li>)}</ul></details>
  </>}
  {run?.result.kind==='composer'&&<LocalTaskComposer key={run.runId} date={run.result.input.date} title={run.result.input.title} beforeSave={async()=>{unwrap(await api.check(run.runId));}} onSaved={id=>{saved.current=true;void finish('saved',id);}} onSaveError={()=>{void finish('failed');}} onClose={()=>{if(!saved.current)void finish('cancelled');setRun(null);}}/>}
 </section>;
}
export function SkillDialog({initial,onClose}:{initial:SkillId;onClose:()=>void}){return <SurfaceDialog title="수다리 업무 도움" onClose={onClose}><SkillPanel initial={initial}/></SurfaceDialog>;}
