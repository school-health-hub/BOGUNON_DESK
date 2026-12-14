import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {useNativeWorkspaceClose} from '../../../src/components/workspace/NativeWorkspaceContext';
import {WorkItemsPanel} from '../bogunon-calendar/WorkItemsPanel';
import './task-detail.css';
import {TaskCalendarSettings} from './TaskCalendarSettings';
import {useWorkConfirmation} from '../WorkConfirmation';
import {useState,useRef,useLayoutEffect,type FormEvent,type MutableRefObject} from 'react'
import {SurfaceDialog} from '../SurfaceDialog'
import {useLocalWorkspace} from './LocalWorkspaceProvider'
import type {LocalTask} from '../../local-tasks'
import {formatWorkspaceDate,createWorkspaceDateRange} from '../../../src/workspace-data/workspaceDataAdapter'
import {useWidgetSession} from '../../../src/dashboard/WidgetSessionContext'
export type LocalTaskRequest={key:string;id?:string;date?:string;title?:string}
export function LocalTasksPanel({request,onClose,desktop=false}:{request:LocalTaskRequest;onClose:()=>void;desktop?:boolean}){
 const data=useLocalWorkspace(),onlineLeave=useRef<(()=>Promise<boolean>)|null>(null)
 const afterLocalClose=()=>{const leave=onlineLeave.current;if(leave)void leave().then(ok=>{if(ok)onClose();});else onClose();};
 const closeHandler=useRef(afterLocalClose)
 return <SurfaceDialog modal={!desktop} title="할 일 관리" closeDisabled={data.pendingTaskId!==null} onClose={()=>data.document?closeHandler.current():afterLocalClose()}>
  <p>이 PC에 저장됩니다. BOGUNON 온라인 일정과는 별도로 관리합니다. 학생·교직원 개인정보와 건강정보를 입력하지 마세요.</p>
  {data.error&&<p role="alert">{data.error} 마지막 정상 화면과 입력은 유지됩니다.</p>}
  {data.recovered&&<p role="alert">손상된 원본 대신 백업을 읽었습니다. 원본 파일을 보존하기 위해 현재는 읽기 전용입니다.</p>}
  <button type="button" disabled={data.pendingTaskId!==null} onClick={()=>void data.refresh()}>새로고침</button>
  <WorkItemsPanel leaveGuard={onlineLeave}/>
  <TaskCalendarSettings/>
  {!data.document?<p role="status">{data.busy?'업무 불러오는 중…':'업무를 불러오지 못했습니다. 다시 불러오기를 눌러 주세요.'}</p>:<TaskEditor key={request.key} request={request} onClose={afterLocalClose} closeHandler={closeHandler}/>}
 </SurfaceDialog>
}
function TaskEditor({request,onClose,closeHandler}:{request:LocalTaskRequest;onClose:()=>void;closeHandler:MutableRefObject<()=>void>}){
 const confirmWork=useWorkConfirmation();
 const data=useLocalWorkspace(),{now}=useWidgetSession(),today=formatWorkspaceDate(now)
 const empty=():LocalTask=>({id:crypto.randomUUID(),title:'',scheduledDate:request.date??today,dueDate:null,completed:false,priority:'normal',category:'보고',dday:true})
 const [form,setForm]=useState<LocalTask>(()=>data.document?.tasks.find(t=>t.id===request.id)??{...empty(),title:request.title??''}),[message,setMessage]=useState(''),[view,setView]=useState('all')
 const [baseline,setBaseline]=useState<LocalTask>(()=>data.document?.tasks.find(t=>t.id===request.id)??{...empty(),title:''});
 const [saving,setSaving]=useState(false);
 const tasks=data.document!.tasks,persisted=data.document!.tasks.find(t=>t.id===form.id),range=createWorkspaceDateRange(now),disabled=data.busy||data.recovered||saving
 const fingerprint=(task:LocalTask)=>JSON.stringify([task.title,task.scheduledDate,task.dueDate,task.category,task.priority,task.dday,task.details??null,persisted?null:task.completed]);
 const dirty=fingerprint(form)!==fingerprint(baseline),pending=saving||data.pendingTaskId!==null;
 useUpdateWorkGuard('할 일 입력',dirty||pending);
 const leave=async()=>!pending&&(!dirty||await confirmWork({title:'할 일 관리',message:'저장하지 않은 할 일 입력을 버릴까요? 취소하면 입력을 그대로 유지합니다.',action:'입력 버리기',danger:true}));
 const requestClose=()=>{void leave().then(approved=>{if(approved)onClose();});};
 useNativeWorkspaceClose(requestClose);
 useLayoutEffect(()=>{closeHandler.current=requestClose;return()=>{closeHandler.current=onClose;};},[requestClose,onClose,closeHandler]);
 const reset=(task:LocalTask)=>{setForm(task);setBaseline(task);setMessage('');};
 const cancel=async()=>{if(await leave()){reset(persisted??baseline);setMessage('입력을 취소했습니다. 저장된 업무는 변경하지 않았습니다.');}};
 const visible=tasks.filter(t=>view==='all'||[t.scheduledDate,t.dueDate].some(d=>d!==null&&(view==='today'?d===today:view==='week'?d>=range.weekStart&&d<=range.weekEnd:d>=range.monthStart&&d<=range.monthEnd))).slice().sort((a,b)=>a.scheduledDate.localeCompare(b.scheduledDate)||a.title.localeCompare(b.title))
 const save=async(event:FormEvent)=>{
  event.preventDefault();if(pending||disabled)return;setSaving(true);
  const task={...form,title:form.title.trim(),...(persisted?{completed:persisted.completed,...('completedOn' in persisted?{completedOn:persisted.completedOn}:{}),...(persisted.calendarLink?{calendarLink:persisted.calendarLink}:{})}:{})};
  const next=tasks.some(t=>t.id===task.id)?tasks.map(t=>t.id===task.id?task:t):[...tasks,task];
  try{if(await data.commit(next,task.id)){setForm(task);setBaseline(task);setMessage('할 일을 저장했습니다. 위젯에도 반영됩니다.');}else setMessage('저장하지 못했습니다. 입력을 유지합니다.');}
  catch{setMessage('저장하지 못했습니다. 입력을 유지합니다.');}
  finally{setSaving(false);}
 }
 const remove=async(task:LocalTask)=>{if(!(await confirmWork({title:"할 일 관리",message:`“${task.title}” 업무를 삭제할까요?`,action:"삭제",danger:true})))return;if(await data.commit(tasks.filter(t=>t.id!==task.id),task.id)){if(form.id===task.id)reset(empty());setMessage('업무를 삭제했습니다.')}else setMessage('삭제하지 못했습니다. 기존 업무를 유지합니다.')}
 return <>
  <form onSubmit={event=>void save(event)}><fieldset className="td2-task-fields" disabled={disabled} style={{border:0,minWidth:0}}><legend>{tasks.some(t=>t.id===form.id)?'업무 수정':'업무 등록'}</legend>
   <label className="td2-wide">업무 제목<input aria-label="로컬 업무 제목" required maxLength={120} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
   <label>업무 날짜<input aria-label="로컬 업무 날짜" type="date" required value={form.scheduledDate} onChange={e=>setForm({...form,scheduledDate:e.target.value})}/></label>
   <label>마감일<input aria-label="로컬 업무 마감일" type="date" value={form.dueDate??''} onChange={e=>setForm({...form,dueDate:e.target.value||null})}/></label>
   {form.details&&<div className="td2-wide task-submission-details"><h3>공문 업무 정보</h3><div className="task-submission-fields">{(['destination','method','materials','content'] as const).map((key,i)=><label key={key}>{['제출처','제출방법','제출 자료','업무 내용'][i]}{key==='destination'||key==='method'?<input type="text" maxLength={2000} value={form.details![key]} onChange={e=>setForm({...form,details:{...form.details!,[key]:e.target.value}})}/>:<textarea maxLength={2000} rows={2} value={form.details![key]} onChange={e=>setForm({...form,details:{...form.details!,[key]:e.target.value}})}/>}</label>)}</div><details><summary>원문 근거</summary><p>{form.details.evidence}</p></details></div>}
   <label>분류<select aria-label="로컬 업무 분류" value={form.category} onChange={e=>setForm({...form,category:e.target.value as LocalTask['category']})}>{['교육','검진','행사','보고'].map(v=><option key={v}>{v}</option>)}</select></label>
   <label>중요도<select aria-label="로컬 업무 중요도" value={form.priority} onChange={e=>setForm({...form,priority:e.target.value as LocalTask['priority']})}><option value="high">높음</option><option value="normal">보통</option><option value="low">낮음</option></select></label>
   <label><input type="checkbox" checked={persisted?.completed??form.completed} onChange={e=>{const completed=e.target.checked;if(persisted)void data.setTaskCompleted(form.id,completed).then(result=>{if(result!=='success')setMessage('완료 상태를 저장하지 못했습니다. 기존 상태를 유지합니다.');});else setForm({...form,completed});}}/>완료</label>
   <label><input type="checkbox" checked={form.dday} onChange={e=>setForm({...form,dday:e.target.checked})}/>D-Day 표시 (마감일 또는 업무 날짜)</label>
   <div className="td2-task-actions"><button type="submit">할 일 저장</button><button type="button" onClick={()=>void leave().then(ok=>{if(ok)reset(empty());})}>새 할 일</button><button type="button" disabled={!dirty||pending} onClick={()=>void cancel()}>입력 취소</button></div>
  </fieldset></form>
  {message&&<p role="status">{message}</p>}
  <label className="td2-task-filter">업무 표시 범위<select aria-label="업무 표시 범위" value={view} onChange={e=>setView(e.target.value)}><option value="all">전체</option><option value="today">오늘</option><option value="week">이번 주</option><option value="month">이번 달</option></select></label>
  {!visible.length?<p>등록된 할 일이 없습니다.</p>:<ul className="td2-task-list" aria-label="로컬 업무 목록">{visible.map(task=><li key={task.id} style={{overflowWrap:'anywhere'}}>
   <label><input aria-label={`${task.title} 완료 상태`} type="checkbox" checked={task.completed} disabled={disabled} onChange={e=>{const completed=e.target.checked;void data.setTaskCompleted(task.id,completed).then(result=>{if(result==='success'&&form.id===task.id)setForm(current=>({...current,completed}))})}}/>{task.title}</label>
   <span> · {task.scheduledDate}{task.dueDate?` · 마감 ${task.dueDate}`:''} · {task.completed?'완료':'미완료'}</span>
   {task.calendarLink&&<span>{task.calendarLink.state==='linked'?'Calendar 연계됨':'업무는 저장됨 · Calendar 연계 미완료'}{task.calendarLink.state!=='linked'&&<button type="button" disabled={disabled} onClick={()=>void data.syncCalendars([task.id]).then(r=>setMessage(r.failed?'Calendar 연동을 완료하지 못했습니다. 로컬 업무는 유지됩니다.':'Calendar 연동을 완료했습니다.'))}>Calendar 연동만 다시 시도</button>}</span>}
   <button type="button" disabled={disabled} aria-label={`${task.title} 수정`} onClick={()=>void leave().then(ok=>{if(ok)reset(task);})}>수정</button><button type="button" disabled={disabled} className="td2-danger" aria-label={`${task.title} 삭제`} onClick={()=>void remove(task)}>삭제</button>
  </li>)}</ul>}
 </>
}
