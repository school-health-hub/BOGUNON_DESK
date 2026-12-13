// Synthetic Host composition of actual product components. No test preload or renderer IPC mocks.
import {useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {SurfaceSettings} from '../../../electron-p0/renderer/SurfaceSettings';
import {SkillPanel} from '../../../electron-p0/renderer/skills/SkillPanel';
import {LocalTasksPanel} from '../../../electron-p0/renderer/local-tasks/LocalTasksPanel';
import {WidgetSessionProvider} from '../../../src/dashboard/WidgetSessionContext';
import {LocalWorkspaceProvider} from '../../../electron-p0/renderer/local-tasks/LocalWorkspaceProvider';
import {LocalCalendarProvider} from '../../../electron-p0/renderer/local-calendar/LocalCalendarProvider';
import {WorkConfirmationProvider} from '../../../electron-p0/renderer/WorkConfirmation';
import {NativeWorkspaceProvider} from '../../../src/components/workspace/NativeWorkspaceContext';
import {Sudari} from '../../../electron-p0/renderer/palette/sudari/Sudari';
import '../../../src/styles/base.css';import '../../../src/styles/dashboard.css';import '../../../src/styles/components.css';
import '../../../electron-p0/renderer/p0.css';import '../../../electron-p0/renderer/soft-rose.css';import '../../../electron-p0/renderer/native-workspace.css';
function Host(){const [page,setPage]=useState('settings'),ref=useRef<(()=>void)|null>(null);return <WidgetSessionProvider><LocalCalendarProvider><LocalWorkspaceProvider><WorkConfirmationProvider><NativeWorkspaceProvider native={false} closeRef={ref}>
<header style={{padding:12}}><strong>Electron QA Host · 합성 자료 · 운영 계정 없음</strong><nav>{['settings','skills','tasks','sudari'].map(p=><button key={p} onClick={()=>setPage(p)}>{p}</button>)}</nav></header><main className={page==='sudari'?'':'rose-dialog'} style={{padding:16,width:"100%",maxHeight:"none",boxShadow:"none",boxSizing:"border-box"}}>
{page==='settings'&&<SurfaceSettings appearance={<p>기존 화면 설정 유지</p>} widgets={<p>기존 위젯 유지</p>} dock={<p>기존 Dock 유지</p>} about={<p>격리 Cloud Host</p>} saveStatus=""/>}
{page==='skills'&&<SkillPanel/>}{page==='tasks'&&<LocalTasksPanel request={{key:'qa'}} onClose={()=>setPage('skills')}/>}
{page==='sudari'&&<div className="desktop-palette" style={{height:480}}><Sudari blocked={false} controls={null} view={{width:document.documentElement.clientWidth,height:document.documentElement.clientHeight}} openTasks={async()=>setPage('tasks')} openCalendar={async()=>{}} openDesk={async()=>setPage('settings')}/></div>}
</main></NativeWorkspaceProvider></WorkConfirmationProvider></LocalWorkspaceProvider></LocalCalendarProvider></WidgetSessionProvider>;}
document.body.classList.add('electron-soft-rose');createRoot(document.getElementById('root')!).render(<Host/>);
