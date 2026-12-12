// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {render,screen,fireEvent,cleanup,waitFor} from '@testing-library/react';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalTaskStore} from '../main/local-tasks';
import {OfficialCaptureInbox} from '../main/official-capture';
import {validateLocalTasks,type LocalTask,type LocalTaskDocument} from '../local-tasks';
import {makeTaskLink,taskLinkKey} from '../task-links';
import {localTaskWorkspace} from '../renderer/local-tasks/selectors';
import {writeTaskCalendar,syncTaskCalendars} from '../renderer/local-tasks/taskCalendarSync';
import {LocalWorkspaceProvider,useLocalWorkspace} from '../renderer/local-tasks/LocalWorkspaceProvider';
import {LocalTasksPanel} from '../renderer/local-tasks/LocalTasksPanel';
import {CalendarWidget} from '../../src/widgets/CalendarWidget';
const qa=vi.hoisted(()=>({state:null as any,complete:vi.fn(),capture:vi.fn(),detail:vi.fn(),event:vi.fn(),notice:vi.fn()}));
vi.mock('../../src/workspace-data/WorkspaceDataContext',()=>({useWorkspaceData:()=>({state:qa.state,pendingTaskId:null,taskMutationError:null,setTaskCompleted:qa.complete})}));
vi.mock('../../src/components/desktop/DesktopPanelContext',()=>({useDesktopPanels:()=>({captureOfficial:qa.capture,notify:qa.notice,openBogunonTask:qa.detail,openQuickAddEventForDate:qa.event})}));
vi.mock('../../src/dashboard/WidgetSessionContext',()=>({useWidgetSession:()=>({now:new Date('2026-12-14T12:00:00')})}));
const id='12345678-1234-4234-8234-123456789abc';
const task=(patch:Partial<LocalTask>={}):LocalTask=>({id,title:'합성 자료 제출',scheduledDate:'2026-12-14',dueDate:'2026-12-18',category:'보고',priority:'normal',completed:false,dday:true,...patch});
const doc=(tasks:LocalTask[]):LocalTaskDocument=>({version:1,revision:0,tasks});
afterEach(()=>{cleanup();vi.clearAllMocks();});
it('roundtrips legacy and optional submission/link/personal completion fields through the real atomic store',async()=>{
 const root=await mkdtemp(join(tmpdir(),'task-calendar-'));
 try{const store=new LocalTaskStore(root);const legacy=doc([task()]);expect(validateLocalTasks(legacy)).toEqual(legacy);await store.save(legacy,0);
 const details={destination:'합성 담당부서',method:'자료집계',materials:'합성 결과',content:'자료 확인',evidence:'원문 근거',urgent:true};
 const linked=task({details});const link=makeTaskLink(linked,{service:'google',accountId:'synthetic-account',calendarId:'synthetic-calendar'});
 const data={version:1 as const,revision:1,taskCalendar:link.target,eventCompletion:[taskLinkKey(link)!],tasks:[{...linked,calendarLink:link}]};
 await store.save(data,1);expect((await new LocalTaskStore(root).load()).document).toEqual({...data,revision:2});
 expect(()=>validateLocalTasks({...data,tasks:[{...linked,details:{...details,token:'not allowed'}}]})).toThrow();
 expect(()=>validateLocalTasks({...data,eventCompletion:['not-an-event-key']})).toThrow();
 }finally{await rm(root,{recursive:true,force:true});}
});
it('keeps local data on Calendar failure, retries only the same idempotent event and never recreates a linked task',async()=>{
 const t=task();const link=makeTaskLink(t,{service:'google',accountId:'synthetic',calendarId:'qa'});let current=doc([{...t,calendarLink:link}]);
 const write=vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValue(link.requestId);
 const persist=vi.fn(async(tasks:readonly LocalTask[])=>{current={...current,revision:current.revision+1,tasks:[...tasks]};return true;});
 expect(await syncTaskCalendars([id],()=>current,persist,write)).toEqual({linked:0,failed:1});expect(current.tasks).toHaveLength(1);expect(current.tasks[0].calendarLink?.state).toBe('pending');expect(persist).not.toHaveBeenCalled();
 expect(await syncTaskCalendars([id],()=>current,persist,write)).toEqual({linked:1,failed:0});expect(write.mock.calls[0][0]).toEqual(write.mock.calls[1][0]);
 await syncTaskCalendars([id],()=>current,persist,write);expect(write).toHaveBeenCalledTimes(2);expect(current.tasks).toHaveLength(1);
});
it('projects scheduled/due dates with one Task ID and excludes completed work from remaining/D-Day',()=>{
 const now=new Date('2026-12-14T12:00:00'),current=task(),overdue=task({id:'22345678-1234-4234-8234-123456789abc',scheduledDate:'2026-12-01',dueDate:'2026-12-13'}),future=task({id:'32345678-1234-4234-8234-123456789abc',scheduledDate:'2026-12-20',dueDate:'2026-12-21'});
 const data=localTaskWorkspace(doc([current,overdue,future]),now);expect(data.todayTasks.map(t=>t.id)).toEqual(expect.arrayContaining([id,overdue.id]));expect(data.todayTasks.some(t=>t.id===future.id)).toBe(false);
 expect(data.calendarEvents.filter(e=>e.taskId===id)).toHaveLength(2);
 const urgent=task({id:'42345678-1234-4234-8234-123456789abc',scheduledDate:'2026-12-20',dueDate:'2026-12-21',details:{destination:'',method:'',materials:'',content:'',evidence:'긴급',urgent:true}});
 const ordered=localTaskWorkspace(doc([current,overdue,future,urgent]),now);
 expect(ordered.todayTasks.map(t=>t.id)).toEqual([overdue.id,urgent.id,current.id]);expect(ordered.todayTasks[1].todayReason).toBe('urgent');expect(urgent.dueDate).toBe('2026-12-21');
 const done=localTaskWorkspace(doc([{...current,completed:true}]),now);expect(done.summary.incompleteTaskCount).toBe(0);expect(done.ddayItems).toHaveLength(0);expect(done.calendarEvents.every(e=>e.completed)).toBe(true);
});
it('separates the task checkbox, task detail and hidden-completed filtering on the actual calendar',()=>{
 qa.state={status:'ready',data:localTaskWorkspace(doc([task()]),new Date('2026-12-14T12:00:00'))};
 const v=render(<CalendarWidget modern/>);fireEvent.click(screen.getAllByRole('checkbox',{name:'합성 자료 제출 완료 처리'})[0]);expect(qa.complete).toHaveBeenCalledWith(id,true);expect(qa.event).not.toHaveBeenCalled();expect(qa.detail).not.toHaveBeenCalled();
 qa.state={status:'ready',data:localTaskWorkspace(doc([task({completed:true})]),new Date('2026-12-14T12:00:00'))};v.rerender(<CalendarWidget modern/>);
 expect(document.querySelectorAll('.mrc-calendar-task.is-complete').length).toBe(2);
 fireEvent.click(screen.getByLabelText('달력 완료 업무 숨기기'));expect(screen.queryByRole('checkbox',{name:'합성 자료 제출 완료 해제'})).toBeNull();
 fireEvent.click(screen.getByLabelText('달력 완료 업무 숨기기'));fireEvent.click(screen.getAllByRole('checkbox',{name:'합성 자료 제출 완료 해제'})[0]);expect(qa.complete).toHaveBeenLastCalledWith(id,false);
});
it('accepts explicit image paste/drop, rejects unsupported files and leaves text paste alone',()=>{
 qa.state={status:'ready',data:localTaskWorkspace(doc([]),new Date('2026-12-14T12:00:00'))};render(<CalendarWidget modern/>);
 const host=screen.getByLabelText('월간 달력 · 공문 이미지 붙여넣기'),file=new File(['synthetic'],'synthetic.png',{type:'image/png'});
 fireEvent.drop(host,{dataTransfer:{types:['Files'],files:[file]}});expect(qa.capture).toHaveBeenCalledWith([file]);
 const text=new Event('paste',{bubbles:true,cancelable:true});Object.defineProperty(text,'clipboardData',{value:{items:[{kind:'string',type:'text/plain'}]}});host.dispatchEvent(text);expect(text.defaultPrevented).toBe(false);
 fireEvent.drop(host,{dataTransfer:{types:['Files'],files:[new File(['x'],'x.txt',{type:'text/plain'})]}});expect(qa.capture).toHaveBeenCalledOnce();expect(qa.notice).toHaveBeenCalledOnce();
});
it('stages only bounded image bytes and removes the owned temporary handoff without touching originals',async()=>{
 const root=await mkdtemp(join(tmpdir(),'official-handoff-')),inbox=new OfficialCaptureInbox(root);
 try{await expect(inbox.stage(['C:/arbitrary-user-file'])).rejects.toThrow();await expect(inbox.stage([new Uint8Array([1,2])])).rejects.toThrow();
 const bytes=new Uint8Array(await readFile('electron-p0/tests/fixtures/file-drop/synthetic.jpg'));await inbox.stage([bytes]);const paths=inbox.take()!;expect(paths).toHaveLength(1);expect(await readFile(paths[0])).toEqual(Buffer.from(bytes));await inbox.clear();await expect(readFile(paths[0])).rejects.toThrow();expect(inbox.pending).toBe(false);
 }finally{await inbox.clear();await rm(root,{recursive:true,force:true});}
});

it('checks the approved Google account/calendar before a minimal all-day write and rejects another account',async()=>{
 const t=task({details:{destination:'합성 부서',method:'자료집계',materials:'합성 통계',content:'확인 후 제출',evidence:'NEVER SEND FULL OCR',urgent:false}});
 const link=makeTaskLink(t,{service:'google',accountId:'qa-account',calendarId:'qa-calendar'});
 const calendars=vi.fn(async()=>({accountId:'another-account',data:[{id:'qa-calendar',accessRole:'owner'}]}));
 const submit=vi.fn(async(_command:unknown)=>({ok:true,data:{eventId:link.requestId,accountId:'qa-account',calendarId:'qa-calendar'}}));
 vi.stubGlobal('electronGoogleCalendarRead',{calendars});vi.stubGlobal('electronGoogleCalendarWrite',{submit});
 await expect(writeTaskCalendar(link)).rejects.toThrow();expect(submit).not.toHaveBeenCalled();
 calendars.mockResolvedValue({accountId:'qa-account',data:[{id:'qa-calendar',accessRole:'owner'}]});
 expect(await writeTaskCalendar(link)).toBe(link.requestId);
 const command=submit.mock.calls[0]?.[0] as any;expect(command.draft).toMatchObject({allDay:true,start:'2026-12-18',endExclusive:'2026-12-19'});expect(command.draft.description).toContain('제출처: 합성 부서');expect(command.draft.description).not.toContain('NEVER SEND FULL OCR');
 vi.unstubAllGlobals();
});
it('uses only the approved BOGUNON owner/session and the original insert/idempotency contract',async()=>{
 const link=makeTaskLink(task(),{service:'bogunon',accountId:'42345678-1234-4234-8234-123456789abc',calendarId:'bogunon'});
 const row={id,user_id:link.target.accountId,title:link.title,area:'healthWork',start_date:link.date,end_date:link.date,is_all_day:true,start_time:null,end_time:null,location:'',description:link.description,memo:null,updated_at:'2026-12-14T00:00:00Z',recurrence_frequency:null,recurrence_source_id:null,project_id:null,practical_schedule_id:null,event_type:null};
 const write=vi.fn(async(_command:unknown)=>({ok:true,data:row}));vi.stubGlobal('electronBogunonCalendar',{status:async()=>({ok:true,data:{configured:true,status:'signedIn',identity:{accountId:link.target.accountId,epoch:4}}}),write,onData:()=>()=>{}});
 expect(await writeTaskCalendar(link)).toBe(id);expect(write).toHaveBeenCalledWith(expect.objectContaining({action:'insert',requestId:id,accountId:link.target.accountId,epoch:4}));vi.unstubAllGlobals();
});

it('keeps task detail completion live and cannot revert a background completion when saving edited submission content',async()=>{
 let current=doc([task({details:{destination:'합성 부서',method:'자료집계',materials:'합성 통계',content:'확인',evidence:'합성 근거',urgent:false}})]);
 vi.stubGlobal('electronWork',{tasks:{load:async()=>({ok:true,data:{document:current,recovered:false}}),save:async(next:LocalTaskDocument,revision:number)=>{expect(revision).toBe(current.revision);current={...next,revision:revision+1};return {ok:true,data:{document:current,recovered:false}};}}});
 function Outside(){const data=useLocalWorkspace();return <button onClick={()=>void data.setTaskCompleted(id,true)}>다른 위젯에서 완료</button>;}
 render(<LocalWorkspaceProvider><LocalTasksPanel request={{key:'qa',id}} onClose={vi.fn()}/><Outside/></LocalWorkspaceProvider>);
 const title=await screen.findByLabelText('로컬 업무 제목');fireEvent.change(title,{target:{value:'교사가 수정한 합성 제목'}});
 fireEvent.click(screen.getByRole('button',{name:'다른 위젯에서 완료'}));
 await waitFor(()=>expect((screen.getByLabelText('완료',{exact:true}) as HTMLInputElement).checked).toBe(true));
 fireEvent.click(screen.getByRole('button',{name:'할 일 저장'}));
 await waitFor(()=>expect(current.tasks[0].title).toBe('교사가 수정한 합성 제목'));expect(current.tasks[0].completed).toBe(true);expect(current.tasks[0].completedOn).toBe('2026-12-14');vi.unstubAllGlobals();
});
