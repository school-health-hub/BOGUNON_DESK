import {useEffect,useRef,useState} from 'react';
import {Settings2,X,CalendarDays,FileText,ListTodo,Plus} from 'lucide-react';
import type {SkillId,SkillReply} from '../../../skill-protocol';
import {todayView} from '../../skills/today';
import {findLocalWork,type LocalRoute} from './local-routing';
const unwrap=<T,>(value:SkillReply<T>)=>{if(!value.ok)throw Error(value.error.code);return value.data;};
export function CompactWorkspace({input,onInput,onSkill,onAll,onHistory,onSettings,onMore,onClose,onCalendar,onTasks}:{input:string;onInput:(value:string)=>void;onSkill:(id:SkillId)=>void;onAll:()=>void;onHistory:()=>void;onSettings:()=>void;onMore:()=>void;onClose:()=>void;onCalendar:()=>void;onTasks:()=>void}){
 const [page,setPage]=useState<'home'|'writing'|'official'|'today'|'clarify'>('home'),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[today,setToday]=useState<ReturnType<typeof todayView>|null>(null);
 const composing=useRef(false),live=useRef(true),epoch=useRef(0),lock=useRef(false);
 useEffect(()=>{live.current=true;return()=>{live.current=false;epoch.current++;if(lock.current)void window.electronSkills?.cancel();};},[]);
 const cancel=()=>{epoch.current++;lock.current=false;setBusy(false);setNotice('실행을 취소했습니다. 입력은 유지됩니다.');void window.electronSkills?.cancel();};
 const route=async(result:LocalRoute)=>{
  if(lock.current)return;
  setNotice('');
  if(result.kind==='unsupported'){setNotice('현재 지원하지 않는 요청이에요. 전체 업무에서 지원 범위를 확인해 주세요.');return;}
  if(result.kind==='calendar'){onCalendar();return;}if(result.kind==='tasks'){onTasks();return;}
  if(result.kind==='skill'){
   if(result.id!=='sudari.today'){onSkill(result.id);return;}
   const api=window.electronSkills;if(!api){setNotice('이 환경에서는 업무 연결을 사용할 수 없어요.');return;}
   lock.current=true;setBusy(true);const ticket=++epoch.current;
   try{const grant=unwrap(await api.prepare('sudari.today',{}));if(!live.current||ticket!==epoch.current)return;const run=unwrap(await api.execute(grant.grant));if(live.current&&ticket===epoch.current&&run.result.kind==='today'){setToday(todayView(run.result.tasks,run.result.events,new Date()));setPage('today');}}
   catch{if(live.current&&ticket===epoch.current)setNotice('업무를 열지 못했어요. 비활성화 상태나 다른 실행을 확인해 주세요.');}
   finally{if(ticket===epoch.current){lock.current=false;if(live.current)setBusy(false);}}return;
  }
  setPage(result.kind==='writing'?'writing':result.kind==='official'?'official':'clarify');
 };
 return <div className="sudari-compact" aria-label="컴팩트 업무 비서">
  <header><strong>수다리</strong><div><button aria-label="수다리 설정 열기" onClick={onSettings}><Settings2 size={18}/></button><button aria-label="수다리 패널 닫기" onClick={onClose}><X size={18}/></button></div></header>
  <p className="compact-greeting">선생님, 무엇을 도와드릴까요?</p>
  {page==='home'?<>
   <label className="compact-input-label" htmlFor="sudari-work-input">업무 찾기</label>
   <textarea id="sudari-work-input" aria-label="자연어 업무 찾기" placeholder="예: 오늘 할 일 뭐 있어?" rows={2} maxLength={1000} value={input} onChange={e=>onInput(e.target.value)} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;}} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!composing.current&&!e.nativeEvent.isComposing){e.preventDefault();void route(findLocalWork(input));}}}/>
   <button className="compact-primary" disabled={busy||!input.trim()} onClick={()=>void route(findLocalWork(input))}>업무 찾기</button>
   <p className="compact-hint">기기 안에서 업무를 찾아요. AI 작성은 작성창에서 직접 입력해 주세요.</p>
   <div className="compact-quick" role="group" aria-label="빠른 업무">
    <button disabled={busy} onClick={()=>void route({kind:'skill',id:'sudari.today'})}><ListTodo size={18}/><span>오늘의 업무</span></button>
    <button disabled={busy} onClick={()=>setPage('writing')}><FileText size={18}/><span>문서 작성</span></button>
    <button disabled={busy} onClick={()=>setPage('official')}><FileText size={18}/><span>공문 정리</span></button>
    <button disabled={busy} onClick={()=>onSkill('sudari.task-draft')}><Plus size={18}/><span>할 일 등록</span></button>
   </div>
  </>:<div className="compact-detail">
   <button onClick={()=>{setPage('home');setNotice('');}}>← 처음으로</button>
   <h3>{page==='writing'?'문서 작성':page==='official'?'공문 정리':page==='today'?'오늘의 업무':'어떤 업무를 찾으세요?'}</h3>
   {page==='writing'&&<><p>작성창에서 내용을 직접 입력해 주세요.</p><button onClick={()=>onSkill('sudari.write')}>글쓰기 도와줘</button><button onClick={()=>onSkill('sudari.official-draft')}>기안문 초안</button><button onClick={()=>onSkill('sudari.family-letter')}>안내문·가정통신문</button></>}
   {page==='official'&&<><button onClick={()=>onSkill('sudari.document-review')}>AI 없이 핵심정리</button><button onClick={()=>onSkill('sudari.official-summary')}>지원 업무 항목 AI 요약</button><p>일반 공문 전체·이미지·첨부 분석은 지원하지 않아요.</p></>}
   {page==='clarify'&&<><p>여러 뜻으로 읽히거나 지원 범위가 불명확해요. 업무를 선택해 주세요.</p><button onClick={()=>void route({kind:'skill',id:'sudari.today'})}>오늘의 업무</button><button onClick={()=>setPage('writing')}>문서 작성</button><button onClick={()=>setPage('official')}>공문 정리</button><button onClick={()=>onSkill('sudari.task-draft')}>할 일 등록</button></>}
   {page==='today'&&today&&<><p>{today.day} · 한국 날짜</p><div className="compact-counts"><span>오늘 수행 <b>{today.counts.scheduled}</b></span><span>오늘 마감 <b>{today.counts.due}</b></span><span>긴급 <b>{today.counts.urgent}</b></span><span>기한 초과 <b>{today.counts.overdue}</b></span></div><p>완료 제외 · 상세 목록은 기존 화면에서 확인해요.</p><button onClick={onTasks}>할 일 목록 열기</button><button onClick={onCalendar}><CalendarDays size={16}/> 일정 열기</button></>}
  </div>}
  <div className="compact-status" role="status">{busy?'업무를 확인하고 있어요.':notice}{busy&&<button onClick={cancel}>취소</button>}</div>
  <footer><button onClick={onAll}>전체 업무</button><button onClick={onHistory}>실행 기록</button><button onClick={onSettings}>설정</button><button onClick={onMore} aria-label="수다리 더보기">···</button></footer>
 </div>;
}
