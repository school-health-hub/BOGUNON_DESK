// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {DesktopWorkspaceHost} from '../renderer/DesktopWorkspaceHost';
import type {DesktopWorkspaceApi} from '../workspace-desktop-protocol';
vi.mock('../../school-workspace/school03/ui/TaskBoard',()=>({TaskBoard:()=> <p>직접 공동 업무 화면</p>}));
vi.mock('../../school-workspace/school04/ui/ActivityWorkspace',()=>({ActivityWorkspace:()=> <p>직접 일정·인수인계 화면</p>}));
vi.mock('../../school-workspace/school07/ui/InventoryWorkspace',()=>({InventoryWorkspace:()=> <p>직접 공동 재고 화면</p>}));
vi.mock('../renderer/DesktopInstructorWorkspace',()=>({DesktopInstructorWorkspace:()=> <p>직접 강사 관리 화면</p>}));
afterEach(cleanup);
const SCHOOL='30000000-0000-4000-8000-000000000001';
function fixture(){
 let changed=()=>{};const schoolState={workspace:{phase:'approved',context:{role:'SCHOOL_ADMIN',epoch:1,version:1}},selected:SCHOOL,directory:[],self:{memberships:[{school_id:SCHOOL,school_name:'합성 학교',status:'active'}],space_requests:[]},transfers:[]};
 const api={status:vi.fn().mockResolvedValue({transport:'desktop-api',configured:true,accountStatus:'signedIn',connected:true,mode:'production',generation:0,message:'서버 직접 연결',access:{schools:[],capabilities:[]}}),school:{state:vi.fn().mockResolvedValue(schoolState),refresh:vi.fn().mockResolvedValue(schoolState),signOut:vi.fn().mockResolvedValue({workspace:{phase:'signed_out'},directory:[],self:{memberships:[],space_requests:[]},transfers:[]})},tasks:{},activity:{},inventory:{},instructor:{},onChanged:(fn:()=>void)=>{changed=fn;return()=>{};}} as unknown as DesktopWorkspaceApi;
 const web={status:vi.fn(),open:vi.fn().mockResolvedValue({opened:true})};
 return {api,web,changed:()=>changed()};
}
describe('DESK internal collaborative navigation',()=>{
 it('renders existing internal tools instead of opening a browser',async()=>{
  const f=fixture();render(<DesktopWorkspaceHost api={f.api} web={f.web} onClose={()=>{}}/>);await screen.findByRole('heading',{name:'오늘의 우리 보건실'});
  fireEvent.click(screen.getByRole('button',{name:'공유 일정'}));expect(screen.getByText('직접 일정·인수인계 화면')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'공동 업무'}));expect(screen.getByText('직접 공동 업무 화면')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'물품·의약품 관리'}));expect(screen.getByText('직접 공동 재고 화면')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'보건지원강사 관리'}));expect(screen.getByText('직접 강사 관리 화면')).toBeTruthy();expect(f.web.open).not.toHaveBeenCalled();
 });
 it('hands off only account administration to the existing WEB endpoint',async()=>{
  const f=fixture();render(<DesktopWorkspaceHost api={f.api} web={f.web} onClose={()=>{}}/>);await screen.findByRole('heading',{name:'오늘의 우리 보건실'});fireEvent.click(screen.getByRole('button',{name:'학교·계정 관리'}));await waitFor(()=>expect(f.web.open).toHaveBeenCalledWith('account'));
 });
 it('remounts and drops old shared data immediately on account invalidation',async()=>{
  const f=fixture();render(<DesktopWorkspaceHost api={f.api} web={f.web} onClose={()=>{}}/>);await screen.findByRole('heading',{name:'오늘의 우리 보건실'});fireEvent.click(screen.getByRole('button',{name:'공유 일정'}));expect(screen.getByText('직접 일정·인수인계 화면')).toBeTruthy();vi.mocked(f.api.status).mockResolvedValue({transport:'desktop-api',configured:true,accountStatus:'signedOut',connected:false,mode:'production',generation:1,message:'다시 로그인'});
  f.changed();await screen.findByRole('heading',{name:'BOGUNON 계정 연결이 필요합니다'});expect(screen.queryByText('직접 일정·인수인계 화면')).toBeNull();
 });
 it('keeps ordinary deployment CLOSED and local data boundaries explicit',async()=>{
  const f=fixture();vi.mocked(f.api.status).mockResolvedValue({transport:'desktop-api',configured:false,accountStatus:'signedIn',connected:false,mode:'disabled',generation:0,message:'운영 API 준비 중'});
  render(<DesktopWorkspaceHost api={f.api} web={f.web} onClose={()=>{}}/>);await screen.findByText('계정 연결됨 · 학교 연결 확인 필요');expect((screen.getByRole('button',{name:'BOGUNON 계정 연결'}) as HTMLButtonElement).disabled).toBe(true);expect(screen.getByText(/개인 일정·메모·물품·MY FINANCE/)).toBeTruthy();expect(f.web.open).not.toHaveBeenCalled();
 });
});
