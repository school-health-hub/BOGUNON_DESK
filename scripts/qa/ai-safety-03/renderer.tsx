import {useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {NewsletterAiProductionPanel} from '../../../src/newsletter/NewsletterAiProductionPanel';
import {parseStudioDocument,serializeStudioDocument} from '../../../src/newsletter/studioDocument';
import initial from '../../../electron-p0/tests/fixtures/newsletter-b-synthetic.json';
import {OfficialDocumentWorkspace} from '../../../src/official-document/OfficialDocumentWorkspace';
import {OfficialAiWorkflow} from '../../../electron-p0/renderer/official-document/OfficialAiWorkflow';
import {AiAssistant} from '../../../electron-p0/renderer/ai/AiTools';
import {WidgetSessionProvider} from '../../../src/dashboard/WidgetSessionContext';
import {LocalWorkspaceProvider} from '../../../electron-p0/renderer/local-tasks/LocalWorkspaceProvider';
import {LocalCalendarProvider} from '../../../electron-p0/renderer/local-calendar/LocalCalendarProvider';
import {WorkConfirmationProvider} from '../../../electron-p0/renderer/WorkConfirmation';
import {NativeWorkspaceProvider} from '../../../src/components/workspace/NativeWorkspaceContext';
import {updateWorkRegistry} from '../../../src/components/workspace/UpdateWorkGuard';
import '../../../src/styles/base.css';import '../../../src/styles/dashboard.css';import '../../../src/styles/components.css';
import '../../../src/newsletter/newsletter-studio.css';import '../../../electron-p0/renderer/p0.css';import '../../../electron-p0/renderer/soft-rose.css';import '../../../electron-p0/renderer/native-workspace.css';
function Host(){const closeRef=useRef<(()=>void)|null>(null),[page,setPage]=useState('newsletter'),[document,setDocument]=useState(()=>parseStudioDocument(initial)),[assets,setAssets]=useState<ReadonlyMap<string,Uint8Array>>(new Map()),[notice,setNotice]=useState('');(window as any).__AI_SAFETY_DIRTY__=()=>updateWorkRegistry.pending().length;
 return <WidgetSessionProvider><LocalCalendarProvider><LocalWorkspaceProvider><WorkConfirmationProvider><NativeWorkspaceProvider native={false} closeRef={closeRef}><header style={{padding:12}}><strong>AI-SAFETY-03 Electron QA Host · 합성 문서·합성 Provider</strong><nav>{['newsletter','general','official'].map(p=><button key={p} onClick={()=>setPage(p)}>{p}</button>)}</nav></header>
 {page==='newsletter'?<main style={{padding:16}}><h2>기존 보건소식지 생성·선택 적용</h2><NewsletterAiProductionPanel document={document} currentAssets={assets} bridge={window.electronWork.newsletter.ai} onApply={(next,images)=>{setDocument(next);if(images)setAssets(images);setNotice('선택한 후보를 기존 원고에 적용했습니다. 아직 저장하지 않았습니다.');}}/><p role="status">{notice}</p><section aria-label="현재 원고"><h3>{document.project.topics[0].title}</h3><p>자산 {assets.size}개</p></section><button onClick={async()=>{const r=await window.electronWork.newsletter.saveJson({json:serializeStudioDocument(document)});setNotice(r.ok&&r.data.saved?'기존 JSON 저장 경로로 저장했습니다.':'저장 실패');}}>기존 경로로 사용자 저장</button></main>:page==='general'?<AiAssistant tool="finder" source="로컬 작업 메모" onSettings={()=>{}}/>:<OfficialDocumentWorkspace onClose={()=>{}} renderAiWorkflow={context=><OfficialAiWorkflow context={context} onSettings={()=>{}}/>}/>}
 </NativeWorkspaceProvider></WorkConfirmationProvider></LocalWorkspaceProvider></LocalCalendarProvider></WidgetSessionProvider>;
}
document.body.classList.add('electron-soft-rose');createRoot(document.getElementById('root')!).render(<Host/>);
