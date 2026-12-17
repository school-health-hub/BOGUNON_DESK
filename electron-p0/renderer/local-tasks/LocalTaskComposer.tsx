import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {useNativeWorkspaceClose} from '../../../src/components/workspace/NativeWorkspaceContext';
import {useEffect,useRef,useState,type FormEvent,type RefObject} from 'react';
import {SurfaceDialog} from '../SurfaceDialog';
import {useWorkConfirmation} from '../WorkConfirmation';
import {useLocalWorkspace} from './LocalWorkspaceProvider';
import {validTaskDate,type LocalTask} from '../../local-tasks';
import {useWidgetSession} from '../../../src/dashboard/WidgetSessionContext';
import {formatWorkspaceDate} from '../../../src/workspace-data/workspaceDataAdapter';
import './task-composer.css';

export function LocalTaskComposer({date,title='',desktop=false,onClose,onSaved,onSaveError,beforeSave,navigationGuard}:{
 date?:string;title?:string;desktop?:boolean;onClose:()=>void;onSaved?:(taskId:string)=>void;onSaveError?:()=>void;beforeSave?:()=>Promise<void>;navigationGuard?:RefObject<(()=>Promise<boolean>)|null>;
}){
 const data=useLocalWorkspace(),{now}=useWidgetSession(),confirm=useWorkConfirmation();
 const [form,setForm]=useState<LocalTask>(()=>({id:crypto.randomUUID(),title,scheduledDate:date&&validTaskDate(date)?date:formatWorkspaceDate(now),dueDate:null,completed:false,priority:'normal',category:'보고',dday:true}));
 const initial=useRef(JSON.stringify(form)),locked=useRef(false),live=useRef(true);
 const [saving,setSaving]=useState(false),[error,setError]=useState('');
 const dirty=JSON.stringify(form)!==initial.current||!!title.trim();
 useUpdateWorkGuard('할 일 추가',dirty||saving||data.pendingTaskId!==null);
 const mayClose=async()=>!locked.current&&(!dirty||await confirm({title:'할 일 추가',message:'저장하지 않은 할 일 입력을 닫을까요?',action:'입력 닫기',danger:true}));
 useEffect(()=>{live.current=true;return()=>{live.current=false;}},[]);
 useEffect(()=>{if(!navigationGuard)return;navigationGuard.current=mayClose;return()=>{navigationGuard.current=null;}});
 const close=async()=>{if(await mayClose())onClose();};
 useNativeWorkspaceClose(()=>{void close();});
 const save=async(event:FormEvent)=>{
  event.preventDefault();if(locked.current||data.busy||data.recovered||!data.document)return;
  locked.current=true;setSaving(true);setError('');
  try{
   if(beforeSave){await beforeSave();if(!live.current)return;}
   const task={...form,title:form.title.trim()},existing=data.document.tasks.find(row=>row.id===task.id);
   if(existing&&JSON.stringify(existing)!==JSON.stringify(task))throw Error('이 요청으로 저장된 할 일이 있습니다. 할 일 관리에서 확인해 주세요.');
   if(!existing&&!await data.commit([...data.document.tasks,task],task.id))throw Error('저장하지 못했습니다. 입력을 유지합니다. 상태를 확인한 뒤 다시 시도해 주세요.');
   if(live.current){onSaved?.(task.id);onClose();}
  }catch(e){if(live.current)onSaveError?.();if(live.current)setError(e instanceof Error?e.message:'저장하지 못했습니다. 입력과 기존 자료를 유지합니다.');}
  finally{locked.current=false;if(live.current)setSaving(false);}
 };
 return <SurfaceDialog title="할 일 추가" modal={!desktop} overlayClassName="task-composer-surface" closeDisabled={saving} onClose={()=>void close()} initialFocus="[data-task-title]">
  <p className="task-composer-note">이 PC에 저장됩니다. 학생·교직원 개인정보와 건강정보는 입력하지 마세요.</p>
  {(error||data.error)&&<p role="alert">{error||data.error}</p>}
  {data.recovered&&<p role="alert">백업을 읽기 전용으로 표시합니다. 원본은 변경하지 않습니다.</p>}
  <form onSubmit={event=>void save(event)}><fieldset disabled={saving||data.busy||data.recovered||!data.document} className="task-composer-fields">
   <label className="task-composer-wide">업무 제목<input data-task-title required maxLength={120} value={form.title} onChange={event=>setForm({...form,title:event.target.value})}/></label>
   <label>업무 날짜<input type="date" required min="1000-01-01" max="9999-12-31" value={form.scheduledDate} onChange={event=>setForm({...form,scheduledDate:event.target.value})}/></label>
   <label>마감일 (선택)<input type="date" min="1000-01-01" max="9999-12-31" value={form.dueDate??''} onChange={event=>setForm({...form,dueDate:event.target.value||null})}/></label>
   <label>분류<select value={form.category} onChange={event=>setForm({...form,category:event.target.value as LocalTask['category']})}>{['교육','검진','행사','보고'].map(value=><option key={value}>{value}</option>)}</select></label>
   <label>중요도<select value={form.priority} onChange={event=>setForm({...form,priority:event.target.value as LocalTask['priority']})}><option value="high">높음</option><option value="normal">보통</option><option value="low">낮음</option></select></label>
   <label className="task-composer-check task-composer-wide"><input type="checkbox" checked={form.dday} onChange={event=>setForm({...form,dday:event.target.checked})}/>D-Day 표시</label>
  </fieldset><footer className="task-composer-actions">
   <button type="button" disabled={saving} onClick={()=>void close()}>취소</button>
   <button type="submit" className="rose-primary" disabled={saving||data.busy||data.recovered||!data.document}>{saving?'저장 중…':'할 일 저장'}</button>
  </footer></form>
 </SurfaceDialog>;
}
