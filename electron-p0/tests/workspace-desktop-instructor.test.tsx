// @vitest-environment jsdom
import {afterEach,it,expect,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {DesktopInstructorWorkspace} from '../renderer/DesktopInstructorWorkspace';
import type {DesktopWorkspaceApi} from '../workspace-desktop-protocol';
import type {InstructorExtensionProps} from '../../school-workspace/instructors/ui/InstructorWorkspace';
const {refresh}=vi.hoisted(()=>({refresh:vi.fn().mockResolvedValue(true)}));
const SCHOOL='30000000-0000-4000-8000-000000000001',INSTRUCTOR='40000000-0000-4000-8000-000000000001',PERIOD='50000000-0000-4000-8000-000000000001';
vi.mock('../../school-workspace/instructors/ui/InstructorWorkspace',()=>({InstructorWorkspace:({extensions}:{extensions:(p:InstructorExtensionProps)=>React.ReactNode})=>extensions({board:{school:SCHOOL,role:'SCHOOL_ADMIN',version:2,month:'2026-05',name:'합성',instructor:null,logs:[],schedule:[],budgetPeriod:{id:PERIOD,startDate:'2026-03-01',endDate:'2027-02-28',totalBudget:12104000}},instructor:{id:INSTRUCTOR,name:'합성 강사',subject:'보건지원',weeklyHours:14,hourlyRate:25000,monthlyInsurance:23290,totalBudget:12104000,weeklyHourLimit:15,monthlyHourLimit:60,operationStartDate:'2026-03-01',operationEndDate:'2027-02-28'},month:'2026-05',tab:'월별 정산',refresh})}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
function fixture(){
 const extras={summary:vi.fn().mockResolvedValue({ok:true,value:{summary:{rows:[],totalBudget:12104000,actualTotal:0,plannedTotal:0,remaining:12104000,expectedRemaining:12104000,usageRate:0},additional:{feasibleHours:100,reason:'합성 계산'}}}),conditions:vi.fn().mockResolvedValue({ok:true,value:{version:2,conditions:[{instructorId:INSTRUCTOR,month:'2026-05',insurance:23290}]}}),insurance:vi.fn().mockResolvedValue({ok:true,value:{version:3,conditions:[]}}),academicStatus:vi.fn().mockResolvedValue({ok:true,value:{available:false,version:1,fingerprint:'a'.repeat(64),periods:[],contracts:[]}}),academicSave:vi.fn()};
 const api={extras} as unknown as DesktopWorkspaceApi;return {api,extras,bridge:{command:vi.fn()}};
}
it('loads the exact selected school, period and instructor from server calculations and sends insurance to the same source',async()=>{
 const f=fixture();render(<DesktopInstructorWorkspace api={f.api} bridge={f.bridge} school={SCHOOL} role="SCHOOL_ADMIN"/>);
 const input=await screen.findByLabelText('2026-05 기관 부담 보험료');expect((input as HTMLInputElement).value).toBe('23290');
 expect(f.extras.summary).toHaveBeenCalledWith({school:SCHOOL,month:'2026-05',budgetPeriodId:PERIOD,instructorId:INSTRUCTOR});
 fireEvent.change(input,{target:{value:'24000'}});fireEvent.click(screen.getByRole('button',{name:'월별 보험료 저장'}));
 await waitFor(()=>expect(f.extras.insurance).toHaveBeenCalledWith({school:SCHOOL,instructor:INSTRUCTOR,month:'2026-05',insurance:24000,version:2,request:expect.any(String)}));expect(refresh).toHaveBeenCalled();
});
it('does not show zero-value success or allow a second save after an uncertain response',async()=>{
 const f=fixture();f.extras.insurance.mockResolvedValue({ok:false,error:{code:'OUTCOME_UNKNOWN',message:'결과 불확실 · 최신 조회 필요'}});
 render(<DesktopInstructorWorkspace api={f.api} bridge={f.bridge} school={SCHOOL}/>);
 await screen.findByLabelText('2026-05 기관 부담 보험료');fireEvent.click(screen.getByRole('button',{name:'월별 보험료 저장'}));await screen.findByText('결과 불확실 · 최신 조회 필요');
 expect((screen.getByRole('button',{name:'월별 보험료 저장'}) as HTMLButtonElement).disabled).toBe(true);expect(f.extras.insurance).toHaveBeenCalledTimes(1);
});
it('does not invent calculation or insurance defaults when the server conditions are unavailable',async()=>{
 const f=fixture();f.extras.conditions.mockResolvedValue({ok:false,error:{code:'CLOSED',message:'준비 중'}});
 render(<DesktopInstructorWorkspace api={f.api} bridge={f.bridge} school={SCHOOL}/>);
 await screen.findByText(/0원으로 표시하지 않습니다/);expect(screen.queryByRole('button',{name:'월별 보험료 저장'})).toBeNull();
});
