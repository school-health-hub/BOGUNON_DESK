import {useEffect,useState} from 'react';
import {ArrowUpRight,CalendarDays,ClipboardCheck,Megaphone,UserRound,RefreshCw} from 'lucide-react';
import type {DesktopWorkspaceApi} from '../workspace-desktop-protocol';
import {productBridges} from '../../school-workspace/school05/ui/bridges';
import type {ActivityState} from '../../school-workspace/school04/core/types';
import type {State as InstructorState} from '../../school-workspace/instructors/core/types';
import {homeSummary} from './workspace-home-model';
type Destination='events'|'tasks'|'notes'|'instructor';
const month=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');};
const dateLabel=(value:string)=>{const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'일시 확인';};
export function WorkspaceHome({api,school,allowed,onOpen}:{api:DesktopWorkspaceApi;school:string;allowed:(id:Destination)=>boolean;onOpen:(id:Destination)=>void}){
 const[activity,setActivity]=useState<ActivityState>(),[instructor,setInstructor]=useState<InstructorState>(),[loading,setLoading]=useState(true),[revision,setRevision]=useState(0);
 useEffect(()=>{let live=true;setActivity(undefined);setInstructor(undefined);setLoading(true);
 const bridges=productBridges(api);
 const activityRead=bridges.activity.command('select',{school,month:month()}).then(s=>{if(live)setActivity(s);}).catch(()=>{});
 const instructorRead=allowed('instructor')?bridges.instructor.command('read',{school,month:month()}).then(s=>{if(live)setInstructor(s);}).catch(()=>{}):Promise.resolve();
 void Promise.allSettled([activityRead,instructorRead]).then(()=>{if(live)setLoading(false);});
 return()=>{live=false;};
 // The parent remounts this view for every school, membership epoch, role and connection change.
 },[api,school,revision]);
 const summary=activity?homeSummary(activity,school):undefined;
 const unavailable=loading?'불러오는 중':'조회 확인 필요';
 const work=instructor?.phase==='ready'&&instructor.board?.school===school?instructor.board:undefined;
 const today=new Date(),todayKey=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
 const plans=(work?.plannedSchedule??work?.schedule??[]).filter(p=>p.date===todayKey);
 const workLabel=!work?unavailable:plans.length?'오늘 근무 계획 '+plans.length+'건':work.selfWork?.nextWork?'다음 근무 '+work.selfWork.nextWork.date:'오늘 근무 계획 없음';
 const cards=[
 {id:'notes' as const,icon:Megaphone,title:'미확인 전달사항',value:summary?summary.notes.length+'건':unavailable,detail:'내 확인이 필요한 인수인계'},
 {id:'events' as const,icon:CalendarDays,title:'다가오는 공유 일정',value:summary?summary.events.length+'건':unavailable,detail:'이번 달 조회 일정 기준'},
 {id:'tasks' as const,icon:ClipboardCheck,title:'내 담당 공동 업무',value:summary?summary.tasks.length+'건':unavailable,detail:'조회된 미완료 업무 기준'},
 {id:'instructor' as const,icon:UserRound,title:'강사 근무 현황',value:workLabel,detail:'근무 계획 기준 · 실제 출근 여부와 다름'}
 ].filter(c=>allowed(c.id));
 return <div className="mint-home">
 <div className="mint-section-heading"><div><span className="mint-eyebrow">SCHOOL WORKSPACE</span><h2>오늘의 우리 보건실</h2><p>지금 확인할 학교 공동 업무를 모았습니다.</p></div><button type="button" disabled={loading} onClick={()=>setRevision(v=>v+1)}><RefreshCw size={16}/>최신 내용</button></div>
 <div className="mint-metrics">{cards.map(c=><button type="button" className="mint-metric" key={c.id} onClick={()=>onOpen(c.id)}><span className={'mint-metric-icon mint-icon-'+c.id}><c.icon size={23}/></span><span className="mint-metric-copy"><span>{c.title}</span><strong>{c.value}</strong><small>{c.detail}</small></span><ArrowUpRight size={17}/></button>)}</div>
 {!loading&&!summary&&<p role="status" className="mint-notice">최신 공동 자료를 불러오지 못했습니다. 연결과 학교 권한을 확인한 뒤 새로고침해 주세요.</p>}
 <section className="mint-latest" aria-label="최신 공동 업무"><div className="mint-section-heading"><h3>공동 업무 한눈에 보기</h3><span>개인 자료와 분리된 학교 자료</span></div>
 <div className="mint-latest-grid">
 {allowed('notes')&&<article><header><Megaphone size={18}/><h4>전달사항</h4><button onClick={()=>onOpen('notes')}>전체 보기</button></header>{summary?summary.notes.length?<ul>{summary.notes.slice(0,3).map(n=><li key={n.handover_id}><strong>{n.title}</strong><small>확인 필요</small></li>)}</ul>:<p>새로 확인할 전달사항이 없습니다.</p>:<p>{unavailable}</p>}</article>}
 {allowed('events')&&<article><header><CalendarDays size={18}/><h4>공유 일정</h4><button onClick={()=>onOpen('events')}>전체 보기</button></header>{summary?summary.events.length?<ul>{summary.events.slice(0,3).map(e=><li key={e.event_id}><strong>{e.title}</strong><small>{e.all_day?'종일 · ':''}{dateLabel(e.start_at)}</small></li>)}</ul>:<p>이번 달 다가오는 일정이 없습니다.</p>:<p>{unavailable}</p>}</article>}
 {allowed('tasks')&&<article><header><ClipboardCheck size={18}/><h4>내 담당 업무</h4><button onClick={()=>onOpen('tasks')}>전체 보기</button></header>{summary?summary.tasks.length?<ul>{summary.tasks.slice(0,3).map(t=><li key={t.task_id}><strong>{t.title}</strong><small>{t.due_date?'기한 '+t.due_date:'기한 없음'} · {t.status==='IN_PROGRESS'?'진행 중':'할 일'}</small></li>)}</ul>:<p>조회된 미완료 담당 업무가 없습니다.</p>:<p>{unavailable}</p>}</article>}
 </div></section>
 </div>;
}
