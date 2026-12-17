// @vitest-environment jsdom
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {SudariUpdateCard,useSudariUpdate,type SudariUpdateBridge} from '../renderer/palette/sudari/UpdateCard';
import {updateOutcome} from '../main/update-outcome';
import type {SudariUpdateStatus,UpdateState} from '../update-protocol';

const available:UpdateState={phase:'available',currentVersion:'2.0.0-beta.21',nextVersion:'2.0.0-beta.22',notes:'Compact 개선'};
function setup(state:UpdateState=available) {
  let value:SudariUpdateStatus={state,presentation:0,suppressed:false};
  let notify=()=>{};
  const api:SudariUpdateBridge={
    status:async()=>value,onChange:listener=>{notify=listener;return ()=>{};},
    check:vi.fn(async()=>{}),download:vi.fn(async()=>{}),cancel:vi.fn(async()=>{}),
    install:vi.fn(async()=>{}),answer:vi.fn(async()=>{}),
  };
  function Harness(){
    const update=useSudariUpdate(api);
    return update?.visible?<SudariUpdateCard api={api} status={update.status} dismiss={update.dismiss} style={{}}/>:null;
  }
  render(<Harness/>);
  return {api,emit:async(next:Partial<SudariUpdateStatus>)=>act(async()=>{value={...value,...next};notify();})};
}
afterEach(cleanup);

it('defers a version without downloading and allows reopening it',async()=>{
  const {api,emit}=setup();
  expect(await screen.findByText('Compact 개선')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'나중에'}));
  expect(api.download).not.toHaveBeenCalled();
  await emit({state:{...available}});
  expect(screen.queryByRole('region',{name:'수다리 업데이트'})).toBeNull();
  await emit({presentation:1});
  fireEvent.click(screen.getByRole('button',{name:'지금 업데이트'}));
  expect(api.download).toHaveBeenCalledOnce();
});

it('projects progress, failure and the Main-owned install decision',async()=>{
  const {api,emit}=setup();
  await screen.findByRole('button',{name:'지금 업데이트'});
  await emit({state:{...available,phase:'downloading',progress:29}});
  expect(screen.getByRole('progressbar').getAttribute('value')).toBe('29');
  await emit({state:{...available,phase:'failed',message:'다운로드에 실패했습니다.'}});
  expect(screen.getByText('다운로드에 실패했습니다.')).toBeTruthy();
  const ready:UpdateState={...available,phase:'ready',installSupported:true};
  await emit({state:ready});
  fireEvent.click(screen.getByRole('button',{name:'설치 및 다시 열기'}));
  expect(api.install).toHaveBeenCalledOnce();
  expect(api.answer).not.toHaveBeenCalled();
  await emit({state:{...ready,confirmationId:'authorized-owner'}});
  fireEvent.click(screen.getByRole('button',{name:'저장 완료, 설치'}));
  expect(api.answer).toHaveBeenCalledWith('authorized-owner',true);
  await emit({state:{...ready,phase:'installing'}});
  expect(screen.getByText(/앱을 종료하고 설치/)).toBeTruthy();
});

it('celebrates only when the installed receipt matches the running version',async()=>{
  const current:UpdateState={phase:'current',currentVersion:'2.0.0-beta.22'};
  const {emit}=setup(current);
  expect(updateOutcome('installed:2.0.0-beta.21',current.currentVersion)).toBe('uncertain');
  await emit({outcome:updateOutcome('installer-running',current.currentVersion)});
  expect(screen.queryByText(/업데이트를 마쳤어요/)).toBeNull();
  await emit({outcome:updateOutcome('installer-exit-failed',current.currentVersion)});
  expect(screen.getByRole('alert').textContent).toMatch(/문제가 있었어요/);
  await emit({outcome:updateOutcome('installed:2.0.0-beta.22',current.currentVersion)});
  expect(screen.getByText('2.0.0-beta.22 업데이트를 마쳤어요!')).toBeTruthy();
});
