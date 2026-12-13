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
import '../../../src/styles/base.css';
import '../../../src/styles/dashboard.css';
import '../../../src/styles/components.css';
import '../../../electron-p0/renderer/p0.css';
import '../../../electron-p0/renderer/soft-rose.css';
import '../../../electron-p0/renderer/native-workspace.css';
import '../../../electron-p0/renderer/palette/modern-rose.css';
class Boundary extends Component<{children:ReactNode},{error:string}>{state={error:''};static getDerivedStateFromError(e:Error){return {error:e.message};}render(){return this.state.error?<p role="alert" data-host-boundary>Host integration error: {this.state.error}</p>:this.props.children;}}
function Folders({onClose}:{onClose:()=>void}){const state=useWorkFolders();return <WorkFoldersContent state={state} onClose={onClose}/>;}
const modules=['official','tasks','calendar','newsletter','purchase','inventory','finance','finder','widgets','sudari','ai','settings','folders','record','account'];
function Host(){
 const closeRef=useRef<(()=>void)|null>(null);
 const [view,setView]=useState({width:innerWidth,height:innerHeight});
 useEffect(()=>{const update=()=>setView({width:innerWidth,height:innerHeight});addEventListener('resize',update);return()=>removeEventListener('resize',update);},[]);
 const [module,setModule]=useState(new URLSearchParams(location.search).get('module')||'official'),[message,setMessage]=useState(''),[pending,setPending]=useState(false);
 const open=(next:string)=>{if(updateWorkRegistry.pending().length||pending){setMessage('HOST: 미저장 자료 보호 — 기존 모듈에서 저장 또는 취소하세요.');return;}setModule(next);setMessage('');};
 const close=()=>setModule('home');
 useEffect(()=>window.electronP0.onAppQuitRequested?.(id=>void window.electronP0.resolveAppQuit?.(id,updateWorkRegistry.pending().length===0&&!pending)),[pending]);
 const panels={notify:setMessage,openInbox:()=>open('tasks'),openQuickAddTask:()=>open('tasks'),openBogunonTask:async()=>open('tasks'),openQuickAddEventForDate:()=>open('calendar'),openCalendarDay:()=>open('calendar'),openQuickAddFromMemo:()=>open('tasks'),openQuickMemoUrl:async()=>setMessage('External URL BLOCKED in Host'),runDesktopAction:async()=>{},workFolderFavorites:[],openWorkFolderFavorite:async()=>{}};
 return <WorkConfirmationProvider><WidgetSessionProvider><LocalWorkspaceProvider><LocalCalendarProvider><GoogleCalendarReadProvider source={null}><PersistentMemoProvider><DesktopPanelProvider {...panels}><NativeWorkspaceProvider native={true} closeRef={closeRef}>
  <header className="qa-host-header"><strong>Electron Development Test Host</strong><span>합성 자료 · 실제 Main/Preload/IPC · 운영 앱 아님</span><nav>{modules.map(id=><button key={id} onClick={()=>open(id)}>{id}</button>)}</nav></header>
  <p role="status" data-host-message>{message}</p>
  <main className="qa-host-body" data-host-module={module}><Boundary key={module}><Suspense fallback={<p>제품 모듈 준비 중</p>}>
   {module==='official'&&<OfficialDocumentWorkspace onClose={close} renderAiWorkflow={context=><OfficialAiWorkflow context={context} onSettings={()=>open('ai')}/>}/>}
   {module==='tasks'&&<LocalTasksPanel request={{key:'qa-host'}} onClose={close}/>}
   {module==='calendar'&&<LocalCalendarPanel onClose={close}/>}
   {module==='newsletter'&&<NewsletterStudio onClose={close} onPendingChange={setPending}/>}
   {module==='purchase'&&<PurchaseSession open onClose={close}/>}
   {module==='inventory'&&<InventoryHost mode="local" onModeChange={()=>{}} onClose={close}/>}
   {module==='finance'&&<FinanceHost onClose={close}/>}
   {module==='finder'&&<EducationVideoFinder onClose={close}/>}
   {module==='widgets'&&<div className="modern-rose-workspace qa-widget-grid"><CalendarWidget modern/><TodayTasksWidget modern/><MemoWidget compact/></div>}
   {module==='sudari'&&<div className="desktop-palette" style={{height:440}}><Sudari blocked={false} controls={null} view={view} openTasks={async()=>open('tasks')} openCalendar={async()=>open('calendar')} openDesk={async()=>open('official')}/></div>}
   {module==='ai'&&<AiSettings/>}
   {module==='settings'&&<SurfaceSettings appearance={<p>전체 화면 설정 연결 NOT RUN — 승인된 제품 디자인 유지</p>} widgets={<p>widgets Host에서 검수</p>} dock={<p>네이티브 Dock NOT RUN</p>} about={<p>합성 전용 개발 Host</p>} ai={<AiSettings/>} saveStatus="QA 전용 격리 저장"/>}
   {module==='folders'&&<Folders onClose={close}/>}
   {module==='record'&&<RecordHelperHost onClose={close}/>}
   {module==='account'&&<section><h1>계정·외부 연동 BLOCKED</h1><p>운영 계정·OAuth·실제 외부 API를 이 Host에 연결하지 않습니다. 실제 서비스 검증 NOT RUN.</p></section>}
  </Suspense></Boundary></main>
 </NativeWorkspaceProvider></DesktopPanelProvider></PersistentMemoProvider></GoogleCalendarReadProvider></LocalCalendarProvider></LocalWorkspaceProvider></WidgetSessionProvider></WorkConfirmationProvider>;
}
document.body.classList.add('electron-soft-rose');
createRoot(document.getElementById('root')!).render(<Host/>);
