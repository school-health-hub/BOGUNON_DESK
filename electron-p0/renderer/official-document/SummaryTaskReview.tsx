import {localAiFailure,type AiFailureDiagnostic} from '../../ai-failure';
import {useOptionalCalendar} from '../local-calendar/LocalCalendarProvider';
import {useOptionalDesktopPanels} from '../../../src/components/desktop/DesktopPanelContext';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {useWorkConfirmation} from '../WorkConfirmation';
import {useEffect,useRef,useState} from 'react';
import {useLocalWorkspace} from '../local-tasks/LocalWorkspaceProvider';
import {snapshot,sameSummaryTask,prepare,inspect,duplicateSummaryTask,type SummaryTaskCandidate} from './summaryTasks';
export function SummaryTaskReview({today,initial,onClose,onBusyChange}:{today:string;initial:readonly SummaryTaskCandidate[];onClose:()=>void;onBusyChange:(busy:boolean)=>void}){
 const confirmWork=useWorkConfirmation();
 const [failure,setFailure]=useState<AiFailureDiagnostic|null>(null);
 const data=useLocalWorkspace(),[rows,setRows]=useState(()=>initial.map(prepare)),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),locked=useRef(false),live=useRef(true);
 useEffect(()=>{live.current=true;return()=>{live.current=false;onBusyChange(false);};},[onBusyChange]);
 const calendar=useOptionalCalendar(),panels=useOptionalDesktopPanels();
 const latest=useRef({data,calendar});latest.current={data,calendar};
 const [results,setResults]=useState<Record<string,string>>({});
 const savedRow=(id:string)=>results[id]==='등록됨'||data.document?.tasks.some(t=>t.id===id)||calendar?.document?.events.some(t=>t.id===id);
 const normal=(v:string)=>v.normalize('NFKC').replace(/\s+/g,'').toLowerCase();
 const duplicateOf=(row:SummaryTaskCandidate)=>{
  const related=rows.filter(other=>row.id!==other.id&&other.selected&&!savedRow(other.id)&&other.target===row.target&&normal(other.title)===normal(row.title));
  if(related.length&&row.selected){
   const exact=related.some(other=>row.target==='event'?other.eventDate===row.eventDate:other.date===row.date&&other.due===row.due);
   if(exact)return {exact:true,similar:true};
  }
  if(row.target!=='event'){
   const dup=duplicateSummaryTask(data.document?.tasks??[],row);
   return {...dup,similar:dup.similar||!!related.length};
  }
  const matches=calendar?.document?.events.filter(e=>e.id!==row.id&&normal(e.title)===normal(row.title))??[];
  return {exact:matches.some(e=>e.startDate===row.eventDate),similar:!!matches.length||!!related.length};
 };
 const [duplicateApproved,setDuplicateApproved]=useState<Record<string,boolean>>({});
 useUpdateWorkGuard('공문 업무 후보',busy||rows.some(row=>!savedRow(row.id)));
 const change=(id:string,patch:Partial<SummaryTaskCandidate>)=>{setDuplicateApproved({});setRows(current=>current.map(row=>row.id===id?{...row,...patch,confirmed:patch.confirmed??(patch.selected!==undefined&&row.confirmed)}:row));};
 const save=async()=>{
  if(locked.current||data.busy||data.recovered||!data.document)return;
  const selected=rows.filter(row=>row.selected&&!savedRow(row.id));if(!selected.length){
   const previous=rows.filter(r=>r.selected);
   if(previous.length&&previous.every(row=>{
    try{
     const item=snapshot(row,today);
     return item.kind==='task'&&data.document?.tasks.some(t=>sameSummaryTask(t,item.value));
    }catch{return false;}
   })){setNotice('선택한 업무가 등록되었습니다. 기존 저장을 확인했습니다.');return;}
   setNotice(rows.some(r=>r.selected&&savedRow(r.id))?'저장하지 못했거나 기존 업무와 충돌했습니다. 같은 ID는 다시 저장하지 않습니다.':'검토한 업무를 개별 선택해 주세요.');return;}
  setNotice('');setFailure(null);
  locked.current=true;setBusy(true);onBusyChange(true);
  const mark=(id:string,state:string)=>{if(live.current)setResults(old=>({...old,[id]:state}));};
  try{
   if(selected.some(row=>!inspect(row,today).ready)){setNotice('등록 대상과 날짜를 입력하고 원문과 경고 확인란을 선택해 주세요.');return;}
   const batch=selected.map(row=>snapshot(row,today));
   const tasks=batch.flatMap(item=>item.kind==='task'?[item.value]:[]);
   const events=batch.flatMap(item=>item.kind==='event'?[item.value]:[]);
   const keys=new Set<string>();
   for(const row of selected){
    const dup=duplicateOf(row);
    const key=JSON.stringify([row.target,normal(row.title),row.target==='event'?row.eventDate:[row.date,row.due]]);
    if(dup.exact||(dup.similar&&!duplicateApproved[row.id])||keys.has(key))throw Error();
    keys.add(key);
   }
   if(!await confirmWork({title:'업무 후보 등록',message:'이 PC에 할 일 '+tasks.length+'개, 종일 일정 '+events.length+'개를 등록할까요? 할 일 묶음과 각 일정은 따로 저장됩니다.',action:'등록'})||!live.current)return;
   const current=latest.current;
   if(current.data.document?.revision!==data.document?.revision||current.calendar?.document?.revision!==calendar?.document?.revision)throw Error();
   let failed=false;
   if(tasks.length){
    const store=current.data;
    const ok=!!store.document&&!store.busy&&!store.recovered&&await store.commit([...store.document.tasks,...tasks],'official-summary-tasks');
    tasks.forEach(t=>mark(t.id,ok?'등록됨':'실패'));
    failed=!ok;
   }
   for(const event of events){
    if(!live.current)return;
    const store=latest.current.calendar;
    const ok=store?.document&&!store.recovered&&await store.save(event,null);
    mark(event.id,ok?'등록됨':'실패');
    if(!ok)failed=true;
   }
   if(failed)throw Error();
   if(live.current)setNotice('선택한 업무가 등록되었습니다. 이 PC에만 저장했습니다.');
  }catch{if(live.current){setFailure(localAiFailure('TASK_REGISTRATION').diagnostic);setNotice('저장하지 못했거나 기존 업무와 충돌했습니다. 미등록 행의 날짜·제목·중복 및 저장 상태를 확인하세요. 등록된 항목과 입력은 유지됩니다.');}}
  finally{locked.current=false;if(live.current){setBusy(false);onBusyChange(false);}}
 };
 return <section aria-label="요약 업무 검토" className="od-task-review"><h3>3. 업무 등록</h3>
  <p>원문과 날짜를 확인하고 등록할 업무만 선택하세요. 이 PC에만 저장합니다. 수행일은 기본 제안입니다.</p>
  {rows.map((row,index)=>{const saved=savedRow(row.id),duplicate=duplicateOf(row),review=inspect(row,today);
  if(saved){
   const task=data.document?.tasks.find(t=>t.id===row.id);
   const event=calendar?.document?.events.find(t=>t.id===row.id);
   return <p key={row.id}>업무 후보 {index+1} · 이미 등록됨 · {task?.title??event?.title??row.title}
    <strong> {task?'마감일 '+(task.dueDate??'없음'):event?'일정일 '+event.startDate:review.label}</strong>
    {panels&&task&&<button disabled={busy} onClick={()=>void panels.openBogunonTask(task.id,task.scheduledDate)}>할 일 상세</button>}
    {panels?.openCalendarDay&&event&&<button disabled={busy} onClick={()=>panels.openCalendarDay?.(event.startDate)}>일정 보기</button>}
   </p>;
  }
  return <fieldset className="od-task-row" key={row.id} disabled={busy||saved}><legend>업무 후보 {index+1}{saved?' · 이미 등록됨':''}</legend>
   <label className="od-task-select"><input type="checkbox" checked={row.selected} onChange={e=>change(row.id,{selected:e.target.checked})}/>이 업무를 검토하고 선택</label>
   {row.uncertain&&<p className="od-date-warning" role="note">날짜 확인 필요 · {row.uncertain}</p>}
   {duplicate.exact?<p role="alert">같은 제목·수행일·마감일의 업무가 이미 있습니다. 다시 등록하지 않습니다.</p>:duplicate.similar?<label className="od-task-duplicate"><input type="checkbox" checked={!!duplicateApproved[row.id]} onChange={ev=>setDuplicateApproved(v=>({...v,[row.id]:ev.target.checked}))}/>같은 제목의 기존 업무를 확인했고 다른 날짜의 별도 업무로 등록합니다</label>:null}
   <label>업무 제목<input maxLength={120} value={row.title} onChange={e=>change(row.id,{title:e.target.value})}/></label>
   <label>등록 대상<select value={row.target} onChange={e=>change(row.id,{target:e.target.value as SummaryTaskCandidate['target']})}><option value="">직접 선택</option><option value="task">할 일</option><option value="event">일정 (종일)</option></select></label>
   <p>{results[row.id]??'대기'} · 원문 발췌·오인식 가능 {row.scheduledText} {row.deadlineText} {row.evidence}</p>
   {row.target==='event'?<label>일정일<input type="date" value={row.eventDate} onChange={e=>change(row.id,{eventDate:e.target.value})}/></label>:<>
   <label>수행일<input type="date" value={row.date} onChange={e=>change(row.id,{date:e.target.value})}/></label>
   <label>마감일<input type="date" value={row.due} onChange={e=>change(row.id,{due:e.target.value})}/></label>
   </>}
   <p role="status" style={{color:review.warnings.length?'var(--danger, #9b341c)':undefined,fontWeight:600}}>{review.warnings.join(' · ')}</p>
   <label><input type="checkbox" checked={!!row.confirmed} onChange={e=>change(row.id,{confirmed:e.target.checked})}/>원문과 경고 확인 · {review.label} 확정</label>
   <label>제출처<input maxLength={2000} placeholder="확인 필요" value={row.destination??''} onChange={e=>change(row.id,{destination:e.target.value})}/></label>
   <label>제출방법<input maxLength={2000} placeholder="확인 필요" value={row.method??''} onChange={e=>change(row.id,{method:e.target.value})}/></label>
   <label>간단한 업무 내용<textarea maxLength={2000} rows={2} value={row.content??''} onChange={e=>change(row.id,{content:e.target.value})}/></label>
   <details className="od-task-details"><summary>세부 정보 · 분류·중요도·원문 근거</summary>
    <label>분류<select aria-label="분류" value={row.category} onChange={e=>change(row.id,{category:e.target.value as SummaryTaskCandidate['category']})}>{['교육','검진','행사','보고'].map(v=><option key={v}>{v}</option>)}</select></label>
    <label>중요도<select aria-label="중요도" value={row.priority} onChange={e=>change(row.id,{priority:e.target.value as SummaryTaskCandidate['priority']})}><option value="normal">보통</option><option value="high">높음</option><option value="low">낮음</option></select></label>
    <label>제출 자료<textarea maxLength={2000} rows={2} value={row.materials??''} onChange={e=>change(row.id,{materials:e.target.value})}/></label>
    <label><input type="checkbox" checked={row.urgent===true} onChange={e=>change(row.id,{urgent:e.target.checked})}/>긴급 처리 업무 · 마감일은 변경하지 않습니다</label>
    {row.evidence&&<p>원문 근거: {row.evidence}</p>}{row.deadlineText&&<p>원문 기한: {row.deadlineText}</p>}{row.details&&<p>{row.details}</p>}
   </details>
  </fieldset>;})}
  {data.error&&<p role="alert">로컬 업무를 저장·불러오지 못했습니다. 기존 자료를 유지합니다.</p>}{data.recovered&&<p role="alert">백업 읽기 전용 상태에서는 등록할 수 없습니다.</p>}
  <p role="status" className="od-review-result" data-task-error-code={failure?.code}>{notice}</p>{failure&&<details><summary>등록 오류 확인 정보</summary><p>오류 코드: {failure.code} · 실패 단계: {failure.stage} · 요청 ID: {failure.requestId}</p></details>}<div className="od-ai-actions od-task-register"><strong aria-live="polite">{rows.filter(row=>row.selected&&!savedRow(row.id)).length}건 선택</strong><button disabled={busy||data.pendingTaskId!==null} onClick={()=>{void data.refresh();void calendar?.refresh();}}>업무 다시 불러오기</button><button disabled={busy||data.busy||data.recovered||!data.document} onClick={()=>void save()}>선택한 업무 등록</button><button disabled={busy} onClick={onClose}>업무 전달 닫기</button></div>
 </section>;
}