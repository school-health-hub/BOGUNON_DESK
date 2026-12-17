// @vitest-environment jsdom
import {useState} from 'react';import {afterEach,it,expect,vi} from 'vitest';import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {useWorkFolders,WorkFoldersContent,openMemoUrl} from '../renderer/work-folders/WorkFolders';
import {SurfaceDialog} from '../renderer/SurfaceDialog';
import {SurfaceSettings} from '../renderer/SurfaceSettings';
import {PersistentMemoProvider,MemoWidget} from '../renderer/adapters/PersistentMemo';
import {DesktopPanelProvider} from '../../src/components/desktop/DesktopPanelContext';
import {QuickLauncherWidget} from '../../src/widgets/QuickLauncherWidget';
import type {WorkFoldersLoad} from '../work-folders-protocol';
const initial=():WorkFoldersLoad=>({version:1,revision:0,recovered:false,favorites:[]});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
function setup(){
 let current=initial();
 const api={load:vi.fn(async()=>({ok:true as const,data:structuredClone(current)})),pick:vi.fn(async()=>{current={...current,revision:current.revision+1,favorites:[...current.favorites,{id:`folder-${current.revision}`,name:`합성 폴더 ${current.revision}`,path:`/synthetic/${current.revision}`,displayPath:`/synthetic/${current.revision}`,available:true}]};return {ok:true as const,data:structuredClone(current)};}),rename:vi.fn(async(r:{id:string;name:string;expectedRevision:number})=>{current={...current,revision:current.revision+1,favorites:current.favorites.map(f=>f.id===r.id?{...f,name:r.name}:f)};return {ok:true as const,data:structuredClone(current)};}),remove:vi.fn(async()=>({ok:true as const,data:null as WorkFoldersLoad|null})),reorder:vi.fn(async(r:{ids:readonly string[]})=>{current={...current,revision:current.revision+1,favorites:r.ids.map(id=>current.favorites.find(f=>f.id===id)!)};return {ok:true as const,data:structuredClone(current)};}),open:vi.fn(async()=>({ok:true as const,data:null}))};
 let memo={version:1 as const,text:'합성 업무 메모\nhttps://example.test/report'};const read=vi.fn(async()=>({ok:true as const,data:memo})),write=vi.fn(async(v:typeof memo)=>{memo=structuredClone(v);return {ok:true as const,data:memo};}),open=vi.fn(async()=>({ok:true as const,data:null}));
 vi.stubGlobal('electronWork',{workFolders:api,memo:{read,write},memoLinks:{open}});return {api,read,write,open,setCurrent:(v:WorkFoldersLoad)=>{current=v;}};
}
function Host(){const state=useWorkFolders(),[open,setOpen]=useState(false);return <><button onClick={()=>setOpen(true)}>업무 폴더 열기</button>{open&&<SurfaceDialog title="업무 폴더" onClose={()=>setOpen(false)}><WorkFoldersContent state={state} onClose={()=>setOpen(false)}/></SurfaceDialog>}</>;}
it('registers/renames/reorders favorites using only typed identifiers and preserves the list when removal is canceled',async()=>{
 const c=setup();render(<Host/>);fireEvent.click(screen.getByRole('button',{name:'업무 폴더 열기'}));await waitFor(()=>expect((screen.getByRole('button',{name:'폴더 추가'}) as HTMLButtonElement).disabled).toBe(false));expect(c.api.open).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'폴더 추가'}));await screen.findByText('합성 폴더 0');expect(c.api.pick).toHaveBeenCalledExactlyOnceWith({expectedRevision:0});fireEvent.click(screen.getByRole('button',{name:'합성 폴더 0 이름 변경'}));fireEvent.change(screen.getByRole('textbox',{name:'합성 폴더 0 새 이름'}),{target:{value:'합성 검진'}});fireEvent.click(screen.getByRole('button',{name:'이름 저장'}));await screen.findByText('합성 검진');expect(c.api.rename).toHaveBeenCalledExactlyOnceWith({id:'folder-0',name:'합성 검진',expectedRevision:1});
 fireEvent.click(screen.getByRole('button',{name:'폴더 추가'}));await screen.findByText('합성 폴더 2');fireEvent.click(screen.getByRole('button',{name:'합성 폴더 2 위로 이동'}));await waitFor(()=>expect(c.api.reorder).toHaveBeenCalledExactlyOnceWith({ids:['folder-2','folder-0'],expectedRevision:3}));fireEvent.click(screen.getByRole('button',{name:'합성 검진 즐겨찾기 해제'}));await waitFor(()=>expect(c.api.remove).toHaveBeenCalledExactlyOnceWith({id:'folder-0',expectedRevision:4,confirmed:true}));expect(screen.getByText('합성 검진')).toBeTruthy();expect(screen.getByRole('status').textContent).toContain('취소');fireEvent.click(screen.getByRole('button',{name:'합성 검진 폴더 열기'}));await waitFor(()=>expect(c.api.open).toHaveBeenCalledExactlyOnceWith({id:'folder-0'}));
});
it('keeps old favorites and unsaved rename on write failure, and displays recovered backup without enabling mutations',async()=>{
 const c=setup();c.setCurrent({version:1,revision:2,recovered:false,favorites:[{id:'folder-1',name:'기존 폴더',path:'/synthetic/a',displayPath:'/synthetic/a',available:true}]});const view=render(<Host/>);fireEvent.click(screen.getByRole('button',{name:'업무 폴더 열기'}));await screen.findByText('기존 폴더');c.api.rename.mockResolvedValueOnce({ok:false,error:{code:'STORAGE_ERROR',message:'합성 저장 실패'}} as never);fireEvent.click(screen.getByRole('button',{name:'기존 폴더 이름 변경'}));fireEvent.change(screen.getByRole('textbox',{name:'기존 폴더 새 이름'}),{target:{value:'실패한 이름'}});fireEvent.click(screen.getByRole('button',{name:'이름 저장'}));expect((await screen.findByRole('alert')).textContent).toContain('합성 저장 실패');expect(screen.getByText('기존 폴더')).toBeTruthy();expect((screen.getByRole('textbox',{name:'기존 폴더 새 이름'}) as HTMLInputElement).value).toBe('실패한 이름');view.unmount();c.setCurrent({...initial(),recovered:true});render(<Host/>);fireEvent.click(screen.getByRole('button',{name:'업무 폴더 열기'}));await screen.findByText('백업 목록 · 읽기 전용');expect((screen.getByRole('button',{name:'폴더 추가'}) as HTMLButtonElement).disabled).toBe(true);
});
it('reuses modal focus/Escape behavior and restores the work-folder invoker',async()=>{
 setup();const view=render(<Host/>);const trigger=screen.getByRole('button',{name:'업무 폴더 열기'});trigger.focus();fireEvent.click(trigger);const close=screen.getByRole('button',{name:'업무 폴더 닫기'});expect(screen.getByRole('dialog').getAttribute('aria-modal')).toBe('true');expect(view.container.inert).toBe(true);fireEvent.keyDown(close,{key:'Escape'});expect(screen.queryByRole('dialog')).toBeNull();expect(document.activeElement).toBe(trigger);
});
it('reuses the existing Quick Launcher favorite list and passes only the selected registered ID',()=>{
 const open=vi.fn();const favorites=[{id:'folder-1',name:'합성 폴더',path:'/synthetic',displayPath:'/synthetic',available:true}];render(<DesktopPanelProvider notify={vi.fn()} openInbox={vi.fn()} openBogunonTask={vi.fn()} openQuickAddEventForDate={vi.fn()} openQuickAddFromMemo={vi.fn()} openQuickMemoUrl={vi.fn()} runDesktopAction={vi.fn()} workFolderFavorites={favorites} openWorkFolderFavorite={async f=>{open({id:f.id});}}><QuickLauncherWidget/></DesktopPanelProvider>);expect(open).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'합성 폴더 폴더 열기'}));expect(open).toHaveBeenCalledExactlyOnceWith({id:'folder-1'});
});
it('opens memo URLs only on explicit click while keeping the exact saved memo and restart restoration',async()=>{
 const c=setup(),notify=vi.fn();function Memo(){return <DesktopPanelProvider notify={notify} openInbox={vi.fn()} openBogunonTask={vi.fn()} openQuickAddEventForDate={vi.fn()} openQuickAddFromMemo={vi.fn()} openQuickMemoUrl={async url=>{try{await openMemoUrl(url);}catch(e){notify((e as Error).message);}}} runDesktopAction={vi.fn()} workFolderFavorites={[]} openWorkFolderFavorite={vi.fn()}><PersistentMemoProvider><MemoWidget/></PersistentMemoProvider></DesktopPanelProvider>;}
 const view=render(<Memo/>);await screen.findByRole('button',{name:'https://example.test/report 열기'});expect(c.open).not.toHaveBeenCalled();const text='합성 메모 원본\nhttps://example.test/report\njavascript:alert(1)';fireEvent.change(screen.getByRole('textbox',{name:'빠른 메모 입력'}),{target:{value:text}});expect(c.open).not.toHaveBeenCalled();expect(screen.queryByRole('button',{name:'javascript:alert(1) 열기'})).toBeNull();fireEvent.click(screen.getByRole('button',{name:'메모 저장'}));await waitFor(()=>expect(c.write).toHaveBeenCalledExactlyOnceWith({version:1,text}));fireEvent.click(screen.getByRole('button',{name:'https://example.test/report 열기'}));await waitFor(()=>expect(c.open).toHaveBeenCalledExactlyOnceWith({url:'https://example.test/report'}));c.open.mockResolvedValueOnce({ok:false,error:{code:'INTERNAL_ERROR',message:'합성 브라우저 실행 실패'}} as never);fireEvent.click(screen.getByRole('button',{name:'https://example.test/report 열기'}));await waitFor(()=>expect(notify).toHaveBeenCalledWith('합성 브라우저 실행 실패'));view.unmount();render(<Memo/>);await waitFor(()=>expect((screen.getByRole('textbox',{name:'빠른 메모 입력'}) as HTMLTextAreaElement).value).toBe(text));expect(c.write).toHaveBeenCalledTimes(1);
});

it('shows the first Palette folder immediately when the existing shortcut becomes configured',()=>{
 const run=vi.fn();
 const widget=(primaryWorkFolderName?:string)=><DesktopPanelProvider notify={vi.fn()} openInbox={vi.fn()} openBogunonTask={vi.fn()} openQuickAddEventForDate={vi.fn()} openQuickAddFromMemo={vi.fn()} openQuickMemoUrl={vi.fn()} runDesktopAction={run} primaryWorkFolderName={primaryWorkFolderName} workFolderFavorites={[]} openWorkFolderFavorite={vi.fn()}><QuickLauncherWidget/></DesktopPanelProvider>;
 const view=render(widget());
 fireEvent.click(screen.getByRole('button',{name:'업무 폴더 등록하기'}));
 view.rerender(widget('합성 업무 폴더'));
 fireEvent.click(screen.getByRole('button',{name:'합성 업무 폴더 폴더 열기'}));
 expect(run.mock.calls).toEqual([['work-folder'],['work-folder']]);
});

it('offers the existing folder manager from the Settings navigation',()=>{
 const openManager=vi.fn();
 render(<SurfaceSettings appearance={null} widgets={null} dock={null} about={null} saveStatus="" workFolders={<button onClick={openManager}>업무 폴더 관리 열기</button>}/>);
 fireEvent.click(screen.getByRole('button',{name:'업무 폴더'}));
 fireEvent.click(screen.getByRole('button',{name:'업무 폴더 관리 열기'}));
 expect(openManager).toHaveBeenCalledOnce();
});
