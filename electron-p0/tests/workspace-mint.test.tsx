// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,waitFor,fireEvent} from '@testing-library/react';
import {DesktopWorkspaceHost} from '../renderer/DesktopWorkspaceHost';
import {homeSummary,preferredSchool,preferenceKey} from '../renderer/workspace-home-model';
import type {ActivityState} from '../../school-workspace/school04/core/types';
import type {Membership} from '../../school-workspace/school02/core/types';
afterEach(()=>{cleanup();localStorage.clear();vi.restoreAllMocks();});
const membership=(id:string,status='active')=>({school_id:id,school_name:'합성 '+id,status,role:'HEALTH_TEACHER'}) as Membership;
it('selects the sole active school, otherwise restores only a current active membership',()=>{
 expect(preferredSchool([membership('a')])).toBe('a');
 expect(preferredSchool([membership('a'),membership('b')],undefined,'b')).toBe('b');
 expect(preferredSchool([membership('a'),membership('b')],'a','b')).toBe('a');
 expect(preferredSchool([membership('a'),membership('b','suspended')],undefined,'b')).toBe('a');
 expect(preferredSchool([membership('a'),membership('b')],undefined,'removed')).toBeUndefined();
 expect(preferenceKey('user-a')).not.toBe(preferenceKey('user-b'));expect(preferenceKey()).toBeUndefined();
});
const activity=():ActivityState=>({phase:'ready',school_id:'a',month:'2026-12',context:{membership_id:'me',epoch:2,role:'HEALTH_TEACHER',members:[],can_create_handover:true},
 notes:[{handover_id:'n',school_id:'a',version:1,content_revision:1,body:'합성',created_by:'me',created_by_epoch:2,author_code:'QA',created_at:'2026-12-11T00:00:00Z',updated_at:'2026-12-11T00:00:00Z',completed_at:null,can_edit:false,can_complete:false,target_roles:[],explicit_targets:[],title:'합성 전달',status:'OPEN',ack_required:true,acknowledged:false,targets:[{membership_id:'me',epoch:2,member_code:'QA',role_at_publish:'HEALTH_TEACHER',active:true,acknowledged:false}]}],
 events:[{event_id:'e',school_id:'a',description:'',all_day:false,version:1,created_at:'2026-12-11T00:00:00Z',updated_at:'2026-12-11T00:00:00Z',created_by:'me',created_by_epoch:2,updated_by:'me',updated_by_epoch:2,title:'합성 일정',status:'SCHEDULED',start_at:'2026-12-12T00:00:00Z',end_at:'2026-12-12T01:00:00Z'}],
 tasks:[{task_id:'t',school_id:'a',description:'',priority:'NORMAL',version:1,created_by_membership_id:'me',created_by_epoch:2,updated_by_membership_id:'me',updated_by_epoch:2,created_at:'2026-12-11T00:00:00Z',updated_at:'2026-12-11T00:00:00Z',title:'합성 담당',status:'TODO',due_date:null,archived_at:null,assignees:[{membership_id:'me',epoch:2,member_code:'QA',active:true}]}]});
it('counts real scoped reads, rejects stale schools/failed reads and separates epoch and completion',()=>{
 const a=activity();const now=new Date('2026-12-11T00:00:00Z');
 expect(homeSummary(a,'a',now)?.tasks).toHaveLength(1);expect(homeSummary(a,'b',now)).toBeUndefined();
 expect(homeSummary({...a,phase:'offline'},'a',now)).toBeUndefined();
 a.tasks[0].assignees[0].epoch=1;expect(homeSummary(a,'a',now)?.tasks).toHaveLength(0);
 a.notes[0].targets[0].active=false;expect(homeSummary(a,'a',now)?.notes).toHaveLength(0);
 a.events[0].status='CANCELLED';expect(homeSummary(a,'a',now)?.events).toHaveLength(0);
});
function fixture(memberships=[membership('a')]){
 let selected:string|undefined;const select=vi.fn(async(i:any)=>{selected=i.school;return state();});
 const state=()=>({workspace:{phase:selected?'approved':'authenticated_unselected',context:selected?{schoolId:selected,role:'HEALTH_TEACHER',epoch:2,version:1}:undefined},selected,directory:[],self:{memberships,space_requests:[]},transfers:[]});
 const api:any={status:vi.fn(async()=>({connected:true,configured:true,userId:'qa-user',accountStatus:'signedIn'})),onChanged:()=>()=>{},
 school:{state:async()=>state(),selectSchool:select,refresh:async()=>state()},
 activity:{selectSchool:vi.fn(async()=>({...activity(),school_id:selected}))},
 instructor:{read:async()=>({phase:'ready',board:{school:selected,schedule:[],month:'2026-12'}})}};
 return {api,select};
}
it('auto selects once via existing API and uses real data without sample counts',async()=>{
 const {api,select}=fixture();render(<DesktopWorkspaceHost api={api} onClose={()=>{}}/>);
 await waitFor(()=>expect(screen.getByRole('navigation',{name:'학교 공동 업무 메뉴'})).toBeTruthy());
 await waitFor(()=>expect(screen.getByText('합성 전달')).toBeTruthy());expect(select).toHaveBeenCalledOnce();
 expect(screen.getByText('합성 a')).toBeTruthy();expect(localStorage.getItem(preferenceKey('qa-user')!)).toBe('a');
 expect(screen.queryByText('근무 중')).toBeNull();
});
it('restores per-user last school, switches through server and persists only the selected id',async()=>{
 localStorage.setItem(preferenceKey('qa-user')!,'b');const {api,select}=fixture([membership('a'),membership('b')]);
 render(<DesktopWorkspaceHost api={api} onClose={()=>{}}/>);
 await waitFor(()=>expect(select).toHaveBeenCalledWith({school:'b'}));
 await waitFor(()=>expect((screen.getByLabelText('소속 학교') as HTMLSelectElement).value).toBe('b'));
 fireEvent.change(screen.getByLabelText('소속 학교'),{target:{value:'a'}});
 await waitFor(()=>expect(select).toHaveBeenCalledWith({school:'a'}));
 await waitFor(()=>expect(localStorage.getItem(preferenceKey('qa-user')!)).toBe('a'));
 expect(localStorage.length).toBe(1);
});
it('keeps failures distinct from zero and filters assistant menu via existing capability boundary',async()=>{
 const {api}=fixture();api.activity.selectSchool=async()=>{throw Error('network');};
 render(<DesktopWorkspaceHost api={api} onClose={()=>{}}/>);
 await waitFor(()=>expect(screen.getByText(/최신 공동 자료를 불러오지/)).toBeTruthy());
 expect(screen.getAllByText('조회 확인 필요').length).toBeGreaterThan(0);
 expect(screen.queryByText('0건')).toBeNull();
});

it('hides denied assistant capabilities without exposing their home cards',async()=>{
 const {api}=fixture();const baseState=api.school.selectSchool;
 api.status=async()=>({connected:true,configured:true,userId:'assistant',accountStatus:'signedIn',access:{schools:[],capabilities:[{school:'a',allow:['events']}]}});
 api.school.selectSchool=async(i:any)=>{const s=await baseState(i);s.workspace.context.role='HEALTH_ASSISTANT';return s;};
 render(<DesktopWorkspaceHost api={api} onClose={()=>{}}/>);
 await waitFor(()=>expect(screen.getByRole('navigation',{name:'학교 공동 업무 메뉴'})).toBeTruthy());
 const nav=screen.getByRole('navigation',{name:'학교 공동 업무 메뉴'});
 expect(nav.textContent).toContain('공유 일정');expect(nav.textContent).not.toContain('공동 업무');expect(nav.textContent).not.toContain('인수인계');expect(nav.textContent).not.toContain('물품 관리');
 expect(screen.queryByText('내 담당 공동 업무')).toBeNull();
});
it('offers one inventory menu and retains school access checks',async()=>{
 const {api}=fixture();render(<DesktopWorkspaceHost api={api} onClose={()=>{}}/>);
 const nav=await screen.findByRole('navigation',{name:'학교 공동 업무 메뉴'});
 expect(nav.querySelectorAll('button').length).toBe(8);
 expect(screen.getByRole('button',{name:'물품·의약품 관리'})).toBeTruthy();
 expect(screen.queryByRole('button',{name:'의약품 관리'})).toBeNull();
});
