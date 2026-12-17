import {localAiFailure,type AiFailureDiagnostic} from '../../ai-failure';
import {makeTaskLink} from '../../task-links';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {useWorkConfirmation} from '../WorkConfirmation';
import {useEffect,useRef,useState} from 'react';
import {useLocalWorkspace} from '../local-tasks/LocalWorkspaceProvider';
import {reviewedSummaryTask,sameSummaryTask,duplicateSummaryTask,type SummaryTaskCandidate} from './summaryTasks';
export function SummaryTaskReview({initial,onClose,onBusyChange}:{initial:readonly SummaryTaskCandidate[];onClose:()=>void;onBusyChange:(busy:boolean)=>void}){
 const confirmWork=useWorkConfirmation();
 const [failure,setFailure]=useState<AiFailureDiagnostic|null>(null);
 const data=useLocalWorkspace(),[rows,setRows]=useState(initial),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),locked=useRef(false),live=useRef(true);
 useEffect(()=>{live.current=true;return()=>{live.current=false;onBusyChange(false);};},[onBusyChange]);
 const latest=useRef(data);latest.current=data;
 const [duplicateApproved,setDuplicateApproved]=useState<Record<string,boolean>>({});
 useUpdateWorkGuard('공문 업무 후보',busy||rows.some(row=>!data.document?.tasks.some(t=>t.id===row.id)));
 const change=(id:string,patch:Partial<SummaryTaskCandidate>)=>{setDuplicateApproved(v=>({...v,[id]:false}));setRows(current=>current.map(row=>row.id===id?{...row,...patch}:row));};
 const save=async()=>{
  if(locked.current||data.busy||data.recovered||!data.document)return;
  const selected=rows.filter(row=>row.selected);if(!selected.length){setNotice('검토한 업무를 개별 선택해 주세요.');return;}
  let tasks;try{tasks=selected.map(reviewedSummaryTask);}catch{setNotice('제목·날짜·마감·분류를 확인해 주세요. 기존 업무는 변경하지 않았습니다.');return;}
  setFailure(null);let localSaved=false;
  locked.current=true;setBusy(true);onBusyChange(true);
  try{
   if(!(await confirmWork({title:"업무 후보 등록",message:`검토한 ${tasks.length}개 업무를 이 PC의 로컬 업무로 등록할까요? 설정에서 승인한 기본 Calendar가 있으면 제목·날짜·제출 정보를 해당 대상에만 보냅니다. 원문 이미지와 전체 OCR은 보내지 않습니다.`,action:"등록"})))return;
   const current=latest.current;if(current.busy||current.recovered||!current.document)throw Error('Storage unavailable');
   const duplicates=selected.map(row=>duplicateSummaryTask(current.document!.tasks,row));
   if(duplicates.some((d,i)=>d.exact||(d.similar&&!duplicateApproved[selected[i].id])))throw Error('중복 후보를 확인하세요.');
   const keys=new Set<string>();
   for(const task of tasks){const key=JSON.stringify([task.title.normalize('NFKC').replace(/\s+/g,''),task.scheduledDate,task.dueDate]);if(keys.has(key))throw Error('Duplicate batch');keys.add(key);}
   const next=[...current.document.tasks];
   tasks=tasks.map(task=>current.document!.taskCalendar?{...task,calendarLink:makeTaskLink(task,current.document!.taskCalendar)}:task);
   for(const task of tasks){const existing=next.find(t=>t.id===task.id);if(existing){if(!sameSummaryTask(existing,task))throw Error('이미 등록한 업무는 업무 관리에서 수정해 주세요. 기존 업무를 덮어쓰지 않습니다.');}else next.push(task);}
   if(next.length!==current.document.tasks.length&&!await current.commit(next,'official-summary-tasks'))throw Error('저장하지 못했습니다. 검토 내용과 기존 업무를 유지합니다. 다시 불러온 뒤 재시도해 주세요.');
   localSaved=true;
   const sync=await latest.current.syncCalendars?.(tasks.map(t=>t.id))??{linked:0,failed:0};
   if(live.current)setNotice(sync.failed?'업무가 등록되었습니다. Calendar 연동은 완료되지 않았습니다. 할 일 관리에서 연동만 다시 시도할 수 있습니다.':'선택한 업무가 등록되었습니다. 달력과 오늘의 보건업무에 반영했습니다.');
  }catch{if(live.current){setFailure(localAiFailure('TASK_REGISTRATION').diagnostic);setNotice(localSaved?'업무는 등록되었습니다. Calendar 연동을 확인하지 못했습니다. 할 일 관리에서 연동만 다시 확인해 주세요.':'업무를 등록하지 못했거나 기존 업무와 충돌했습니다. 중복 후보와 저장 상태를 확인해 주세요. 기존 자료와 검토 내용을 유지합니다.');}}
  finally{locked.current=false;if(live.current){setBusy(false);onBusyChange(false);}}
 };
 return <section aria-label="요약 업무 검토" className="od-task-review"><h3>3. 업무 등록</h3>
  <p>원문과 날짜를 확인하고 등록할 업무만 선택하세요. 이 PC의 할 일에 저장합니다. 승인한 기본 Calendar가 있는 경우에만 최소 업무 정보를 함께 등록합니다.</p>
  {rows.map((row,index)=>{const saved=data.document?.tasks.some(t=>t.id===row.id),duplicate=duplicateSummaryTask(data.document?.tasks??[],row);return <fieldset className="od-task-row" key={row.id} disabled={busy||saved}><legend>업무 후보 {index+1}{saved?' · 이미 등록됨':''}</legend>
   <label className="od-task-select"><input type="checkbox" checked={row.selected} onChange={e=>change(row.id,{selected:e.target.checked})}/>이 업무를 검토하고 선택</label>
   {row.uncertain&&<p className="od-date-warning" role="note">날짜 확인 필요 · {row.uncertain}</p>}
   {duplicate.exact?<p role="alert">같은 제목·수행일·마감일의 업무가 이미 있습니다. 다시 등록하지 않습니다.</p>:duplicate.similar?<label className="od-task-duplicate"><input type="checkbox" checked={!!duplicateApproved[row.id]} onChange={ev=>setDuplicateApproved(v=>({...v,[row.id]:ev.target.checked}))}/>같은 제목의 기존 업무를 확인했고 다른 날짜의 별도 업무로 등록합니다</label>:null}
   <label>업무 제목<input maxLength={120} value={row.title} onChange={e=>change(row.id,{title:e.target.value})}/></label>
   <label>수행일<input type="date" value={row.date} onChange={e=>change(row.id,{date:e.target.value})}/></label>
   <label>마감일<input type="date" value={row.due} onChange={e=>change(row.id,{due:e.target.value})}/></label>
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
  <p role="status" data-task-error-code={failure?.code}>{notice}</p>{failure&&<details><summary>등록 오류 확인 정보</summary><p>오류 코드: {failure.code} · 실패 단계: {failure.stage} · 요청 ID: {failure.requestId}</p></details>}<div className="od-ai-actions od-task-register"><strong aria-live="polite">{rows.filter(row=>row.selected).length}건 선택</strong><button disabled={busy||data.pendingTaskId!==null} onClick={()=>void data.refresh()}>업무 다시 불러오기</button><button disabled={busy||data.busy||data.recovered||!data.document} onClick={()=>void save()}>선택한 업무 등록</button><button disabled={busy} onClick={onClose}>업무 전달 닫기</button></div>
 </section>;
}