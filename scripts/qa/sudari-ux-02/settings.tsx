import {createRoot} from 'react-dom/client';
import {SurfaceSettings} from '../../../electron-p0/renderer/SurfaceSettings';
import {AiSettings} from '../../../electron-p0/renderer/ai/AiTools';
import {WorkConfirmationProvider} from '../../../electron-p0/renderer/WorkConfirmation';
import {useRendererExitGuard} from '../../../src/components/workspace/RendererExitGuard';
import '../../../src/styles/base.css';import '../../../src/styles/components.css';import '../../../electron-p0/renderer/soft-rose.css';import '../../../electron-p0/renderer/p0.css';
function Settings(){useRendererExitGuard(window.electronWorkExit);return <WorkConfirmationProvider><h1>기존 AI 연결 설정 · 합성 Host</h1><SurfaceSettings initialCategory="ai" ai={<AiSettings/>} appearance={null} widgets={null} dock={null} about={null} saveStatus=""/></WorkConfirmationProvider>;}
document.body.classList.add('electron-soft-rose');createRoot(document.getElementById('root')!).render(<Settings/>);
