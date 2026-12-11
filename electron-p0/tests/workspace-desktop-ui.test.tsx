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
  const f=fixture();render(<DesktopWorkspaceHost api={f.api} web={f.web} onClose={()=>{}}/>);await screen.findByText('직접 일정·인수인계 화면');
  fireEvent.click(screen.getByRole('button',{name:'공동 업무'}));expect(screen.getByText('직접 공동 업무 화면')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'공동 물품관리'}));expect(screen.getByText('직접 공동 재고 화면')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'보건지원강사 관리'}));expect(screen.getByText('직접 강사 관리 화면')).toBeTruthy();expect(f.web.open).not.toHaveBeenCalled();
 });
 it('hands off only account administration to the existing WEB endpoint',async()=>{
  const f=fixture();render(<DesktopWorkspaceHost api={f.api} web={f.web} onClose={()=>{}}/>);await screen.findByText('직접 일정·인수인계 화면');fireEvent.click(screen.getByRole('button',{name:'학교·계정 관리 WEB'}));await waitFor(()=>expect(f.web.open).toHaveBeenCalledWith('account'));
 });
 it('remounts and drops old shared data immediately on account invalidation',async()=>{
  const f=fixture();render(<DesktopWorkspaceHost api={f.api} web={f.web} onClose={()=>{}}/>);await screen.findByText('직접 일정·인수인계 화면');vi.mocked(f.api.status).mockResolvedValue({transport:'desktop-api',configured:true,accountStatus:'signedOut',connected:false,mode:'production',generation:1,message:'다시 로그인'});
  f.changed();await screen.findByText('다시 로그인');expect(screen.queryByText('직접 일정·인수인계 화면')).toBeNull();
 });
 it('keeps ordinary deployment CLOSED and local data boundaries explicit',async()=>{
  const f=fixture();vi.mocked(f.api.status).mockResolvedValue({transport:'desktop-api',configured:false,accountStatus:'signedIn',connected:false,mode:'disabled',generation:0,message:'운영 API 준비 중'});
  render(<DesktopWorkspaceHost api={f.api} web={f.web} onClose={()=>{}}/>);await screen.findByText('운영 API 준비 중');expect((screen.getByRole('button',{name:'BOGUNON 계정 연결됨'}) as HTMLButtonElement).disabled).toBe(true);expect(screen.getByText(/개인 일정·메모·Inventory·MY FINANCE/)).toBeTruthy();expect(f.web.open).not.toHaveBeenCalled();
 });
});

it('automatically connects after a successful account notification without a manual refresh click',async()=>{
 const f=fixture();let connected=false;
 vi.mocked(f.api.status).mockImplementation(async()=>({transport:'desktop-api',configured:true,accountStatus:connected?'signedIn':'signedOut',connected,mode:'production',generation:connected?1:0,message:connected?'학교 연결 완료':'기존 계정 연결 대기',access:{schools:[],capabilities:[]}}));
 Object.assign(f.api.school,{signIn:vi.fn(async()=>{connected=true;queueMicrotask(()=>f.changed());return {workspace:{phase:'signed_out'},directory:[],self:{memberships:[],space_requests:[]},transfers:[]};})});
 render(<DesktopWorkspaceHost api={f.api} web={f.web} onClose={()=>{}}/>);
 const button=await screen.findByRole('button',{name:'기존 BOGUNON 계정 연결'});await waitFor(()=>expect(button.hasAttribute('disabled')).toBe(false));fireEvent.click(button);
 await screen.findByText('직접 일정·인수인계 화면');expect(f.api.school.signIn).toHaveBeenCalledOnce();
});
