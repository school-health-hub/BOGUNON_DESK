import {useEffect,useRef,useState} from 'react';
import {bogunonDraftOf,bogunonRestricted,validateBogunonDraft,type BogunonIdentity,type BogunonRow} from '../../bogunon-calendar-protocol';
import {submitBogunonWrite} from './BogunonCalendarRuntime';
import {useWorkConfirmation} from '../WorkConfirmation';
export function BogunonEventEditor({row,identity,readOnly,onChange,onDraftState}:Readonly<{row:BogunonRow;identity:BogunonIdentity|null;readOnly:boolean;onChange:()=>void;onDraftState:(state:{dirty:boolean;busy:boolean})=>void}>){
 const [draft,setDraft]=useState(()=>bogunonDraftOf(row)),[pending,setPending]=useState(false),[message,setMessage]=useState('');
 const confirm=useWorkConfirmation(),lock=useRef(false),live=useRef(true);
 const operationRef=useRef<{key:string;id:string}|null>(null);
 const identityRef=useRef(identity);identityRef.current=identity;
 const dirty=JSON.stringify(draft)!==JSON.stringify(bogunonDraftOf(row));
 const blocked=readOnly||bogunonRestricted(row)||identity?.accountId!==row.user_id;
 useEffect(()=>{live.current=true;return()=>{live.current=false;onDraftState({dirty:false,busy:false});};},[onDraftState]);
 useEffect(()=>onDraftState({dirty,busy:pending}),[onDraftState,dirty,pending]);
 async function write(action:'patch'|'delete'){
  if(blocked||lock.current||!identity)return;
  lock.current=true;setPending(true);setMessage('');
  try{
   if(action==='delete'&&!await confirm({title:'BOGUNON 일정 삭제',message:'온라인 BOGUNON 앱에서도 이 일정이 삭제됩니다. 선택한 일정만 삭제할까요?',action:'일정 삭제',danger:true}))return;
   if(!live.current||identityRef.current?.accountId!==identity.accountId||identityRef.current?.epoch!==identity.epoch)return;
   const key=JSON.stringify([action,row.id,row.sync_version,draft]);
   if(!operationRef.current||operationRef.current.key!==key)operationRef.current={key,id:crypto.randomUUID()};
   const version=row.sync_version?{expectedVersion:row.sync_version,operationId:operationRef.current.id}:{};
   if(action==='delete')await submitBogunonWrite({...identity,action,eventId:row.id,expectedUpdatedAt:row.updated_at,...version});
   else await submitBogunonWrite({...identity,action,eventId:row.id,expectedUpdatedAt:row.updated_at,draft:validateBogunonDraft(draft)});
   if(live.current&&identityRef.current?.accountId===identity.accountId&&identityRef.current?.epoch===identity.epoch)onChange();
  }catch(error){if(live.current)setMessage(error instanceof Error?error.message:'BOGUNON 요청에 실패했습니다.');}
  finally{lock.current=false;if(live.current)setPending(false);}
 }
 return <form onSubmit={event=>{event.preventDefault();void write('patch');}}>
  <h2>{row.title} · BOGUNON 온라인</h2>
  {blocked&&<p role="status">{bogunonRestricted(row)?'반복·프로젝트·실무·운동·대회 연결을 보호해야 하는 일정입니다. 연결 관계 보호를 위해 BOGUNON 앱에서 수정·삭제하세요.':'계정·권한·서버 버전 또는 연결 상태가 바뀌었습니다. 다시 조회하고 열어 주세요.'}</p>}
  {message&&<p role="alert">{message}</p>}
  <fieldset disabled={blocked||pending}><legend>BOGUNON 온라인 일정</legend>
   <label>BOGUNON 일정 제목<input required maxLength={120} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
   <p>업무 영역: {row.area} · 원래 일정의 분류·반복·연결·메모는 자동 변경하지 않습니다.</p>
   <label><input type="checkbox" checked={draft.allDay} onChange={e=>setDraft({...draft,allDay:e.target.checked,startTime:e.target.checked?null:'09:00',endTime:e.target.checked?null:'10:00'})}/>BOGUNON 종일 일정</label>
   <label>BOGUNON 시작 날짜<input required type="date" value={draft.startDate} onChange={e=>setDraft({...draft,startDate:e.target.value})}/></label>
   <label>BOGUNON 종료 날짜<input required type="date" value={draft.endDate} onChange={e=>setDraft({...draft,endDate:e.target.value})}/></label>
   {!draft.allDay&&<><label>BOGUNON 시작 시각 KST<input required type="time" step="any" value={draft.startTime??''} onChange={e=>setDraft({...draft,startTime:e.target.value})}/></label>
    <label>BOGUNON 종료 시각 KST (미지정 가능)<input type="time" step="any" value={draft.endTime??''} onChange={e=>setDraft({...draft,endTime:e.target.value||null})}/></label></>}
   <label>BOGUNON 장소<input maxLength={200} value={draft.location} onChange={e=>setDraft({...draft,location:e.target.value})}/></label>
   <label>BOGUNON 설명<textarea rows={5} maxLength={4000} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
   <div className="lc-actions"><button type="submit">BOGUNON 일정 저장</button><button type="button" onClick={()=>void write('delete')}>BOGUNON 일정 삭제</button></div>
  </fieldset>
 </form>;
}
