// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest';import {render,screen,fireEvent,cleanup,waitFor,within} from '@testing-library/react';
import {InstructorWorkspace} from '../ui/InstructorWorkspace.js';import type {Board,Bridge} from '../core/types.js';
const school='10000000-0000-0000-0000-000000000001',id='00000000-0000-4000-8000-000000000003';
const month=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit'}).format(new Date());
function board(role:Board['role']='HEALTH_TEACHER'):Board{return {school,month,role,version:1,name:'합성 강사',instructor:role==='HEALTH_ASSISTANT'?null:{id,name:'합성 강사',subject:'합성',hourlyRate:30000,weeklyHours:14,monthlyInsurance:45000,monthlyHourLimit:60,weeklyHourLimit:15,totalBudget:500000,operationStartDate:month+'-01',operationEndDate:month+'-28'},logs:[],schedule:[{id,date:month+'-01',startTime:'09:00',endTime:'12:00',hours:3}]};}
afterEach(()=>{cleanup();vi.restoreAllMocks();delete (window as any).electronInstructorFiles;});
it('assistant web view shows only month/hours and never calls personal stamp API',async()=>{
 const stampRead=vi.fn();(window as any).electronInstructorFiles={stampRead};const command=vi.fn(async()=>({phase:'ready' as const,board:board('HEALTH_ASSISTANT')}));render(<InstructorWorkspace bridge={{command}} school={school} client="web"/>);
 await screen.findByText('월간 총 근무시간: 3시간');expect(screen.queryByLabelText('강사 관리 메뉴')).toBeNull();expect(screen.queryByText('개인 도장 등록')).toBeNull();expect(screen.queryByText('Excel 근무자료 가져오기')).toBeNull();expect(stampRead).not.toHaveBeenCalled();expect(screen.getByText('조회만 가능합니다.',{exact:false})).toBeTruthy();
});
it('teacher reuses work/settings panes; duplicate submit blocked and failed write keeps input',async()=>{
 const b=board(),command=vi.fn<Bridge['command']>(async action=>action==='read'?{phase:'ready',board:b}:{phase:'error',message:'합성 저장 실패'});render(<InstructorWorkspace bridge={{command}} school={school} client="electron"/>);
 await screen.findByRole('navigation',{name:'강사 관리 메뉴'});fireEvent.click(screen.getByRole('button',{name:/^근무기록$/}));const form=screen.getByRole('form',{name:'근무표 편집'});fireEvent.change(within(form).getByLabelText('시작 시간'),{target:{value:'09:00:00'}});fireEvent.change(within(form).getByLabelText('종료 시간'),{target:{value:'12:00:00'}});fireEvent.change(within(form).getByLabelText('교사 비고'),{target:{value:'합성 자료'}});fireEvent.submit(form);fireEvent.submit(form);
 await screen.findByText('합성 저장 실패');expect(command.mock.calls.filter(c=>c[0]==='save')).toHaveLength(1);expect((within(form).getByLabelText('교사 비고') as HTMLTextAreaElement).value).toBe('합성 자료');
});
it('attendance keeps three original seal positions and separate identities; each print defaults unstamped; payment requires no seal',async()=>{
 const b=board();b.logs=[{id,instructorId:id,date:month+'-01',startTime:'09:00',endTime:'12:00',note:null}];
 const print=vi.fn(async()=>({ok:true,status:'canceled'}));const stampRead=vi.fn(async(i:any)=>({ok:true,status:'ready',data:{dataUrl:'data:image/png;base64,'+(i.stampRole==='instructor'?'instructor':'teacher'),width:32,height:48}}));
 (window as any).electronInstructorFiles={stampRead,print};render(<InstructorWorkspace bridge={{command:async()=>({phase:'ready',board:b})}} school={school} client="electron"/>);
 await screen.findByRole('navigation',{name:'강사 관리 메뉴'});fireEvent.click(screen.getByRole('button',{name:'지급명세서·출력'}));fireEvent.click(screen.getByRole('button',{name:'출근관리부 미리보기'}));
 const teacher=await screen.findByLabelText('이번 출력에 보건교사 도장 포함'),assistant=screen.getByLabelText('이번 출력에 강사 도장 포함');await waitFor(()=>expect((teacher as HTMLInputElement).disabled).toBe(false));expect((teacher as HTMLInputElement).checked).toBe(false);expect((assistant as HTMLInputElement).checked).toBe(false);
 const modal=screen.getByRole('dialog',{name:'출력 미리보기'}),table=within(modal).getByRole('table'),values=table.textContent;
 fireEvent.click(assistant);expect(screen.getByAltText('강사 개인 도장').parentElement).toBe(table.querySelector('tbody tr td:nth-child(5)'));expect(screen.queryByAltText('보건교사 개인 도장')).toBeNull();
 fireEvent.click(teacher);const own=screen.getByAltText('보건교사 개인 도장'),instructor=screen.getByAltText('강사 개인 도장'),footer=screen.getByAltText('확인자 보건교사 도장');
 expect(own.parentElement).toBe(table.querySelector('tbody tr td:nth-child(6)'));expect(footer.closest('.attendance-register-preview__verifier')).not.toBeNull();expect(own.getAttribute('src')).toBe(footer.getAttribute('src'));expect(instructor.getAttribute('src')).not.toBe(own.getAttribute('src'));expect(table.textContent).toBe(values);
 fireEvent.click(screen.getByRole('button',{name:'출력 취소·닫기'}));expect(print).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'출근관리부 미리보기'}));await waitFor(()=>expect((screen.getByLabelText('이번 출력에 보건교사 도장 포함') as HTMLInputElement).disabled).toBe(false));expect((screen.getByLabelText('이번 출력에 보건교사 도장 포함') as HTMLInputElement).checked).toBe(false);expect((screen.getByLabelText('이번 출력에 강사 도장 포함') as HTMLInputElement).checked).toBe(false);
 fireEvent.click(screen.getByRole('button',{name:'출력 취소·닫기'}));const before=stampRead.mock.calls.length;fireEvent.click(screen.getByRole('button',{name:'지급명세서 미리보기'}));expect(screen.queryByLabelText('이번 출력에 보건교사 도장 포함')).toBeNull();expect(screen.queryByLabelText('이번 출력에 강사 도장 포함')).toBeNull();expect(within(screen.getByRole('dialog',{name:'출력 미리보기'})).queryAllByRole('img')).toHaveLength(0);expect(screen.getByText(/지급명세서는 날인이 필요하지/)).toBeTruthy();expect(stampRead).toHaveBeenCalledTimes(before);
 fireEvent.click(screen.getByRole('button',{name:'미리보기 확인 후 인쇄'}));await waitFor(()=>expect(print).toHaveBeenCalledWith(expect.objectContaining({kind:'payment',includeStamp:false,includeInstructorStamp:false})));
});
it('late account/school read is ignored after unmount',async()=>{
 let resolve!:(v:any)=>void;const command=vi.fn(()=>new Promise<any>(r=>resolve=r));const v=render(<InstructorWorkspace bridge={{command}} school={school} client="electron"/>);v.unmount();resolve({phase:'ready',board:board()});await Promise.resolve();expect(screen.queryByText('합성 강사')).toBeNull();
});

it('v2 dashboard and settlement budget use confirmed paid ledger instead of work-log estimates',async()=>{
 const period='90000000-0000-4000-8000-000000000001',b=board();
 b.instructor={...b.instructor!,operationStartDate:'2026-04-01',operationEndDate:'2027-03-31',totalBudget:12104000};
 b.instructors=[b.instructor];b.budgetPeriod={id:period,startDate:'2026-04-01',endDate:'2027-03-31',totalBudget:12104000};
 b.logs=[{id,instructorId:id,date:'2026-05-01',startTime:'09:00',endTime:'10:00',note:null}];
 b.settlements=[['2026-04',50.5,1262500],['2026-05',49,1225000]].map(([m,h,w])=>({budgetPeriodId:period,instructorId:id,month:String(m),hours:Number(h),hourlyRate:25000,wages:Number(w),insurance:23290,calculatedWages:Number(w),instructorName:'합성 강사',confirmedAt:'2026-05-28T00:00:00Z',updatedAt:'2026-05-28T00:00:00Z',wagesPaidOn:String(m)+'-28',insurancePaidOn:String(m)+'-28',note:''}));
 render(<InstructorWorkspace bridge={{command:async()=>({phase:'ready',board:{...b}})}} school={school} client="web"/>);
 await screen.findByRole('navigation',{name:'강사 관리 메뉴'});
 fireEvent.change(screen.getByLabelText('조회 월'),{target:{value:'2026-05'}});
 await waitFor(()=>{const overview=screen.getByRole('region',{name:'Dashboard operating overview'});expect(within(overview).getByText('누적 집행').parentElement?.textContent).toContain('2,534,080');expect(within(overview).getByText('남은 예산').parentElement?.textContent).toContain('9,569,920');});
 fireEvent.click(screen.getByRole('button',{name:'월별 정산',exact:true}));
 const panel=screen.getByRole('region',{name:'Monthly settlement document'});
 expect(within(panel).getByText('2,534,080원 / 12,104,000원',{exact:false})).toBeTruthy();
 expect(within(panel).getByText('9,569,920원',{exact:false})).toBeTruthy();
});
