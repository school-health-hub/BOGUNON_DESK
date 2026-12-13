// Development-only composition of unchanged product containers and current workflow.
import {useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {WidgetSessionProvider} from '../../../src/dashboard/WidgetSessionContext';
import {LocalWorkspaceProvider} from '../../../electron-p0/renderer/local-tasks/LocalWorkspaceProvider';
import {LocalCalendarProvider} from '../../../electron-p0/renderer/local-calendar/LocalCalendarProvider';
import {GoogleCalendarReadProvider} from '../../../electron-p0/renderer/google-calendar/GoogleCalendarReadProvider';
import {PersistentMemoProvider} from '../../../electron-p0/renderer/adapters/PersistentMemo';
import {WorkConfirmationProvider} from '../../../electron-p0/renderer/WorkConfirmation';
import {DesktopPanelProvider} from '../../../src/components/desktop/DesktopPanelContext';
import {NativeWorkspaceProvider} from '../../../src/components/workspace/NativeWorkspaceContext';
import {OfficialDocumentWorkspace} from '../../../src/official-document/OfficialDocumentWorkspace';
import {OfficialAiWorkflow} from '../../../electron-p0/renderer/official-document/OfficialAiWorkflow';
import {LocalTasksPanel} from '../../../electron-p0/renderer/local-tasks/LocalTasksPanel';
import {AiSettings} from '../../../electron-p0/renderer/ai/AiTools';
import '../../../src/styles/base.css';
import '../../../src/styles/components.css';
import '../../../src/styles/desktop-workspace.css';
import '../../../electron-p0/renderer/p0.css';
import '../../../electron-p0/renderer/soft-rose.css';
import '../../../electron-p0/renderer/native-workspace.css';
function Host(){const closeRef=useRef<(()=>void)|null>(null),[settings,setSettings]=useState(false),[tasks,setTasks]=useState(false);const panels={notify:()=>{},openInbox:()=>{},openQuickAddTask:()=>{},openBogunonTask:async()=>{},openQuickAddEventForDate:()=>{},openCalendarDay:()=>{},openQuickAddFromMemo:()=>{},openQuickMemoUrl:async()=>{},runDesktopAction:async()=>{},workFolderFavorites:[],openWorkFolderFavorite:async()=>{}};
return <WorkConfirmationProvider><WidgetSessionProvider><LocalWorkspaceProvider><LocalCalendarProvider><GoogleCalendarReadProvider source={null}><PersistentMemoProvider><DesktopPanelProvider {...panels}><NativeWorkspaceProvider native closeRef={closeRef}><p>AI-SAFETY-01 · 실제 Electron 개발 Host · 합성 Provider · 운영 API 호출 없음</p><button onClick={()=>setTasks(true)}>기존 업무 목록 확인</button>{settings?<><button onClick={()=>setSettings(false)}>설정 닫기</button><AiSettings/></>:<OfficialDocumentWorkspace onClose={()=>{}} renderAiWorkflow={context=><OfficialAiWorkflow context={context} onSettings={()=>setSettings(true)}/>}/>}{tasks&&<LocalTasksPanel request={{key:"safety-qa"}} onClose={()=>setTasks(false)}/>}</NativeWorkspaceProvider></DesktopPanelProvider></PersistentMemoProvider></GoogleCalendarReadProvider></LocalCalendarProvider></LocalWorkspaceProvider></WidgetSessionProvider></WorkConfirmationProvider>;}
createRoot(document.getElementById('root')!).render(<Host/>);
