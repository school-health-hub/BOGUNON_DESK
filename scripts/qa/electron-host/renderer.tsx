import {useRendererExitGuard} from '../../../src/components/workspace/RendererExitGuard';
import {LocalTaskComposer} from '../../../electron-p0/renderer/local-tasks/LocalTaskComposer';
import {useState,useEffect,useRef,Suspense,Component,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {WidgetSessionProvider} from '../../../src/dashboard/WidgetSessionContext';
import {LocalWorkspaceProvider} from '../../../electron-p0/renderer/local-tasks/LocalWorkspaceProvider';
import {LocalCalendarProvider} from '../../../electron-p0/renderer/local-calendar/LocalCalendarProvider';
import {GoogleCalendarReadProvider} from '../../../electron-p0/renderer/google-calendar/GoogleCalendarReadProvider';
import {WorkConfirmationProvider} from '../../../electron-p0/renderer/WorkConfirmation';
import {DesktopPanelProvider} from '../../../src/components/desktop/DesktopPanelContext';
import {PersistentMemoProvider,MemoWidget} from '../../../electron-p0/renderer/adapters/PersistentMemo';
import {NativeWorkspaceProvider} from '../../../src/components/workspace/NativeWorkspaceContext';
import {updateWorkRegistry} from '../../../src/components/workspace/UpdateWorkGuard';
import {OfficialDocumentWorkspace} from '../../../src/official-document/OfficialDocumentWorkspace';
import {OfficialAiWorkflow} from '../../../electron-p0/renderer/official-document/OfficialAiWorkflow';
import {PurchaseSession} from '../../../electron-p0/renderer/purchase/PurchaseSession';
import {NewsletterStudio} from '../../../src/newsletter/NewsletterStudio';
import {InventoryHost} from '../../../electron-p0/renderer/inventory-preview/InventoryHost';
import {FinanceHost} from '../../../electron-p0/renderer/finance/FinanceHost';
import {EducationVideoFinder} from '../../../src/education-video/EducationVideoFinder';
import {LocalTasksPanel} from '../../../electron-p0/renderer/local-tasks/LocalTasksPanel';
import {LocalCalendarPanel} from '../../../electron-p0/renderer/local-calendar/LocalCalendarPanel';
import {AiSettings} from '../../../electron-p0/renderer/ai/AiTools';
import {SurfaceSettings} from '../../../electron-p0/renderer/SurfaceSettings';
import {Sudari} from '../../../electron-p0/renderer/palette/sudari/Sudari';
import {TodayTasksWidget} from '../../../src/widgets/TodayTasksWidget';
import {CalendarWidget} from '../../../src/widgets/CalendarWidget';
import {WorkFoldersContent,useWorkFolders} from '../../../electron-p0/renderer/work-folders/WorkFolders';
import {RecordHelperHost} from '../../../electron-p0/renderer/record-helper/RecordHelperHost';
import {WidgetFrame} from '../../../src/components/dashboard/WidgetFrame';
import type {WidgetType} from '../../../src/dashboard/types';
import '../../../src/styles/desktop-workspace.css';
import '../../../electron-p0/renderer/td2-workspace.css';
import '../../../electron-p0/renderer/design-07.css';
import '../../../electron-p0/renderer/palette/palette.css';
import '../../../electron-p0/renderer/design-polish.css';
import '../../../electron-p0/renderer/palette/desktop-board.css';
import '../../../electron-p0/renderer/palette/palette-final04.css';
import '../../../src/styles/base.css';
import '../../../src/styles/dashboard.css';
import '../../../src/styles/components.css';
import '../../../electron-p0/renderer/p0.css';
import '../../../electron-p0/renderer/soft-rose.css';
import '../../../electron-p0/renderer/native-workspace.css';
import '../../../electron-p0/renderer/palette/modern-rose.css';
import '../../../electron-p0/renderer/palette/task-calendar.css';
class Boundary extends Component<{children:ReactNode},{error:string}>{state={error:''};static getDerivedStateFromError(e:Error){return {error:e.message};}render(){return this.state.error?<p role="alert" data-host-boundary>Host integration error: {this.state.error}</p>:this.props.children;}}
function Folders({onClose}:{onClose:()=>void}){const state=useWorkFolders();return <WorkFoldersContent state={state} onClose={onClose}/>;}
const modules=['composer','memo','official','tasks','calendar','newsletter','purchase','inventory','finance','finder','widgets','sudari','ai','settings','folders','record','account'];
function WidgetHost(){
 const rows:[WidgetType,ReactNode][]=[['monthly-calendar',<CalendarWidget modern/>],['today-tasks',<TodayTasksWidget modern/>],['quick-memo',<MemoWidget compact/>]];
 return <div className="desktop-palette workspace-shell modern-rose-workspace is-view-mode"><div className="desktop-widget-grid qa-widget-grid">{rows.map(([type,content])=><div key={type} data-widget-type={type} style={{height:type==='quick-memo'?220:420,minWidth:0}}><WidgetFrame widget={{id:'qa-'+type,type,x:0,y:0,w:5,h:6,visible:true}} content={content} isEditing={false} isSelected={false} onHide={()=>{}} onSelect={()=>{}}/></div>)}</div></div>;
}
if(!window.electronWork&&window.electronPalette){Object.defineProperty(window,'electronWork',{value:{tasks:(window as unknown as {electronPaletteTasks:import('../../../electron-p0/protocol').WorkBridge['tasks']}).electronPaletteTasks,events:(window as unknown as {electronPaletteCalendarEvents:import('../../../electron-p0/local-events').LocalEventsBridge}).electronPaletteCalendarEvents,memo:{read:()=>window.electronPalette.readMemo(),write:(d:Parameters<typeof window.electronPalette.writeMemo>[0])=>window.electronPalette.writeMemo(d)}} as unknown as import('../../../electron-p0/protocol').WorkBridge});}
function Host(){
 const exitMode=new URLSearchParams(location.search).get('exitMode');
 const exitGuard=useRendererExitGuard(exitMode==='silent'?undefined:window.electronWorkExit,{prepare:async()=>{if(exitMode==='error')throw Error('Synthetic guard failure');return !pending;}});
 const [guardCount,setGuardCount]=useState(updateWorkRegistry.pending().length);
 useEffect(()=>{setGuardCount(updateWorkRegistry.pending().length);return updateWorkRegistry.subscribe(()=>setGuardCount(updateWorkRegistry.pending().length));},[]);
 useEffect(()=>{if(exitMode==='silent')void window.electronWorkExit?.ready(true);},[exitMode]);
 const closeRef=useRef<(()=>void)|null>(null);
 const [view,setView]=useState({width:innerWidth,height:innerHeight});
 useEffect(()=>{const update=()=>setView({width:innerWidth,height:innerHeight});addEventListener('resize',update);return()=>removeEventListener('resize',update);},[]);
 const [module,setModule]=useState(new URLSearchParams(location.search).get('module')||'official'),[message,setMessage]=useState(''),[pending,setPending]=useState(false);
 useEffect(()=>{const active=module==='widgets'||module==='sudari';for(const name of ['design-07-candidate','desktop-palette-root'])document.body.classList.toggle(name,active);return()=>{document.body.classList.remove('design-07-candidate','desktop-palette-root');};},[module]);
 const open=(next:string)=>{if(updateWorkRegistry.pending().length||pending){setMessage('HOST: 미저장 자료 보호 — 기존 모듈에서 저장 또는 취소하세요.');return;}setModule(next);setMessage('');};
 const close=()=>setModule('home');
 useEffect(()=>window.electronP0?.onToolCloseRequested?.(()=>{closeRef.current?.();}),[]);

 const panels={notify:setMessage,openInbox:()=>open('tasks'),openQuickAddTask:()=>open('tasks'),openBogunonTask:async()=>open('tasks'),openQuickAddEventForDate:()=>open('calendar'),openCalendarDay:()=>open('calendar'),openQuickAddFromMemo:()=>open('tasks'),openQuickMemoUrl:async()=>setMessage('External URL BLOCKED in Host'),runDesktopAction:async()=>{},workFolderFavorites:[],openWorkFolderFavorite:async()=>{}};
 return <WorkConfirmationProvider><WidgetSessionProvider><LocalWorkspaceProvider><LocalCalendarProvider><GoogleCalendarReadProvider source={null}><PersistentMemoProvider><DesktopPanelProvider {...panels}><NativeWorkspaceProvider native={true} closeRef={closeRef}>
  <header className="qa-host-header"><strong>Electron Development Test Host</strong><span>합성 자료 · 실제 Main/Preload/IPC · 운영 앱 아님</span><nav>{modules.map(id=><button key={id} onClick={()=>open(id)}>{id}</button>)}</nav></header>
  <p role="status" data-host-message>{message||exitGuard.notice}</p><output data-host-pending-count={guardCount}/>
  <main className="qa-host-body" data-host-module={module}><Boundary key={module}><Suspense fallback={<p>제품 모듈 준비 중</p>}>
   {module==='official'&&<OfficialDocumentWorkspace onClose={close} renderAiWorkflow={context=><OfficialAiWorkflow context={context} onSettings={()=>open('ai')}/>}/>}
   {module==='composer'&&<LocalTaskComposer onClose={close}/>}
   {module==='memo'&&<MemoWidget compact/>}
   {module==='tasks'&&<LocalTasksPanel request={{key:'qa-host'}} onClose={close}/>}
   {module==='calendar'&&<LocalCalendarPanel onClose={close}/>}
   {module==='newsletter'&&<NewsletterStudio onClose={close} onPendingChange={setPending}/>}

   {module==='inventory'&&<InventoryHost mode="local" onModeChange={()=>{}} onClose={close}/>}
   {module==='finance'&&<FinanceHost onClose={close}/>}
   {module==='finder'&&<EducationVideoFinder onClose={close}/>}
   {module==='widgets'&&<WidgetHost/>}
   {module==='sudari'&&<div className="desktop-palette" style={{height:440}}><Sudari blocked={false} controls={null} view={view} openTasks={async()=>open('tasks')} openCalendar={async()=>open('calendar')} openDesk={async()=>open('official')}/></div>}
   {module==='ai'&&<AiSettings/>}
   {module==='settings'&&<SurfaceSettings appearance={<p>전체 화면 설정 연결 NOT RUN — 승인된 제품 디자인 유지</p>} widgets={<p>widgets Host에서 검수</p>} dock={<p>네이티브 Dock NOT RUN</p>} about={<p>합성 전용 개발 Host</p>} ai={<AiSettings/>} saveStatus="QA 전용 격리 저장"/>}
   {module==='folders'&&<Folders onClose={close}/>}
   {module==='record'&&<RecordHelperHost onClose={close} onOpenAiSettings={()=>open('ai')}/>}
   {module==='account'&&<section><h1>계정·외부 연동 BLOCKED</h1><p>운영 계정·OAuth·실제 외부 API를 이 Host에 연결하지 않습니다. 실제 서비스 검증 NOT RUN.</p></section>}
  </Suspense></Boundary>{!window.electronPalette&&<Boundary><Suspense fallback={<p>구매 도우미 준비 중</p>}><PurchaseSession open={module==='purchase'} onClose={close}/></Suspense></Boundary>}</main>
 </NativeWorkspaceProvider></DesktopPanelProvider></PersistentMemoProvider></GoogleCalendarReadProvider></LocalCalendarProvider></LocalWorkspaceProvider></WidgetSessionProvider></WorkConfirmationProvider>;
}
document.body.classList.add('electron-soft-rose');
createRoot(document.getElementById('root')!).render(<Host/>);
