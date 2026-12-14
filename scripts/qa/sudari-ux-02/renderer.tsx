// Development Host composes actual product views, without a test preload.
import {useEffect,useRef,useState} from 'react';import {createRoot} from 'react-dom/client';
import type {WorkBridge} from '../../../electron-p0/protocol';
import {Sudari} from '../../../electron-p0/renderer/palette/sudari/Sudari';
import {SurfaceSettings} from '../../../electron-p0/renderer/SurfaceSettings';
import {SurfaceDialog} from '../../../electron-p0/renderer/SurfaceDialog';
import {WidgetSessionProvider} from '../../../src/dashboard/WidgetSessionContext';
import {WorkConfirmationProvider} from '../../../electron-p0/renderer/WorkConfirmation';
import {NativeWorkspaceProvider} from '../../../src/components/workspace/NativeWorkspaceContext';
import {useUpdateWorkGuard,updateWorkRegistry} from '../../../src/components/workspace/UpdateWorkGuard';
import {useRendererExitGuard} from '../../../src/components/workspace/RendererExitGuard';
import {LocalWorkspaceProvider} from '../../../electron-p0/renderer/local-tasks/LocalWorkspaceProvider';
import {LocalCalendarProvider} from '../../../electron-p0/renderer/local-calendar/LocalCalendarProvider';
import {GoogleCalendarReadProvider} from '../../../electron-p0/renderer/google-calendar/GoogleCalendarReadProvider';
import {PersistentMemoProvider} from '../../../electron-p0/renderer/adapters/PersistentMemo';
import {LocalTasksPanel} from '../../../electron-p0/renderer/local-tasks/LocalTasksPanel';
import {LocalCalendarPanel} from '../../../electron-p0/renderer/local-calendar/LocalCalendarPanel';
import '../../../src/styles/base.css';import '../../../src/styles/components.css';import '../../../src/styles/desktop-workspace.css';
import '../../../electron-p0/renderer/p0.css';import '../../../electron-p0/renderer/soft-rose.css';import '../../../electron-p0/renderer/native-workspace.css';
import '../../../electron-p0/renderer/palette/palette.css';import '../../../electron-p0/renderer/palette/modern-rose.css';
// Exact limited palette adapter from product palette/main.tsx. No AI/credential/file capability.
declare global {interface Window {readonly electronPaletteTasks:WorkBridge['tasks'];readonly electronPaletteCalendarEvents:import('../../../electron-p0/local-events').LocalEventsBridge}}
const limited={events:window.electronPaletteCalendarEvents,tasks:window.electronPaletteTasks,memo:{read:()=>window.electronPalette.readMemo(),write:(doc:Parameters<typeof window.electronPalette.writeMemo>[0])=>window.electronPalette.writeMemo(doc)}};
Object.defineProperty(window,'electronWork',{value:limited as unknown as WorkBridge,writable:false,configurable:false});
function Host(){const closeRef=useRef<(()=>void)|null>(null),[panel,setPanel]=useState(''),[other,setOther]=useState(''),[view,setView]=useState({width:innerWidth,height:innerHeight});
 useEffect(()=>{const open=()=>setPanel('tasks');window.addEventListener('qa-existing-tasks',open);return()=>window.removeEventListener('qa-existing-tasks',open);},[]);
 useRendererExitGuard(window.electronWorkExit);
 useUpdateWorkGuard('합성 다른 업무 창',!!other);window.onresize=()=>setView({width:innerWidth,height:innerHeight});(window as any).__SUDARI_DIRTY__=()=>updateWorkRegistry.pending();
 return <WidgetSessionProvider><LocalCalendarProvider><LocalWorkspaceProvider><GoogleCalendarReadProvider source={null}><PersistentMemoProvider><WorkConfirmationProvider><NativeWorkspaceProvider native={false} closeRef={closeRef}>
 <div className="desktop-palette modern-rose-workspace"><header data-palette-interactive style={{padding:16}}><h1>SUDARI-UX-02 Electron Host</h1><p>실제 수다리·Main·production Palette Preload · 합성 Provider · 운영 API 0</p><button onClick={()=>setPanel(panel==='skills'?'':'skills')}>스킬 관리 검수</button><label>합성 다른 업무 창 미저장 문안<input aria-label="다른 업무 창 문안" value={other} onChange={e=>setOther(e.target.value)}/></label></header>
 {panel==='skills'&&<SurfaceDialog title="환경설정" onClose={()=>setPanel('')}><SurfaceSettings appearance={<p>합성 QA 설정</p>} widgets={null} dock={null} about={null} saveStatus=""/></SurfaceDialog>}{panel==='tasks'&&<LocalTasksPanel request={{key:'qa-tasks'}} onClose={()=>setPanel('')}/>}{panel==='calendar'&&<LocalCalendarPanel onClose={()=>setPanel('')}/>}
 <Sudari blocked={false} controls={null} view={view} openTasks={async()=>setPanel('tasks')} openCalendar={async()=>setPanel('calendar')} openDesk={async()=>setPanel('skills')}/>
 </div></NativeWorkspaceProvider></WorkConfirmationProvider></PersistentMemoProvider></GoogleCalendarReadProvider></LocalWorkspaceProvider></LocalCalendarProvider></WidgetSessionProvider>;
}
document.body.classList.add('electron-soft-rose','desktop-palette-root');createRoot(document.getElementById('root')!).render(<Host/>);
