import {createRoot} from 'react-dom/client';
import {WorkItemsPanel} from '../../../electron-p0/renderer/bogunon-calendar/WorkItemsPanel';
import {WorkConfirmationProvider} from '../../../electron-p0/renderer/WorkConfirmation';
import '../../../electron-p0/renderer/soft-rose.css';
import '../../../electron-p0/renderer/local-tasks/task-detail.css';
createRoot(document.getElementById('root')!).render(<WorkConfirmationProvider><main><h1>DESK17 · 격리된 합성 QA</h1><WorkItemsPanel/></main></WorkConfirmationProvider>);
