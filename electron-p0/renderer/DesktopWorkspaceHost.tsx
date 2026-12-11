import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import type {DesktopWorkspaceApi,DesktopConnectionStatus} from '../workspace-desktop-protocol';
import type {WorkspaceWebApi} from '../workspace-web-protocol';
import {WorkspaceHeader,WorkspaceShell} from './ui/WorkspaceShell';
import {SchoolClientStore} from '../../school-workspace/school02/core/client-store';
import {productBridges} from '../../school-workspace/school05/ui/bridges';
import {TaskClientStore} from '../../school-workspace/school03/core/client-store';
import {TaskBoard} from '../../school-workspace/school03/ui/TaskBoard';
import {ActivityStore} from '../../school-workspace/school04/core/client-store';
import {ActivityWorkspace} from '../../school-workspace/school04/ui/ActivityWorkspace';
import {InventoryWorkspace} from '../../school-workspace/school07/ui/InventoryWorkspace';
import {DesktopInstructorWorkspace} from './DesktopInstructorWorkspace';
import './workspace-web.css';
const labels={home:'학교 공동 업무',events:'공유 일정',tasks:'공동 업무',notes:'인수인계',inventory:'공동 물품관리',instructor:'보건지원강사 관리'};
type Tab=keyof typeof labels;
function Tasks({api,school}:{api:DesktopWorkspaceApi;school:string}){const[store]=useState(()=>new TaskClientStore(productBridges(api).tasks));return <TaskBoard store={store} school={school}/>;}
function Activity({api,school,tab,onTasks}:{api:DesktopWorkspaceApi;school:string;tab:'home'|'events'|'notes';onTasks:()=>void}){const[store]=useState(()=>new ActivityStore(productBridges(api).activity));return <ActivityWorkspace store={store} school={school} tab={tab} onTasks={onTasks}/>;}
export function DesktopWorkspaceHost({api,web,onClose}:{api:DesktopWorkspaceApi;web?:WorkspaceWebApi;onClose:()=>void}){
 const[revision,setRevision]=useState(0);
 useEffect(()=>api.onChanged(()=>setRevision(v=>v+1)),[api]);
 return <Connected key={revision} api={api} web={web} onClose={onClose}/>;
}
function Connected({api,web,onClose}:{api:DesktopWorkspaceApi;web?:WorkspaceWebApi;onClose:()=>void}){
 const[bridges]=useState(()=>productBridges(api)),[store]=useState(()=>new SchoolClientStore(bridges.school));
 const state=useSyncExternalStore(store.subscribe,store.snapshot,store.snapshot);
 const[status,setStatus]=useState<DesktopConnectionStatus>(),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[tab,setTab]=useState<Tab>('home');
 const pending=useRef(false),live=useRef(false),refreshQueued=useRef(false);
 const refresh=useCallback(async()=>{
  if(pending.current){refreshQueued.current=true;return;}pending.current=true;if(live.current)setBusy(true);
  try{const s=await api.status();if(!live.current)return;setStatus(s);if(s.connected)await store.command('state');}
  catch{if(live.current)setMessage('학교 서버 연결을 확인하지 못했습니다. 개인 자료는 유지됩니다.');}
  finally{pending.current=false;if(live.current){setBusy(false);if(refreshQueued.current){refreshQueued.current=false;void refresh();}}}
 },[api,store]);
 useEffect(()=>{live.current=true;void refresh();const focus=()=>{if(document.visibilityState==='visible')void refresh();};window.addEventListener('focus',focus);return()=>{live.current=false;window.removeEventListener('focus',focus);};},[refresh]);
 const selected=state.selected,role=state.workspace.context?.role,approved=state.workspace.phase==='approved'&&!!selected;
 const allowed=(id:Tab)=>role!=='HEALTH_ASSISTANT'||!selected||!status?.access?.capabilities.some(c=>c.school===selected)||id==='home'||id==='instructor'||(['events','tasks','notes'].includes(id)&&!!status.access.capabilities.find(c=>c.school===selected)?.allow.includes(id==='notes'?'handovers':id));
 const act=async(work:()=>Promise<unknown>)=>{if(pending.current)return;pending.current=true;setBusy(true);setMessage('');try{await work();}catch{setMessage('연결 또는 처리 결과를 확인하지 못했습니다. 다시 저장하기 전에 최신 자료를 조회해 주세요.');}finally{pending.current=false;if(live.current){setBusy(false);void refresh();}}};
 const account=()=>void act(async()=>{if(!web)throw Error();const r=await web.open('account');if(!r.opened)throw Error();});
 const key=selected+':'+state.workspace.context?.epoch+':'+state.workspace.context?.version+':'+role;
 return <WorkspaceShell name="school-desktop-api"><section className="desk-workspace-web" aria-label="우리 보건실 직접 연결">
 <WorkspaceHeader title="우리 보건실" context="학교 공동 업무" onBack={onClose} actions={<button type="button" disabled={busy} onClick={account}>학교·계정 관리 WEB</button>} description="WEB과 같은 서버 자료를 DESK에서 조회하고 저장합니다."/>
 <div className="desk-workspace-web-body"><p role="status">{message||status?.message||'BOGUNON 계정을 확인하고 있습니다.'}</p>
 <p>개인 일정·메모·Inventory·MY FINANCE는 공유하거나 이전하지 않습니다.</p>
 {status?.accountDiagnostic?.code&&status.accountDiagnostic.code!=='NONE'&&status.accountDiagnostic.code!=='SIGNED_IN'&&status.accountDiagnostic.code!=='WORKSPACE_READY'&&<details><summary>연결 진단 정보</summary><p>확인 단계: {status.accountDiagnostic.stage} · {status.accountDiagnostic.code}</p></details>}
 {!status?.connected?<><button type="button" disabled={busy||!status?.configured||status.accountStatus==='signingIn'||status.accountStatus==='signedIn'} onClick={()=>void act(()=>api.school.signIn({}))}>{status?.accountStatus==='signedIn'?'BOGUNON 계정 연결됨':'기존 BOGUNON 계정 연결'}</button><button type="button" disabled={busy} onClick={()=>void refresh()}>연결 다시 확인</button></>:
 <><div className="desk-workspace-native-toolbar"><label>소속 학교<select aria-label="소속 학교" disabled={busy} value={selected??''} onChange={e=>{setTab('home');void act(()=>store.command('select',{school:e.target.value}));}}><option value="">학교 선택</option>{state.self.memberships.map(m=><option key={m.school_id} value={m.school_id} disabled={m.status!=='active'}>{m.school_name}{m.status!=='active'?' · 이용 상태 확인':''}</option>)}</select></label>
 <button type="button" disabled={busy} onClick={()=>void act(()=>store.command('refresh'))}>새로고침</button><button type="button" disabled={busy} onClick={()=>void act(()=>store.command('logout'))}>BOGUNON 로그아웃</button></div>
 {state.notice&&<p role="alert">{state.notice}</p>}
 {!approved?<p>현재 계정의 승인된 학교를 선택해 주세요. 가입·초대·이용기간·관리자 변경은 WEB에서 처리합니다.</p>:
 <div key={key}><nav aria-label="학교 공동 업무 메뉴" className="desk-workspace-native-tabs">{(Object.keys(labels) as Tab[]).filter(allowed).map(id=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{labels[id]}</button>)}</nav>
 {allowed(tab)&&(tab==='tasks'?<Tasks api={api} school={selected!}/>:tab==='inventory'?<InventoryWorkspace bridge={bridges.inventory} school={selected!}/>:tab==='instructor'?<DesktopInstructorWorkspace api={api} bridge={bridges.instructor} school={selected!} role={role}/>:<Activity api={api} school={selected!} tab={tab} onTasks={()=>setTab('tasks')}/>)}
 </div>}</>}
 <aside className="desk-workspace-web-privacy"><strong>학교 및 계정 관리</strong><p>기존 자료 이전·신규 강사 초대·구성원 관리·관리자 인수인계는 WEB에서 진행합니다. 권한과 이용기간은 서버에서 매 요청 확인합니다.</p></aside>
 </div></section></WorkspaceShell>;
}
