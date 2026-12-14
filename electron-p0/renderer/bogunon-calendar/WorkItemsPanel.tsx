import {useEffect,useLayoutEffect,useRef,useState,type MutableRefObject} from 'react';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import type {BogunonIdentity} from '../../bogunon-calendar-protocol';
import type {WorkBridge,WorkMutation,WorkRow,WorkView} from '../../work-items-protocol';
import {useWorkConfirmation} from '../WorkConfirmation';
declare global{interface Window{readonly electronWorkItems?:WorkBridge}}
const statusLabels:Record<string,string>={planned:'예정',inProgress:'진행 중',waitingForReply:'회신 대기',needsCheck:'확인 필요',completed:'완료',onHold:'보류'};

function rowForm(row:WorkRow|null){return {title:row?.title??'',date:String(row?.scheduled_date??''),due:String(row?.due_date??''),memo:String(row?.memo??''),status:String(row?.status??'planned')};}
export function WorkItemsPanel({queueOnly=false,leaveGuard}:{queueOnly?:boolean;leaveGuard?:MutableRefObject<(()=>Promise<boolean>)|null>}){
 const [enabled,setEnabled]=useState(false),[identity,setIdentity]=useState<BogunonIdentity|null>(null),[view,setView]=useState<WorkView|null>(null);
 const [form,setForm]=useState({title:'',date:'',due:'',memo:'',status:'planned'}),[selected,setSelected]=useState<WorkRow|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [uncertain,setUncertain]=useState(false);
 const live=useRef(0),identityRef=useRef(identity),operation=useRef<{key:string;body:WorkMutation}|null>(null),locked=useRef(false),confirm=useWorkConfirmation();identityRef.current=identity;
 const dirty=enabled&&!!identity&&!queueOnly&&JSON.stringify(form)!==JSON.stringify(rowForm(selected));
 useUpdateWorkGuard('온라인 할 일 입력',dirty||busy);
 const canLeave=async()=>!locked.current&&(!dirty||await confirm({title:'온라인 할 일',message:'저장하지 않은 온라인 업무 입력을 버릴까요?',action:'입력 버리기',danger:true}));
 useLayoutEffect(()=>{if(leaveGuard)leaveGuard.current=canLeave;return()=>{if(leaveGuard)leaveGuard.current=null;};});
 const refresh=async(retry=false)=>{
  const bridge=window.electronWorkItems;if(!bridge)return;
  const ticket=++live.current;
  try{const status=await bridge.status();if(ticket!==live.current||!status.ok)return;
   setEnabled(status.data.enabled);setIdentity(status.data.identity);
   const next=status.data.identity;
   if(!next){setView(null);setSelected(null);operation.current=null;setUncertain(false);return;}
   if(identityRef.current?.accountId!==next.accountId||identityRef.current?.epoch!==next.epoch){setView(null);setSelected(null);setForm({title:'',date:'',due:'',memo:'',status:'planned'});operation.current=null;setMessage('');setUncertain(false);}
   const result=await (retry?bridge.retry(next):bridge.snapshot(next));
   if(ticket===live.current){if(result.ok){
    setView(result.data);if(!result.data.stale)setUncertain(false);
    if(retry&&!result.data.stale){
     if(operation.current&&result.data.acknowledged?.includes(operation.current.body.operationId)){setSelected(null);setForm({title:'',date:'',due:'',memo:'',status:'planned'});operation.current=null;}
     setMessage(result.data.pending.some(p=>p.state==='pending')?'아직 전송 대기 중입니다. 잠시 후 다시 시도해 주세요.':'대기 요청의 처리 결과를 확인했습니다. 최신 서버 목록을 확인해 주세요.');
    }
   }else setMessage(result.message);}
  }catch{if(ticket===live.current)setMessage('온라인 업무를 불러오지 못했습니다. 마지막 조회와 입력을 유지합니다.');}
 };
 useEffect(()=>{void refresh();const timer=setInterval(()=>void refresh(),30000),focus=()=>void refresh();window.addEventListener('focus',focus);window.addEventListener('online',focus);const unsubscribe=window.electronBogunonCalendar?.onChange?.(()=>{live.current++;setIdentity(null);setView(null);setSelected(null);setForm({title:'',date:'',due:'',memo:'',status:'planned'});operation.current=null;void refresh();});return()=>{live.current++;clearInterval(timer);window.removeEventListener('focus',focus);window.removeEventListener('online',focus);unsubscribe?.();};},[]);
 const choose=(row:WorkRow|null)=>{setSelected(row);setForm(rowForm(row));operation.current=null;setMessage('');};
 async function submit(action:'save'|'delete'|'complete',row=selected){
  if(action==='complete'&&dirty&&!await canLeave())return;
  if(!identity||!window.electronWorkItems||locked.current||uncertain||view?.stale||row?.recurrence_source_id||row?.recurrence_frequency)return;
  if(view?.pending.some(p=>row?p.operation.id===row.id:p.operation.kind==='task'&&p.operation.action==='create'))return;
  const owner=identity;locked.current=true;setBusy(true);let submitted=false;
  try{
   if(action==='delete'&&!await confirm({title:'BOGUNON 할 일 삭제',message:'모바일에서도 삭제됩니다. 이 할 일을 삭제할까요?',action:'삭제',danger:true}))return;
   const values:Record<string,unknown>={title:form.title.trim(),area:'healthWork',priority:'normal',category:'other',scheduled_date:form.date||null,due_date:form.due||null,memo:form.memo.trim()||null,status:form.status};
   if(row){const fields=['title','area','status','priority','category','scheduled_date','due_date','follow_up_date','memo','description','estimated_minutes','completed_at','recurrence_frequency','recurrence_date'];Object.assign(values,Object.fromEntries(fields.filter(k=>k in row).map(k=>[k,row[k]])));
    if(action==='save')Object.assign(values,{title:form.title.trim(),scheduled_date:form.date||null,due_date:form.due||null,memo:form.memo.trim()||null,status:form.status});
    if(action==='complete')values.status=row.status==='completed'?(row.last_non_completed_status??'planned'):'completed';
   }
   if(action!=='delete'&&!String(values.title).trim())throw Error('업무 제목을 입력해 주세요.');
   const body:WorkMutation={operationId:'',kind:'task',action:action==='delete'?'delete':row?'update':'create',...(row?{id:row.id,expectedVersion:row.sync_version}:{}),...(action==='delete'?{}:{values,checklist:[],links:[],reminders:[]})};
   if(row&&action!=='delete'){
    const snapshot=view?.snapshot;if(!snapshot)throw Error('다시 조회해 주세요.');
    body.checklist=snapshot.checklist.filter(r=>r.task_id===row.id).sort((a,b)=>Number(a.position)-Number(b.position)).map(r=>({title:r.title,isCompleted:r.is_completed}));
    body.links=snapshot.taskLinks.filter(r=>r.task_id===row.id).map(r=>({title:r.title,url:r.url}));
    body.reminders=snapshot.taskReminders.filter(r=>r.task_id===row.id).map(r=>({offsetMinutes:r.offset_minutes,referenceType:r.reference_type}));
   }
   const key=JSON.stringify([owner,body]);if(operation.current?.key!==key){body.operationId=crypto.randomUUID();operation.current={key,body};}
   submitted=true;const result=await window.electronWorkItems.mutate({identity:owner,operation:operation.current!.body});
   if(identityRef.current?.accountId!==owner.accountId||identityRef.current?.epoch!==owner.epoch)return;
   if(!result.ok){setUncertain(true);setMessage(result.message);await refresh();return;}
   choose(null);setMessage('온라인 업무에 반영했습니다.');await refresh();
  }catch(error){if(identityRef.current?.accountId===owner.accountId&&identityRef.current?.epoch===owner.epoch){if(submitted){setUncertain(true);await refresh();}setMessage(error instanceof Error?error.message:'저장하지 못했습니다.');}}
  finally{locked.current=false;setBusy(false);}
 }
 if(!enabled)return null;
 const pending=view?.pending??[],blocked=busy||uncertain||!identity||!!view?.stale||!!(selected&&(selected.recurrence_source_id||selected.recurrence_frequency))||pending.some(p=>p.operation.id===selected?.id||(!selected&&p.operation.action==='create'));
 return <section aria-label={queueOnly?'BOGUNON 온라인 동기화':'BOGUNON 온라인 할 일'}><h3>{queueOnly?'BOGUNON 온라인 동기화':'BOGUNON 온라인 할 일'}</h3><p>모바일과 같은 온라인 업무입니다. 로컬 업무·Google Calendar는 별도로 유지됩니다.</p>
  {!identity&&<p>BOGUNON 계정을 연결해 주세요.</p>}
  {view?.stale&&<p role="alert">마지막 조회입니다. 연결을 확인하고 새로고침해 주세요.</p>}
  <button disabled={busy} type="button" onClick={()=>void refresh()}>온라인 업무 새로고침</button>
  <button disabled={busy||!identity} type="button" onClick={()=>void refresh(true)}>대기 요청 재시도</button>
  {pending.length>0&&<p role="status">대기 {pending.filter(p=>p.state==='pending').length} · 검토 필요 {pending.filter(p=>p.state==='conflict').length}. 충돌 항목은 모바일의 최신 내용을 확인해 주세요.</p>}
  {pending.filter(p=>p.state==='conflict').map(p=><button key={p.operation.operationId} disabled={busy||!identity} type="button" onClick={()=>{void (async()=>{if(!identity||!await confirm({title:'동기화 충돌 검토',message:'서버의 최신 상태를 유지하고 이 실패한 변경을 닫을까요? 수정하려면 최신 항목을 다시 열어 주세요.',action:'서버 상태 유지'}))return;const result=await window.electronWorkItems!.resolve({identity,operationId:p.operation.operationId});if(result.ok){setView(result.data);choose(null);}else setMessage(result.message);})();}}>서버 기준으로 충돌 해제</button>)}
  {message&&<p role="status">{message}</p>}
  {!queueOnly&&<><form onSubmit={e=>{e.preventDefault();void submit('save');}}><fieldset disabled={blocked} className="td2-task-fields"><legend>{selected?'온라인 업무 수정':'온라인 업무 등록'}</legend>
   <label>온라인 업무 제목<input required maxLength={120} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
   <label>온라인 업무 날짜<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label>
   <label>온라인 업무 마감일<input type="date" value={form.due} onChange={e=>setForm({...form,due:e.target.value})}/></label>
   <label>온라인 업무 메모<textarea maxLength={4000} value={form.memo} onChange={e=>setForm({...form,memo:e.target.value})}/></label>
   <label>온라인 업무 상태<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{Object.entries(statusLabels).map(([status,label])=><option key={status} value={status}>{label}</option>)}</select></label>
   <button type="submit">온라인 업무 저장</button>{selected&&<button type="button" onClick={()=>void submit('delete')}>온라인 업무 삭제</button>}
  </fieldset></form><button disabled={busy} type="button" onClick={()=>{void canLeave().then(ok=>{if(ok)choose(null);});}}>새 온라인 업무</button>
  <ul aria-label="온라인 업무 목록">{view?.snapshot?.tasks.map(row=><li key={row.id}><span>{row.title} · {statusLabels[String(row.status)]??'상태 확인 필요'}</span><button disabled={busy} type="button" onClick={()=>{void canLeave().then(ok=>{if(ok)choose(row);});}}>온라인 업무 수정</button><button type="button" disabled={busy||!!view.stale||!!row.recurrence_frequency||!!row.recurrence_source_id||pending.some(p=>p.operation.id===row.id)} onClick={()=>void submit('complete',row)}>{row.status==='completed'?'완료 취소':'완료'}</button></li>)}</ul></>}
 </section>;
}
