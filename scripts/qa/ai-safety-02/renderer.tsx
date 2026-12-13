import {useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {OfficialDocumentWorkspace} from '../../../src/official-document/OfficialDocumentWorkspace';
import {OfficialAiWorkflow} from '../../../electron-p0/renderer/official-document/OfficialAiWorkflow';
import {WidgetSessionProvider} from '../../../src/dashboard/WidgetSessionContext';
import {LocalWorkspaceProvider} from '../../../electron-p0/renderer/local-tasks/LocalWorkspaceProvider';
import {LocalCalendarProvider} from '../../../electron-p0/renderer/local-calendar/LocalCalendarProvider';
import {WorkConfirmationProvider} from '../../../electron-p0/renderer/WorkConfirmation';
import {NativeWorkspaceProvider} from '../../../src/components/workspace/NativeWorkspaceContext';
import {updateWorkRegistry} from '../../../src/components/workspace/UpdateWorkGuard';
import '../../../src/styles/base.css';import '../../../src/styles/dashboard.css';import '../../../src/styles/components.css';
import '../../../electron-p0/renderer/p0.css';import '../../../electron-p0/renderer/soft-rose.css';import '../../../electron-p0/renderer/native-workspace.css';
function Host(){const closeRef=useRef<(()=>void)|null>(null);(window as any).__AI_SAFETY_DIRTY__=()=>updateWorkRegistry.pending().length;return <WidgetSessionProvider><LocalCalendarProvider><LocalWorkspaceProvider><WorkConfirmationProvider><NativeWorkspaceProvider native={false} closeRef={closeRef}><header style={{padding:12}}><strong>AI-SAFETY-02 Electron QA Host · 합성 문서·합성 Provider · 운영 계정 없음</strong></header><OfficialDocumentWorkspace onClose={()=>{}} renderAiWorkflow={context=><OfficialAiWorkflow context={context} onSettings={()=>{}}/>}/></NativeWorkspaceProvider></WorkConfirmationProvider></LocalWorkspaceProvider></LocalCalendarProvider></WidgetSessionProvider>;}
document.body.classList.add('electron-soft-rose');createRoot(document.getElementById('root')!).render(<Host/>);
