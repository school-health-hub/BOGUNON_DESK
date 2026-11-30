// @vitest-environment jsdom
import {act,cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {UpdateWindow} from '../renderer/update/main';
import type {UpdateState} from '../update-protocol';

const available:UpdateState={phase:'available',currentVersion:'2.0.0-beta.15',nextVersion:'2.0.0-beta.16'};
const ready:UpdateState={...available,phase:'ready',installSupported:true};
function setup(initial:UpdateState){
  let notify:(state:UpdateState)=>void=()=>{};
  const api={
    status:vi.fn(async()=>initial),
    onState:vi.fn((listener:typeof notify)=>{notify=listener;return ()=>{};}),
    check:vi.fn(async()=>({...available,phase:'current' as const})),
    cancel:vi.fn(async()=>available),
    dismiss:vi.fn(),
    openReleaseDetails:vi.fn(async()=>{}),
    confirmInstall:vi.fn(async(_id:string,_approved:boolean)=>{}),
    download:vi.fn(()=>new Promise<UpdateState>(()=>notify({...available,phase:'downloading',progress:12}))),
    install:vi.fn(()=>new Promise<UpdateState>(()=>notify({...ready,confirmationId:'req-1'}))),
  };
  vi.stubGlobal('electronUpdate',api);
  render(<UpdateWindow/>);
  return {api,emit:async(state:UpdateState)=>act(async()=>notify(state))};
}
afterEach(()=>{cleanup();vi.unstubAllGlobals();});

it('lets the user cancel while the download request is still pending',async()=>{
  const {api}=setup(available);
  fireEvent.click(await screen.findByRole('button',{name:'업데이트 받기'}));
  expect(api.download).toHaveBeenCalledOnce();
  expect(screen.getByRole('progressbar').getAttribute('value')).toBe('12');
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'다운로드 취소'})));
  expect(api.cancel).toHaveBeenCalledOnce();
});

it('shows at most three excerpts and gives the main process sole authority over the details destination',async()=>{
  const {api,emit}=setup({...available,notes:'BOGUNON DESK 2.0 beta.16\n\n- 변경 하나\n- 변경 둘\n- '+('가'.repeat(100))+'\n- 표시하지 않을 네 번째'});
  const items=await screen.findAllByRole('listitem');
  expect(items.map(item=>item.textContent)).toEqual(['변경 하나','변경 둘','가'.repeat(45)+'…']);
  fireEvent.click(screen.getByRole('button',{name:'자세히 보기'}));
  expect(api.openReleaseDetails).toHaveBeenCalledExactlyOnceWith();
  await emit(available);
  expect(screen.getByText('표시할 변경 사항이 없습니다.')).toBeTruthy();
  api.openReleaseDetails.mockRejectedValueOnce(Error('denied'));
  fireEvent.click(screen.getByRole('button',{name:'자세히 보기'}));
  expect((await screen.findByRole('alert')).textContent).toContain('상세 페이지를 열지 못했습니다');
});

it('starts on continue, cancels with Escape once, and restores install focus',async()=>{
  const {api,emit}=setup(ready);
  api.install.mockImplementationOnce(()=>new Promise<UpdateState>(resolve=>{
    api.confirmInstall.mockImplementationOnce(async()=>resolve(ready));
  }));
  const install=await screen.findByRole('button',{name:'새 버전 설치하기'});
  install.focus();
  fireEvent.click(install);
  await emit({...ready,confirmationId:'req-2'});
  const dialog=await screen.findByRole('alertdialog',{name:'업데이트 설치 전 확인'});
  const cancel=within(dialog).getByRole('button',{name:'계속 작업'});
  expect(document.activeElement).toBe(cancel);
  await act(async()=>{fireEvent.keyDown(cancel,{key:'Escape'});});
  await waitFor(()=>expect(screen.queryByRole('alertdialog')).toBeNull());
  expect(api.confirmInstall).toHaveBeenCalledExactlyOnceWith('req-2',false);
  expect(document.activeElement).toBe(install);
});
it('retries a failed confirmation IPC and sends a successful decision only once per request',async()=>{
  const {api}=setup({...ready,confirmationId:'req-3'});
  api.confirmInstall.mockRejectedValueOnce(Error('temporary IPC failure'));
  const dialog=await screen.findByRole('alertdialog',{name:'업데이트 설치 전 확인'});
  const approval=within(dialog).getByRole('button',{name:'저장 완료, 설치'});
  fireEvent.click(approval);
  expect((await within(dialog).findByRole('alert')).textContent).toContain('설치 선택을 전달하지 못했습니다');
  fireEvent.click(approval);
  fireEvent.click(approval);
  expect(api.confirmInstall.mock.calls).toEqual([['req-3',true],['req-3',true]]);
  expect(api.install).not.toHaveBeenCalled();
});
