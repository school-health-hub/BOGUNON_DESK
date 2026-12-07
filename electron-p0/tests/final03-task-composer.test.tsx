// @vitest-environment jsdom
import {useState} from 'react';
import {afterEach,beforeEach,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup,act} from '@testing-library/react';
import {WidgetSessionProvider} from '../../src/dashboard/WidgetSessionContext';
import {LocalWorkspaceProvider} from '../renderer/local-tasks/LocalWorkspaceProvider';
import {LocalTaskComposer} from '../renderer/local-tasks/LocalTaskComposer';
import {WorkConfirmationProvider} from '../renderer/WorkConfirmation';
import {TodayTasksWidget} from '../../src/widgets/TodayTasksWidget';
import {TodaySummaryWidget} from '../../src/widgets/TodaySummaryWidget';
import {emptyLocalTasks,type LocalTaskDocument} from '../local-tasks';
vi.mock('../../src/workspace-data/WorkspaceDataContext',async()=>await import('../renderer/adapters/workspace'));
vi.mock('../../src/components/desktop/DesktopPanelContext',()=>({useDesktopPanels:()=>({openBogunonTask:async()=>{},openInbox:()=>{}}),useOptionalDesktopPanels:()=>null}));
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks();vi.useRealTimers();});
beforeEach(()=>{vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date(2026,11,7,12));});
function Host(){const[open,setOpen]=useState(true);return <WidgetSessionProvider><WorkConfirmationProvider><LocalWorkspaceProvider><button onClick={()=>setOpen(true)}>등록 열기</button><TodayTasksWidget/><TodaySummaryWidget/>{open&&<LocalTaskComposer desktop onClose={()=>setOpen(false)}/>}</LocalWorkspaceProvider></WorkConfirmationProvider></WidgetSessionProvider>;}
function fixture(){
 let document=emptyLocalTasks();
 const listeners=new Set<()=>void>(),load=vi.fn(async()=>({ok:true as const,data:{document:structuredClone(document),recovered:false}}));
 const save=vi.fn(async(next:LocalTaskDocument,revision:number)=>{if(document.revision!==revision)return {ok:false as const,error:{code:'CONFLICT' as const,message:'다른 창에서 변경됐습니다.',retryable:true}};document={...next,revision:revision+1};return {ok:true as const,data:{document,recovered:false}};});
 vi.stubGlobal('electronWork',{tasks:{load,save,onChange:(listener:()=>void)=>{listeners.add(listener);return()=>listeners.delete(listener);}}});
 return {load,save,listeners,read:()=>document,replace:(next:LocalTaskDocument)=>{document=next;}};
}
it('saves one task, closes only the composer, retains completed rows and can undo completion',async()=>{
 const c=fixture();render(<Host/>);
 await waitFor(()=>expect((screen.getByRole('button',{name:'할 일 저장'}) as HTMLButtonElement).disabled).toBe(false));
 fireEvent.change(screen.getByLabelText('업무 제목'),{target:{value:'최종 합성 할 일'}});
 fireEvent.change(screen.getByLabelText('마감일 (선택)'),{target:{value:'2026-12-08'}});
 fireEvent.click(screen.getByRole('button',{name:'할 일 저장'}));
 await waitFor(()=>expect(screen.queryByRole('dialog',{name:'할 일 추가'})).toBeNull());
 expect(c.save).toHaveBeenCalledOnce();expect(c.read().tasks[0]).toMatchObject({title:'최종 합성 할 일',dday:true,completed:false});
 fireEvent.click(screen.getByRole('checkbox',{name:'최종 합성 할 일 완료 처리'}));
 await screen.findByRole('checkbox',{name:'최종 합성 할 일 완료 해제'});
 expect(screen.getByText('1개 중 1개 완료')).toBeTruthy();expect(screen.getAllByText('100%').length).toBeGreaterThan(0);
 expect(screen.getByText('0 일정 · 1 업무')).toBeTruthy();expect(screen.queryByText('등록된 할 일이 없습니다.')).toBeNull();
 fireEvent.click(screen.getByRole('checkbox',{name:'완료 항목 숨기기'}));expect(screen.queryByRole('checkbox',{name:'최종 합성 할 일 완료 해제'})).toBeNull();
 fireEvent.click(screen.getByRole('checkbox',{name:'완료 항목 숨기기'}));fireEvent.click(screen.getByRole('checkbox',{name:'최종 합성 할 일 완료 해제'}));
 await screen.findByRole('checkbox',{name:'최종 합성 할 일 완료 처리'});
 expect(screen.getByText('1개 중 0개 완료')).toBeTruthy();expect(screen.getByRole('button',{name:'할 일 추가'})).toBeTruthy();
});
it('does not write on cancel and preserves the draft when a discard confirmation is rejected',async()=>{
 const c=fixture();render(<Host/>);await screen.findByLabelText('업무 제목');fireEvent.change(screen.getByLabelText('업무 제목'),{target:{value:'유지할 초안'}});
 fireEvent.click(screen.getByRole('button',{name:'취소',exact:true}));
 const dialogs=screen.getAllByRole('dialog',{name:'할 일 추가'});expect(dialogs.length).toBe(2);
 fireEvent.click(dialogs.at(-1)!.querySelector('[data-work-cancel]')!);
 expect((screen.getByLabelText('업무 제목') as HTMLInputElement).value).toBe('유지할 초안');expect(c.save).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'취소',exact:true}));fireEvent.click(screen.getByRole('button',{name:'입력 닫기'}));
 await waitFor(()=>expect(screen.queryByLabelText('업무 제목')).toBeNull());expect(c.save).not.toHaveBeenCalled();
});
it('retains input and previous records after a failed save and locks duplicate submit',async()=>{
 const c=fixture();let release!:(value:any)=>void;c.save.mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;}));
 render(<Host/>);await waitFor(()=>expect((screen.getByRole('button',{name:'할 일 저장'}) as HTMLButtonElement).disabled).toBe(false));
 fireEvent.change(screen.getByLabelText('업무 제목'),{target:{value:'실패해도 유지'}});
 const form=screen.getByRole('button',{name:'할 일 저장'}).closest('form')!;fireEvent.submit(form);fireEvent.submit(form);expect(c.save).toHaveBeenCalledOnce();
 await act(async()=>release({ok:false,error:{code:'STORAGE_ERROR',message:'합성 실패',retryable:true}}));
 expect((screen.getByLabelText('업무 제목') as HTMLInputElement).value).toBe('실패해도 유지');expect(c.read().tasks).toEqual([]);
});
it('refreshes from a payload-free foreign notification and unsubscribes without polling',async()=>{
 const c=fixture();const view=render(<Host/>);await waitFor(()=>expect(c.listeners.size).toBe(1));
 c.replace({version:1,revision:1,tasks:[{id:crypto.randomUUID(),title:'다른 창의 할 일',scheduledDate:'2026-12-07',dueDate:null,completed:true,dday:true,priority:'normal',category:'보고'}]});
 await act(async()=>{for(const listener of c.listeners)listener();});
 await screen.findByRole('checkbox',{name:'다른 창의 할 일 완료 해제'});expect(c.load).toHaveBeenCalledTimes(2);
 view.unmount();expect(c.listeners.size).toBe(0);
});
