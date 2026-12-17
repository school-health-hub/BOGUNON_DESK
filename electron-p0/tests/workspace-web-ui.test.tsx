// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {WorkspaceWebHost} from '../renderer/WorkspaceWebHost';
import WorkspaceProductHost from '../renderer/WorkspaceProductHost';
import type {WorkspaceWebApi} from '../workspace-web-protocol';
vi.mock('../../school-workspace/school05/ui/ProductWorkspace',()=>({ProductWorkspace:()=> <div>隔離 QA workspace</div>}));
afterEach(()=>{cleanup();delete(window as any).electronWorkspace;delete(window as any).electronWorkspaceWeb;});
const makeApi=():WorkspaceWebApi=>({status:vi.fn().mockResolvedValue({available:true,transport:'system-browser',origin:'https://app.bogunon.com',authentication:'web-session-not-inspected'}),open:vi.fn().mockResolvedValue({opened:true})});
describe('Soft Rose WEB school connection entry',()=>{
 it('shows production destinations and transparent browser-account / personal-data boundaries',async()=>{
  const api=makeApi();render(<WorkspaceWebHost api={api} onClose={()=>{}}/>);
  await waitFor(()=>expect((screen.getByRole('button',{name:'공유 일정 열기'}) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByRole('button',{name:'공유 일정 열기'}));await waitFor(()=>expect(api.open).toHaveBeenCalledWith('events'));
  expect(screen.getByText(/DESK 계정과 브라우저 계정은 다를 수 있습니다/)).toBeTruthy();
  expect(screen.getByText(/개인 일정·메모·Inventory·MY FINANCE는 자동 공유/)).toBeTruthy();
  expect(screen.getByText(/근무계획·기록, 급여·보험료·예산, 새 학년도/)).toBeTruthy();
  expect(screen.queryByText('연결됨')).toBeNull();
 });
 it('hands off account administration only to WEB and retains DESK return',async()=>{
  const api=makeApi(),close=vi.fn();render(<WorkspaceWebHost api={api} onClose={close}/>);
  await waitFor(()=>expect((screen.getByRole('button',{name:'학교 및 계정 관리 열기'}) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByRole('button',{name:'학교 및 계정 관리 열기'}));await waitFor(()=>expect(api.open).toHaveBeenCalledWith('account'));
  fireEvent.click(screen.getByRole('button',{name:'보건 업무로'}));expect(close).toHaveBeenCalledOnce();
 });
 it('keeps unavailable or failed browser actions honest and retryable',async()=>{
  const api=makeApi();vi.mocked(api.open).mockResolvedValueOnce({opened:false,message:'브라우저 연결 실패'});
  render(<WorkspaceWebHost api={api} onClose={()=>{}}/>);await waitFor(()=>expect((screen.getByRole('button',{name:'우리 보건실 열기'}) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByRole('button',{name:'우리 보건실 열기'}));await screen.findByText('브라우저 연결 실패');
  expect((screen.getByRole('button',{name:'우리 보건실 열기'}) as HTMLButtonElement).disabled).toBe(false);
 });
 it('never loads the old native production UI or calls its business APIs',async()=>{
  const state=vi.fn().mockResolvedValue({mode:'production',connected:true});
  (window as any).electronWorkspace={status:state};(window as any).electronWorkspaceWeb=makeApi();
  render(<WorkspaceProductHost onClose={()=>{}}/>);await waitFor(()=>expect(state).toHaveBeenCalled());
  expect(screen.getByRole('region',{name:'우리 보건실 운영 연결'})).toBeTruthy();expect(screen.queryByText('隔離 QA workspace')).toBeNull();
 });
 it('preserves the existing isolated QA screens only when Main explicitly approves them',async()=>{
  (window as any).electronWorkspace={status:vi.fn().mockResolvedValue({mode:'qa',connected:true})};
  render(<WorkspaceProductHost onClose={()=>{}}/>);expect(await screen.findByText('隔離 QA workspace')).toBeTruthy();
 });
});
