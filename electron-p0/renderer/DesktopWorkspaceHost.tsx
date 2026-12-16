import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import type {DesktopWorkspaceApi,DesktopConnectionStatus} from '../workspace-desktop-protocol';
import type {WorkspaceWebApi} from '../workspace-web-protocol';
import {WorkspaceShell} from './ui/WorkspaceShell';
import {SchoolClientStore} from '../../school-workspace/school02/core/client-store';
import {productBridges} from '../../school-workspace/school05/ui/bridges';
import {TaskClientStore} from '../../school-workspace/school03/core/client-store';
import {TaskBoard} from '../../school-workspace/school03/ui/TaskBoard';
import {ActivityStore} from '../../school-workspace/school04/core/client-store';
import {ActivityWorkspace} from '../../school-workspace/school04/ui/ActivityWorkspace';
import {DesktopInstructorWorkspace} from './DesktopInstructorWorkspace';
import {ArrowLeft,ExternalLink,House,CalendarDays,ListTodo,NotebookPen,Package,Users,School,RefreshCw,LogOut,CheckCircle2,Pill,HeartPulse,Siren} from 'lucide-react';
import {SchoolHealthTools} from './SchoolHealthTools';
import type {HealthRequest} from '../workspace-health-protocol';
import {WorkspaceConnectionCard} from './WorkspaceConnectionCard';
import {WorkspaceHome} from './WorkspaceHome';
import {preferredSchool,preferenceKey,roleLabel} from './workspace-home-model';
import './workspace-web.css';
import './workspace-mint.css';
import './workspace-rose.css';
const labels={home:'보건실 홈',events:'공유 일정',tasks:'공동 업무',notes:'인수인계',inventory:'물품·의약품 관리',instructor:'보건지원강사 관리',medicine:'의약품 관리',eventHealth:'행사 보건지원',aed:'AED 및 안전점검'};
const icons={home:House,events:CalendarDays,tasks:ListTodo,notes:NotebookPen,inventory:Package,instructor:Users,medicine:Pill,eventHealth:Siren,aed:HeartPulse};
type Tab=keyof typeof labels;
function Tasks({api,school}:{api:DesktopWorkspaceApi;school:string}){const[store]=useState(()=>new TaskClientStore(productBridges(api).tasks));return <TaskBoard store={store} school={school}/>;}
function Activity({api,school,tab,onTasks}:{api:DesktopWorkspaceApi;school:string;tab:'home'|'events'|'notes';onTasks:()=>void}){const[store]=useState(()=>new ActivityStore(productBridges(api).activity));return <ActivityWorkspace store={store} school={school} tab={tab} onTasks={onTasks}/>;}
export function DesktopWorkspaceHost({api,web,onOpenPersonal,onClose,initialInventory=false}:{onOpenPersonal?:()=>void;initialInventory?:boolean;api:DesktopWorkspaceApi;web?:WorkspaceWebApi;onClose:()=>void}){
 const[revision,setRevision]=useState(0);
 useEffect(()=>api.onChanged(()=>setRevision(v=>v+1)),[api]);
 return <Connected onOpenPersonal={onOpenPersonal} initialInventory={initialInventory} key={revision} api={api} web={web} onClose={onClose}/>;
}
function Connected({api,web,onOpenPersonal,onClose,initialInventory=false}:{onOpenPersonal?:()=>void;initialInventory?:boolean;api:DesktopWorkspaceApi;web?:WorkspaceWebApi;onClose:()=>void}){
 const[bridges]=useState(()=>productBridges(api)),[store]=useState(()=>new SchoolClientStore(bridges.school));
 const state=useSyncExternalStore(store.subscribe,store.snapshot,store.snapshot);
 const[status,setStatus]=useState<DesktopConnectionStatus>(),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[tab,setTab]=useState<Tab>(initialInventory?'inventory':'home');
 const pending=useRef(false),live=useRef(false);
 const refresh=useCallback(async()=>{
  if(pending.current)return;pending.current=true;if(live.current)setBusy(true);setMessage('');
  try{const s=await api.status();if(!live.current)return;setStatus(s);if(s.connected)await store.command('state');}
  catch{if(live.current){setStatus(undefined);setMessage('학교 서버 연결을 확인하지 못했습니다. 개인 자료는 유지됩니다.');}}
  finally{pending.current=false;if(live.current)setBusy(false);}
 },[api,store]);
 useEffect(()=>{live.current=true;void refresh();const focus=()=>{if(document.visibilityState==='visible')void refresh();};window.addEventListener('focus',focus);return()=>{live.current=false;window.removeEventListener('focus',focus);};},[refresh]);
 const selected=state.selected,role=state.workspace.context?.role,approved=status?.connected===true&&state.workspace.phase==='approved'&&!!selected;
 const allowed=(id:Tab)=>['eventHealth','aed'].includes(id)?true:(id==='inventory'||id==='medicine')&&role==='HEALTH_ASSISTANT'?state.workspace.context?.permissions?.includes('inventory.read')===true:role!=='HEALTH_ASSISTANT'||!selected||!status?.access?.capabilities.some(c=>c.school===selected)||id==='home'||id==='instructor'||(['events','tasks','notes'].includes(id)&&!!status.access.capabilities.find(c=>c.school===selected)?.allow.includes(id==='notes'?'handovers':id));
 const act=async(work:()=>Promise<unknown>)=>{if(pending.current)return;pending.current=true;setBusy(true);setMessage('');try{await work();}catch{setMessage('연결 또는 처리 결과를 확인하지 못했습니다. 다시 저장하기 전에 최신 자료를 조회해 주세요.');}finally{pending.current=false;if(live.current)setBusy(false);}};
 const account=()=>void act(async()=>{if(!web)throw Error();const r=await web.open('account');if(!r.opened)throw Error();});
 const attempted=useRef<string|undefined>(undefined);
 const selectionKey=preferenceKey(status?.connected?status.userId:undefined);
 const chooseSchool=async(school:string)=>{setTab(tab==='inventory'?'inventory':'home');await store.command('select',{school});if(selectionKey&&store.snapshot().selected===school&&store.snapshot().workspace.phase==='approved'){try{localStorage.setItem(selectionKey,school);}catch{/* A preference failure must not block server-authorized school access. */}}};
 useEffect(()=>{
  if(!status?.connected||busy)return;
  let remembered:string|null=null;try{if(selectionKey)remembered=localStorage.getItem(selectionKey);}catch{}
  const next=preferredSchool(state.self.memberships,selected,remembered);
  if(!next||next===selected||attempted.current===next)return;
  attempted.current=next;void act(()=>chooseSchool(next));
 },[status?.connected,busy,state.self.memberships,selected,selectionKey]);
 const healthRequest=useCallback<HealthRequest>(async(method,input)=>{
  const call=api.health?.[method];if(!call)throw Object.assign(Error('공동 보건실 연계 버전을 확인해 주세요.'),{code:'CLOSED'});
  const reply=await call(input);if(!reply.ok)throw Object.assign(Error(reply.error?.message??'학교 자료 처리 결과를 확인하지 못했습니다.'),{code:reply.error?.code??'NETWORK'});
  return reply.value;
 },[api]);
 const archive=()=>void act(async()=>{if(!web)throw Error();const r=await web.open('archive');if(!r.opened)throw Error();});
 const key=selected+':'+state.workspace.context?.epoch+':'+state.workspace.context?.version+':'+role;
 const current=state.self.memberships.find(m=>m.school_id===selected);
 return <WorkspaceShell name="school-desktop-api"><section className="desk-workspace-web desk-school-mint desk-school-rose" aria-label="우리 보건실 직접 연결">
 <header className="mint-header"><div className="mint-brand" aria-label="BOGUNON DESK"><span aria-hidden="true">B</span><b>BOGUN<span>ON</span> DESK</b></div><div className="mint-title"><h1>우리 보건실</h1><span>학교 공동 업무 공간</span></div><div className="mint-header-actions"><button type="button" onClick={onClose}><ArrowLeft size={16}/>보건 업무로</button><button type="button" disabled={busy} onClick={account}><ExternalLink size={16}/>학교·계정 관리</button></div></header>
 {status?.connected&&<div className="mint-schoolbar"><School size={22} aria-hidden="true"/><label>소속 학교{state.self.memberships.length===1&&current?<strong className="mint-single-school">{current.school_name}</strong>:<select aria-label="소속 학교" disabled={busy} value={selected??''} onChange={e=>{attempted.current=undefined;void act(()=>chooseSchool(e.target.value));}}><option value="">학교 선택</option>{state.self.memberships.map(m=><option key={m.school_id} value={m.school_id} disabled={m.status!=='active'}>{m.school_name}{m.status!=='active'?' · 이용 상태 확인':''}</option>)}</select>}</label>{approved&&<span className="mint-role">{roleLabel(role)}</span>}<span className="mint-connection"><CheckCircle2 size={14}/>계정 연결됨</span><div className="mint-school-actions"><button type="button" aria-label="학교 새로고침" disabled={busy} onClick={()=>void act(()=>store.command('refresh'))}><RefreshCw size={16}/><span>새로고침</span></button><button type="button" aria-label="BOGUNON 로그아웃" disabled={busy} onClick={()=>void act(()=>store.command('logout'))}><LogOut size={16}/><span>로그아웃</span></button></div></div>}
 {approved&&<nav aria-label="학교 공동 업무 메뉴" className="mint-nav">{(Object.keys(labels) as Tab[]).filter(id=>id!=='medicine'&&allowed(id)).map(id=>{const Icon=icons[id];return <button type="button" key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}><Icon size={19}/><span>{labels[id]}</span></button>;})}</nav>}
 <div className="desk-workspace-web-body mint-content">
 {tab==='inventory'&&onOpenPersonal&&<div className="mint-schoolbar">
   <span>학교 공동 재고와 이 PC의 개인 재고는 따로 저장됩니다.</span>
   <button type="button" className="school-secondary" onClick={onOpenPersonal}>개인 물품관리 열기</button>
 </div>}
 {approved&&tab==='inventory'&&!allowed(tab)&&<p role="alert">이 학교의 공동 재고를 조회할 권한이 없습니다.</p>}
 {status?.connected&&message&&<p role="alert" className="mint-notice">{message} <button type="button" disabled={busy} onClick={()=>void refresh()}>다시 확인</button></p>}
 {!status?.connected?<WorkspaceConnectionCard status={status} busy={busy} message={message} onConnect={()=>void act(()=>api.school.signIn({}))} onRefresh={()=>void refresh()} onAccount={account} canOpenWeb={!!web}/>:
 <>{state.notice&&<p role="alert" className="mint-notice">{state.notice} {!approved&&<button type="button" disabled={busy} onClick={()=>void refresh()}>다시 확인</button>}</p>}{!approved?<section className="mint-connect"><h2>이용할 학교를 선택해 주세요</h2><p>학교 가입·초대와 이용 권한은 학교·계정 관리에서 확인할 수 있습니다.</p></section>:
 <div key={key} className="mint-tool">{allowed(tab)&&(tab==='home'?<WorkspaceHome api={api} school={selected!} allowed={allowed} onOpen={setTab}/>:tab==='tasks'?<Tasks api={api} school={selected!}/>:(tab==='inventory'||tab==='medicine'||tab==='eventHealth'||tab==='aed')?<SchoolHealthTools school={selected!} schoolName={current?.school_name??'선택 학교'} kind={tab==='medicine'?'medicine':tab==='eventHealth'?'event':tab==='aed'?'aed':'inventory'} inventory={bridges.inventory} request={healthRequest} onArchive={archive}/>:tab==='instructor'?<DesktopInstructorWorkspace api={api} bridge={bridges.instructor} school={selected!} role={role}/>:<Activity api={api} school={selected!} tab={tab} onTasks={()=>setTab('tasks')}/>)}</div>}</>}
 {status?.connected&&<footer className="mint-footer"><span>개인 일정·메모·물품·MY FINANCE는 공유되지 않습니다.</span><button type="button" disabled={busy} onClick={account}>학교 초대·구성원·관리자 인수인계 <ExternalLink size={13}/></button></footer>}
 </div></section></WorkspaceShell>;
}
