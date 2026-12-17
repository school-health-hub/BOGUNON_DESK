import {OperationReview} from './OperationReview';
import {useWorkConfirmation} from '../WorkConfirmation';
import {DocumentReview} from './DocumentReview';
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
export function SkillPanel({initial,onDirtyChange,historyOnly=false}:{initial?:SkillId;onDirtyChange?:(dirty:boolean)=>void;historyOnly?:boolean}){
 const api=window.electronSkills;
 const [state,setState]=useState<SkillState|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[run,setRun]=useState<SkillRun|null>(null),[message,setMessage]=useState('');
 const [dialog,setDialog]=useState<SkillId|null>(null);
 const [documentOpen,setDocumentOpen]=useState(false),[writing,setWriting]=useState<string|null>(null);
 const [title,setTitle]=useState(''),[date,setDate]=useState(()=>koreaTime(new Date()).day);
 useUpdateWorkGuard('수다리 업무 등록',run?.result.kind==='composer'||busy);
 const live=useRef(true),epoch=useRef(0),lock=useRef(false),saved=useRef(false),auto=useRef(false);
 const refresh=async()=>{if(api){const v=unwrap(await api.state());if(live.current)setState(v);}};
 useEffect(()=>{live.current=true;void refresh().catch(e=>{if(live.current)setError(safeError(e));});return()=>{live.current=false;epoch.current++;if(initial)void api?.cancel();};},[api]);
 const execute=async(id:SkillId,draftTitle=title)=>{
  if(!api||lock.current)return;lock.current=true;const ticket=++epoch.current;setBusy(true);setError('');setMessage('');setWriting(null);
  try{
   const grant=unwrap(await api.prepare(id,id==='sudari.task-draft'?{title:draftTitle,date}:{}));
   if(!live.current||ticket!==epoch.current){await api.cancel();return;}
   const next=unwrap(await api.execute(grant.grant));if(live.current&&ticket===epoch.current){saved.current=false;setRun(next);if(next.result.kind==='document-review')setDocumentOpen(true);}
   if(next.result.kind==='operation'&&next.result.operation==='assist.text'){const ops=window.electronSkillOperations;if(!ops)throw Error('UNAVAILABLE');const result=await ops.open(next.runId);if(!result.ok)throw Error('CANCELLED');if(live.current&&ticket===epoch.current){setWriting(result.data?.kind==='text'?result.data.value.text:null);setMessage(result.data?'작성 결과를 검토하세요. 저장·발송은 별도입니다.':'작성을 취소했습니다. 기존 업무는 유지됩니다.');}}await refresh();
  }catch(e){if(live.current&&ticket===epoch.current)setError(safeError(e));}
  finally{lock.current=false;if(live.current)setBusy(false);}
 };
 useEffect(()=>{if(initial&&state&&state.skills.find(s=>s.id===initial)?.supported&&!auto.current){auto.current=true;void execute(initial);}},[state,initial]);
 const finish=async(outcome:'saved'|'cancelled'|'failed',taskId?:string)=>{if(!api||!run)return;try{unwrap(await api.finish(run.runId,outcome,taskId));if(live.current)setMessage(outcome==='saved'?'기존 업무 목록에 등록했습니다.':outcome==='failed'?'저장 실패 · 입력과 기존 업무를 유지합니다.':'등록을 취소했습니다.');}catch(e){if(live.current)setError(safeError(e));}await refresh().catch(e=>{if(live.current)setError(safeError(e));});};
 if(!api)return <p role="status">이 실행 환경에서는 수다리 스킬을 사용할 수 없습니다.</p>;
 // Keep disabled but supported skills available for re-enabling. Preserve stored history.
 const visibleSkills=state?.skills.filter(s=>s.supported&&s.id!=='sudari.ieumoffice')??[];
 const history=state?.history.filter(h=>visibleSkills.some(s=>s.id===h.skillId))??[];
 const view=run?.result.kind==='today'?todayView(run.result.tasks,run.result.events,new Date()):null;
 return <section className="sudari-skills" aria-label="수다리 스킬 관리">
  <h2>{historyOnly?'최근 실행':initial?'수다리 업무 실행':'수다리 스킬'}</h2><p>필요할 때만 실행합니다. AI 작성은 별도 창에서 직접 입력 · 지원 범위는 기능별로 안내합니다.</p>
  {error&&<p role="alert">사용 불가 또는 실행 오류: {error}. 기존 업무는 유지됩니다.</p>}
  {message&&<p role="status">{message}</p>}
  {!state?<p role="status">스킬 상태를 불러오는 중…</p>:<>
   {!historyOnly&&<div className="skill-list">{visibleSkills.filter(s=>!initial||s.id===initial).map(s=>{const Icon=s.icon==='list'?ListTodo:s.icon==='plus'?ClipboardPlus:FileText;const last=state.history.find(h=>h.skillId===s.id);return <article key={s.id} className="skill-card">
    <h3><Icon size={18} aria-hidden="true"/> {s.name}</h3><p>{s.description}</p>
    <p>{s.type==='builtin'?'내장':'외부 도구'} · {s.supported?(s.enabled?'사용 가능':'비활성'):(s.aiRequired?'지원 대기':'검증 대기')} · {s.aiRequired?'외부 AI 사용 · 작성·전송 정책 적용':'AI 사용 안 함'}</p>
    <p>권한: {s.permission==='workspace.read'?'기존 업무·일정 읽기':s.permission==='task-draft.open'?'등록 초안 열기 · 저장은 기존 등록창에서 확인':s.permission==='document-review.open'?'로컬 문서 검토 열기':s.permission==='ai-operation.open'?'작성·검토 화면 열기 · 전송은 별도 안전 검사':'권한 없음'}</p>
    <p>최근 실행: {last?`${statusText[last.status]}${last.code?' · '+last.code:''}`:'실행 기록 없음'}</p>
    {s.supported?<div className="skill-actions"><label><input type="checkbox" aria-label={`${s.name} 활성화`} checked={s.enabled} disabled={busy||run?.result.kind==='composer'} onChange={e=>{const checked=e.target.checked;lock.current=true;setBusy(true);setState({...state,skills:state.skills.map(row=>row.id===s.id?{...row,enabled:checked}:row)});void api.setEnabled(s.id,checked).then(unwrap).then(setState).catch(e=>{setState(state);setError(safeError(e));}).finally(()=>{lock.current=false;if(live.current)setBusy(false);});}}/> 활성화</label><button type="button" disabled={!s.enabled||busy||run?.result.kind==='composer'} onClick={()=>{if(initial)void execute(s.id);else setDialog(s.id);}}>{s.id==='sudari.today'?'오늘 업무 확인':s.id==='sudari.document-review'?'공문 로컬 검토 열기':s.aiRequired?'작성·검토 시작':'기존 등록창 열기'}</button></div>:<p>{s.aiRequired?'지원 대기 · 개인정보 제거를 확인할 수 없어 전송이 차단됩니다. 검증 후 제공됩니다.':'Windows 검증 후 연결 가능 · 설치 및 실행 불가'}</p>}
   </article>;})}</div>}
   {initial==='sudari.task-draft'&&<fieldset disabled={busy||run?.result.kind==='composer'} className="skill-draft"><legend>업무 등록 초안 (선택)</legend><label>초안 제목<input maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>초안 날짜<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label></fieldset>}
   {busy&&<button type="button" onClick={()=>{void api.cancel().then(refresh);}}>실행 취소</button>}
   {view&&<section aria-label="오늘의 업무 조회 결과"><h3>오늘의 업무 · {view.day} 한국 날짜</h3><p>오늘 수행 {view.counts.scheduled} · 오늘 마감 {view.counts.due} · 긴급 {view.counts.urgent} · 기한 초과 {view.counts.overdue}</p><p>완료 업무 제외 · 같은 업무는 한 번만 표시 · 연결된 온라인 일정은 기존 통합 캘린더에서 확인하세요.</p>{view.rows.length?<ul>{view.rows.map(t=><li key={t.id}>{t.title}</li>)}</ul>:<p>처리할 업무가 없습니다.</p>}<h4>이 PC의 오늘 일정</h4>{view.calendar.length?<ul>{view.calendar.map(e=><li key={e.id}>{e.title}</li>)}</ul>:<p>추가 일정이 없습니다.</p>}</section>}
   {run?.result.kind==='operation'&&<OperationReview key={run.runId+String(writing!==null)} run={run} text={writing} onDirtyChange={onDirtyChange}/>}
   {documentOpen&&<DocumentReview onDraft={value=>{setTitle(value);void execute('sudari.task-draft',value);}}/>}
   <details open={historyOnly||undefined}><summary>실행 기록 ({history.length})</summary><ul>{history.map((h,i)=><li key={i}>{state.skills.find(s=>s.id===h.skillId)?.name??'업무'} · {new Date(h.startedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})} · {statusText[h.status]} · {h.durationMs}ms {h.code??''}</li>)}</ul></details>
  </>}
  {dialog&&<SkillDialog initial={dialog} onClose={()=>{setDialog(null);void refresh();}}/>}
  {run?.result.kind==='composer'&&<LocalTaskComposer key={run.runId} date={run.result.input.date} title={run.result.input.title} beforeSave={async()=>{unwrap(await api.check(run.runId));}} onSaved={id=>{saved.current=true;void finish('saved',id);}} onSaveError={()=>{void finish('failed');}} onClose={()=>{if(!saved.current)void finish('cancelled');setRun(null);}}/>}
 </section>;
}
export function SkillDialog({initial,onClose}:{initial:SkillId;onClose:()=>void}){
 const confirm=useWorkConfirmation(),[dirty,setDirty]=useState(false),closing=useRef(false);
 const close=async()=>{if(closing.current)return;closing.current=true;try{
  if(dirty&&!await confirm({title:'작성 결과 검토',message:'아직 별도로 저장하지 않은 입력·검토 문안을 닫을까요? 기존 업무는 유지됩니다.',action:'검토 닫기',danger:true}))return;
  if(window.electronSkills){unwrap(await window.electronSkills.cancel());const state=unwrap(await window.electronSkills.state());if(state.active?.skillId===initial)return;}
  if(initial==='sudari.document-review'&&!await confirm({title:'공문 로컬 검토',message:'저장하지 않은 원문과 검토 결과를 닫을까요? 저장한 업무는 유지됩니다.',action:'검토 닫기',danger:true}))return;
  onClose();
 }finally{closing.current=false;}};
 return <SurfaceDialog title="수다리 업무 도움" onClose={()=>void close()}><SkillPanel initial={initial} onDirtyChange={setDirty}/></SurfaceDialog>;
}
