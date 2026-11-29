// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen,within,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {useWorkConfirmation,WorkConfirmationProvider} from '../renderer/WorkConfirmation';
import {SurfaceDialog} from '../renderer/SurfaceDialog';

afterEach(cleanup);

function Trigger({done}:{done:(approved:boolean)=>void}){
  const confirm=useWorkConfirmation();
  return <button type="button" onClick={()=>void confirm({
    title:'업무 삭제 확인',message:'검토한 합성 업무만 삭제합니다.',action:'업무 삭제',danger:true,
  }).then(done)}>삭제 요청</button>;
}

it('starts on cancellation, handles Escape, restores nested dialog focus and confirms once',async()=>{
  const done=vi.fn(),close=vi.fn();
  render(<WorkConfirmationProvider><SurfaceDialog title="할 일" onClose={close}><Trigger done={done}/></SurfaceDialog></WorkConfirmationProvider>);
  const trigger=screen.getByRole('button',{name:'삭제 요청'});
  trigger.focus();
  fireEvent.click(trigger);
  const dialog=await screen.findByRole('dialog',{name:'업무 삭제 확인'});
  const cancel=within(dialog).getByRole('button',{name:'취소'});
  expect(document.activeElement).toBe(cancel);
  fireEvent.keyDown(cancel,{key:'Escape'});
  await waitFor(()=>expect(done).toHaveBeenCalledWith(false));
  expect(close).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(trigger);
  fireEvent.click(trigger);
  const confirm=within(await screen.findByRole('dialog',{name:'업무 삭제 확인'})).getByRole('button',{name:'업무 삭제'});
  expect(confirm.className).toBe('is-danger');
  fireEvent.click(confirm);
  await waitFor(()=>expect(done.mock.calls).toEqual([[false],[true]]));
});

it('rejects a parallel request and cancels the open confirmation when its owner leaves',async()=>{
  const a=vi.fn(),b=vi.fn();
  const view=render(<WorkConfirmationProvider><Trigger key="a" done={a}/><Trigger key="b" done={b}/></WorkConfirmationProvider>);
  const triggers=screen.getAllByRole('button',{name:'삭제 요청'});
  fireEvent.click(triggers[0]);
  fireEvent.click(triggers[1]);
  await waitFor(()=>expect(b).toHaveBeenCalledWith(false));
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  view.rerender(<WorkConfirmationProvider><Trigger key="b" done={b}/></WorkConfirmationProvider>);
  await waitFor(()=>expect(a).toHaveBeenCalledWith(false));
  expect(screen.queryByRole('dialog')).toBeNull();
});