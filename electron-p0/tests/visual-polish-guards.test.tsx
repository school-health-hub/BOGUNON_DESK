// @vitest-environment jsdom
import {afterEach,it,expect,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,within,waitFor} from '@testing-library/react';
import {NativeWorkspaceProvider} from '../../src/components/workspace/NativeWorkspaceContext';
import {WorkConfirmationProvider} from '../renderer/WorkConfirmation';
import {InventoryWorkspace} from '../../src/inventory-management/InventoryWorkspace';
import {OfficialDocumentWorkspace} from '../../src/official-document/OfficialDocumentWorkspace';
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks();});
it('native Inventory removes duplicate return but keeps discard/cancel and no silent writes',async()=>{
 const close=vi.fn(),save=vi.fn();vi.stubGlobal('electronWork',{inventory:{load:async()=>({ok:true,data:{document:null,recovered:false}}),save}});
 const ref={current:null as (()=>void)|null};
 render(<NativeWorkspaceProvider native closeRef={ref}><WorkConfirmationProvider><InventoryWorkspace onClose={close}/></WorkConfirmationProvider></NativeWorkspaceProvider>);
 await screen.findByText('등록된 물품이 없습니다. 물품 등록부터 시작하세요.');expect(screen.queryByRole('button',{name:'대시보드로'})).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'물품 등록'}));fireEvent.change(screen.getByLabelText('물품명'),{target:{value:'보존할 합성 품목'}});
 act(()=>{ref.current?.();});let dialog=await screen.findByRole('dialog',{name:'물품관리'});fireEvent.click(within(dialog).getByRole('button',{name:'취소'}));
 expect(close).not.toHaveBeenCalled();expect((screen.getByLabelText('물품명') as HTMLInputElement).value).toBe('보존할 합성 품목');expect(save).not.toHaveBeenCalled();
 act(()=>{ref.current?.();});dialog=await screen.findByRole('dialog',{name:'물품관리'});fireEvent.click(within(dialog).getByRole('button',{name:'변경 내용 버리기'}));await waitFor(()=>expect(close).toHaveBeenCalledOnce());
});
it('embedded Inventory retains its Home return',async()=>{
 const close=vi.fn();vi.stubGlobal('electronWork',{inventory:{load:async()=>({ok:true,data:{document:null,recovered:false}}),save:vi.fn()}});
 render(<WorkConfirmationProvider><InventoryWorkspace onClose={close}/></WorkConfirmationProvider>);
 await screen.findByText('등록된 물품이 없습니다. 물품 등록부터 시작하세요.');fireEvent.click(screen.getByRole('button',{name:'대시보드로'}));expect(close).toHaveBeenCalledOnce();
});
it('compact official header retains privacy notice, real draft input and native unsaved confirmation',async()=>{
 const close=vi.fn(),save=vi.fn();vi.stubGlobal('electronWork',{officialDocument:{pick:async()=>({ok:true,data:null}),save,cancel:async()=>({ok:true,data:null})}});
 const ref={current:null as (()=>void)|null};
 render(<NativeWorkspaceProvider native closeRef={ref}><WorkConfirmationProvider><OfficialDocumentWorkspace onClose={close}/></WorkConfirmationProvider></NativeWorkspaceProvider>);
 expect(screen.getByRole('heading',{name:'공문작업실',exact:true})).toBeTruthy();expect(screen.getByText('이 PC에서 편집 · AI 전송은 별도 확인')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'빈 문서 작성'}));fireEvent.change(screen.getByLabelText('본문',{exact:true}),{target:{value:'보존할 합성 원고'}});
 act(()=>{ref.current?.();});const dialog=await screen.findByRole('dialog',{name:'공문 작업실'});fireEvent.click(within(dialog).getByRole('button',{name:'취소'}));
 expect(close).not.toHaveBeenCalled();expect((screen.getByLabelText('본문',{exact:true}) as HTMLTextAreaElement).value).toBe('보존할 합성 원고');expect(save).not.toHaveBeenCalled();
});
