// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,fireEvent} from '@testing-library/react';
import {WorkspaceConnectionCard,connectionPresentation} from '../renderer/WorkspaceConnectionCard';
import type {DesktopConnectionStatus} from '../workspace-desktop-protocol';
import {HoursProgress,BentoMetrics,DesktopOperatingOverview} from '../../school-workspace/instructors/ui/desktop-overview';
import {calculateHealthSupportInstructorManager} from '../../school-workspace/instructors/core/domain';
import {createHealthSupportSettlementDocuments} from '../../school-workspace/instructors/core/settlement/documents';
afterEach(cleanup);
const status=(accountStatus:string,connected=false)=>({transport:'desktop-api',configured:true,accountStatus,connected,mode:'production',generation:1,message:''}) as DesktopConnectionStatus;
it.each([['signedOut','idle'],['signingIn','pending'],['signingOut','pending'],['expired','expired'],['signedIn','attention'],['temporaryError','error'],['storageError','error']])('presents actual %s state without inventing success', (state,kind)=>{expect(connectionPresentation(status(state)).kind).toBe(kind);});
it('shows success only from connected status and keeps an unknown status checking',()=>{expect(connectionPresentation(status('signedIn',true)).kind).toBe('success');expect(connectionPresentation().kind).toBe('checking');});
it('keeps eight previews inert and delegates only explicit existing actions',()=>{
 const connect=vi.fn(),refresh=vi.fn(),account=vi.fn();
 render(<WorkspaceConnectionCard status={status('signedOut')} busy={false} message="" onConnect={connect} onRefresh={refresh} onAccount={account} canOpenWeb/>);
 expect(screen.getAllByRole('article')).toHaveLength(8);expect(screen.queryByRole('navigation')).toBeNull();
 expect(screen.queryByRole('button',{name:'공동 업무'})).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'BOGUNON 계정 연결',exact:true}));expect(connect).toHaveBeenCalledOnce();
 fireEvent.click(screen.getByRole('button',{name:'연결 다시 확인'}));expect(refresh).toHaveBeenCalledOnce();
});
it('does not reconnect an already signed-in account or enable actions during sign-in',()=>{
 const props={busy:false,message:'',onConnect:vi.fn(),onRefresh:vi.fn(),onAccount:vi.fn(),canOpenWeb:true};
 const view=render(<WorkspaceConnectionCard {...props} status={status('signingIn')}/>);
 expect((screen.getByRole('button',{name:'BOGUNON 계정 연결 중'}) as HTMLButtonElement).disabled).toBe(true);
 view.rerender(<WorkspaceConnectionCard {...props} status={status('signedIn')}/>);
 expect(screen.getByText('계정 연결됨 · 학교 연결 확인 필요')).toBeTruthy();expect((screen.getByRole('button',{name:'BOGUNON 계정 연결',exact:true}) as HTMLButtonElement).disabled).toBe(true);
});
it('shows actual hours beyond the limit, bounds only the visual bar and handles no limit',()=>{
 const v=render(<HoursProgress label="월별 근무시간" hours={12.5} limit={10}/>);
 expect(screen.getByText('한도 초과')).toBeTruthy();expect((screen.getByRole('progressbar') as HTMLProgressElement).value).toBe(10);expect(screen.getByText('12.5')).toBeTruthy();
 v.rerender(<HoursProgress label="월별 근무시간" hours={12.5} limit={null}/>);expect(screen.queryByRole('progressbar')).toBeNull();expect(screen.getByText('근무 한도가 설정되지 않았습니다.')).toBeTruthy();
});
it('uses existing calculation/document values without mutating source records',()=>{
 const instructor={id:'i',name:'합성 강사',subject:'보건지원',weeklyHours:14,hourlyRate:27000,monthlyInsurance:21000,monthlyHourLimit:59,weeklyHourLimit:14.5,totalBudget:700000,operationStartDate:'2026-12-01',operationEndDate:'2026-12-31'};
 const logs=[{instructorId:'i',date:'2026-12-10',startTime:'09:00',endTime:'12:30'}];
 const input=JSON.stringify({instructor,logs});
 const calculation=calculateHealthSupportInstructorManager({budget:instructor.totalBudget,hourlyRate:instructor.hourlyRate,monthlyInsuranceRate:instructor.monthlyInsurance,monthlyLimitHours:59,weeklyLimitHours:14.5,weeklyWarningHours:14,workLogs:logs});
 const documents=createHealthSupportSettlementDocuments({instructor,month:'2026-12',workLogs:logs});
 render(<DesktopOperatingOverview calculation={calculation} documents={documents} instructor={instructor} onOpenWorkLogs={()=>{}}/>);
 expect(screen.getByRole('table').textContent).toContain('3.5시간');expect(screen.getByText('94,500원')).toBeTruthy();expect(JSON.stringify({instructor,logs})).toBe(input);
});
it('distinguishes authoritative paid and projected costs without summing or changing their values',()=>{
 render(<BentoMetrics items={[{label:'확정·지급 집행액',value:'127,000원'},{label:'미확정 예상액',value:'330,000원'},{label:'예산 부족액',value:'57,000원',warning:true}]}/>);
 expect(screen.getByText('127,000원')).toBeTruthy();expect(screen.getByText('57,000원').closest('[data-warning=true]')).toBeTruthy();
});
