// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import type {ReactNode} from 'react';
import {afterEach,beforeEach,it,expect,vi} from 'vitest';
import {LocalCalendarPanel} from '../renderer/local-calendar/LocalCalendarPanel';
import {GoogleCalendarReadProvider} from '../renderer/google-calendar/GoogleCalendarReadProvider';
import {BogunonCalendarRuntime} from '../renderer/bogunon-calendar/BogunonCalendarRuntime';
import {OfficialCalendarHandoff} from '../renderer/official-document/OfficialCalendarHandoff';
import {emptyEvents} from '../local-events';
import {projectBogunon} from '../renderer/bogunon-calendar/model';
import {mergeDisplayEvents,eventKey,displayEventOnDate} from '../renderer/google-calendar/read-model';
import type {BogunonRow,BogunonCommand} from '../bogunon-calendar-protocol';
const f=vi.hoisted(()=>({save:vi.fn(),confirm:vi.fn(),busy:vi.fn()}));
vi.mock('../renderer/WorkConfirmation',()=>({useWorkConfirmation:()=>f.confirm}));
vi.mock('../renderer/SurfaceDialog',()=>({SurfaceDialog:({children,headerAction}:{children:ReactNode;headerAction?:ReactNode})=><div>{headerAction}{children}</div>}));
vi.mock('../renderer/local-calendar/LocalCalendarProvider',()=>({useLocalCalendar:()=>({document:emptyEvents(),available:true,refresh:vi.fn(),save:f.save})}));
vi.mock('../../src/dashboard/WidgetSessionContext',()=>({useWidgetSession:()=>({now:new Date('2026-12-04T00:00:00Z')})}));
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
let identity={accountId:owner,epoch:1},rows:BogunonRow[]=[],changed:()=>void=()=>{};
const makeRow=(id:string,title='합성 온라인'):BogunonRow=>({id,user_id:identity.accountId,title,area:'healthWork',start_date:'2026-12-04',end_date:'2026-12-04',is_all_day:true,start_time:null,end_time:null,location:null,description:null,memo:null,updated_at:'2026-12-03T00:00:00Z',recurrence_frequency:null,recurrence_source_id:null,project_id:null,practical_schedule_id:null,event_type:'work'});
const list=vi.fn(),write=vi.fn(),google=vi.fn();
beforeEach(()=>{
 rows=[];identity={accountId:owner,epoch:1};f.save.mockReset().mockResolvedValue(true);f.confirm.mockReset().mockResolvedValue(true);google.mockReset();list.mockReset().mockImplementation(async()=>({ok:true,data:rows}));
 write.mockReset().mockImplementation(async(command:BogunonCommand)=>{const result=makeRow(command.action==='insert'?command.requestId:command.eventId,command.action==='delete'?'':command.draft.title);if(command.action==='insert')rows=[result];return {ok:true,data:command.action==='delete'?null:result};});
 vi.stubGlobal('electronGoogleCalendarWrite',{submit:google});
 vi.stubGlobal('electronBogunonCalendar',{status:async()=>({ok:true,data:{configured:true,status:'signedIn',identity}}),list,write,onChange:(cb:()=>void)=>{changed=cb;return()=>{};}});
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks();});
function App({official=false}:{official?:boolean}){
 return <BogunonCalendarRuntime><GoogleCalendarReadProvider source={null}>{official?<OfficialCalendarHandoff onBusyChange={f.busy} text={'1. 내가 해야 할 일\n- 합성 제출\n2. 대상\n합성 교사\n3. 제출기한\n2026-12-04\n4. 제출방법\n승인된 제출 경로\n5. 제출자료\n합성 점검표'}/>:<LocalCalendarPanel date="2026-12-04" onClose={vi.fn()}/>}</GoogleCalendarReadProvider></BogunonCalendarRuntime>;
}
async function open(){render(<App/>);await waitFor(()=>expect(list).toHaveBeenCalled());fireEvent.click(screen.getByRole('button',{name:'일정 추가'}));fireEvent.change(await screen.findByLabelText('일정 제목'),{target:{value:'합성 온라인'}});}
async function target(){fireEvent.click(screen.getByRole('button',{name:'BOGUNON 온라인 일정'}));await waitFor(()=>expect(screen.getByRole('button',{name:'BOGUNON 일정 생성'})).toHaveProperty('disabled',false));}
it('keeps three explicit distinct destinations, default local, and no Google or online call for a local save',async()=>{
 await open();expect(screen.getByRole('button',{name:'DESK 로컬 일정'}).getAttribute('aria-pressed')).toBe('true');
 expect(screen.getByRole('button',{name:'Google Calendar 일정'})).toHaveProperty('disabled',true);
 fireEvent.click(screen.getByRole('button',{name:'일정 저장'}));await waitFor(()=>expect(f.save).toHaveBeenCalledOnce());expect(write).not.toHaveBeenCalled();expect(google).not.toHaveBeenCalled();
});
it('writes only the explicitly selected BOGUNON service with stable UUID and no duplicate pending request',async()=>{
 let resolve!:(value:unknown)=>void;write.mockReturnValueOnce(new Promise(done=>{resolve=done;}));await open();await target();
 const form=screen.getByRole('button',{name:'BOGUNON 일정 생성'}).closest('form')!;fireEvent.submit(form);fireEvent.submit(form);
 expect(write).toHaveBeenCalledOnce();const command=write.mock.calls[0]![0] as BogunonCommand;
 expect(command).toMatchObject({accountId:owner,epoch:1,action:'insert',draft:{title:'합성 온라인'}});
 expect(f.save).not.toHaveBeenCalled();expect(google).not.toHaveBeenCalled();
 resolve({ok:false,code:403,message:'합성 권한 거부'});await screen.findByText('합성 권한 거부');
 expect(screen.getByLabelText('일정 제목')).toHaveProperty('value','합성 온라인');
 fireEvent.click(screen.getByRole('button',{name:'BOGUNON 일정 생성'}));await screen.findByText(/온라인 BOGUNON에 저장했습니다/);
 expect(write.mock.calls[1]![0].requestId).toBe(write.mock.calls[0]![0].requestId);
});
it('requires explicit target confirmation again after account change and excludes prior-account rows',async()=>{
 await open();await target();identity={accountId:other,epoch:2};rows=[];changed();
 await waitFor(()=>expect(screen.getByRole('button',{name:'BOGUNON 일정 생성'})).toHaveProperty('disabled',true));
 fireEvent.submit(screen.getByRole('button',{name:'BOGUNON 일정 생성'}).closest('form')!);
 expect(write).not.toHaveBeenCalled();expect(f.save).not.toHaveBeenCalled();
});
it('cancels an online draft without saving anywhere',async()=>{
 await open();await target();fireEvent.click(screen.getByRole('button',{name:'일정 편집 취소'}));expect(write).not.toHaveBeenCalled();expect(f.save).not.toHaveBeenCalled();
});
it('routes official-result prefill through the same online editor only after explicit review and save',async()=>{
 render(<App official/>);await waitFor(()=>expect(list).not.toHaveBeenCalled());fireEvent.click(screen.getByRole('button',{name:'할 일로 등록'}));
 expect(await screen.findByLabelText('일정 제목')).toHaveProperty('value','합성 제출');
 expect(screen.getByLabelText('시작 날짜')).toHaveProperty('value','2026-12-04');
 expect(screen.getByLabelText('설명·메모')).toHaveProperty('value',expect.stringContaining('승인된 제출 경로'));
 expect(write).not.toHaveBeenCalled();await target();fireEvent.click(screen.getByRole('button',{name:'BOGUNON 일정 생성'}));
 await screen.findByRole('button',{name:'일정 등록 완료'});expect(write).toHaveBeenCalledOnce();expect(f.save).not.toHaveBeenCalled();expect(google).not.toHaveBeenCalled();
});
it('deduplicates by service/account/event and preserves online source and unspecified end',()=>{
 const a=projectBogunon(makeRow(other)),b=projectBogunon({...makeRow(other),user_id:other});
 expect(mergeDisplayEvents([],[],[a,a,b])).toHaveLength(2);expect(eventKey(a)).not.toBe(eventKey(b));
 expect(projectBogunon({...makeRow(other),is_all_day:false,start_time:'09:00:00',end_time:null}).endUnspecified).toBe(true);
});

it('edits and deletes only the selected online event with its server version and explicit confirmation',async()=>{
 rows=[makeRow(other)];render(<App/>);
 const entry=(await screen.findAllByRole('button',{name:/BOGUNON · 종일 · 합성 온라인/}))[0]!;
 fireEvent.click(entry);fireEvent.change(await screen.findByLabelText('BOGUNON 일정 제목'),{target:{value:'온라인 수정'}});
 fireEvent.click(screen.getByRole('button',{name:'BOGUNON 일정 저장'}));await waitFor(()=>expect(write).toHaveBeenCalledOnce());
 expect(write.mock.calls[0]![0]).toMatchObject({action:'patch',eventId:other,expectedUpdatedAt:rows[0]!.updated_at,accountId:owner,draft:{title:'온라인 수정'}});
 await waitFor(()=>expect(screen.queryByRole('button',{name:'BOGUNON 일정 저장'})).toBeNull());
 fireEvent.click(screen.getAllByRole('button',{name:/BOGUNON · 종일 · 합성 온라인/})[0]!);
 f.confirm.mockResolvedValueOnce(false);fireEvent.click(screen.getByRole('button',{name:'BOGUNON 일정 삭제'}));await waitFor(()=>expect(f.confirm).toHaveBeenCalled());expect(write).toHaveBeenCalledOnce();
 f.confirm.mockResolvedValue(true);await waitFor(()=>expect(screen.getByRole('button',{name:'BOGUNON 일정 삭제'}).closest('fieldset')).toHaveProperty('disabled',false));
 fireEvent.click(screen.getByRole('button',{name:'BOGUNON 일정 삭제'}));await waitFor(()=>expect(write).toHaveBeenCalledTimes(2));
 expect(write.mock.calls[1]![0]).toMatchObject({action:'delete',eventId:other,expectedUpdatedAt:rows[0]!.updated_at});
 expect(f.save).not.toHaveBeenCalled();expect(google).not.toHaveBeenCalled();
});
it('keeps a failed refresh visibly stale and blocks mutations instead of treating it as empty/synchronized',async()=>{
 rows=[makeRow(other)];render(<App/>);await screen.findAllByRole('button',{name:/BOGUNON · 종일 · 합성 온라인/});
 list.mockRejectedValue(Error('synthetic offline'));fireEvent(window,new Event('focus'));
 await screen.findByText(/온라인 조회에 실패했습니다. 지난 일정은 읽기 전용입니다./);
 fireEvent.click(screen.getAllByRole('button',{name:/BOGUNON · 종일 · 합성 온라인/})[0]!);
 expect((await screen.findByRole('button',{name:'BOGUNON 일정 저장'})).closest('fieldset')).toHaveProperty('disabled',true);
 fireEvent.submit(screen.getByRole('button',{name:'BOGUNON 일정 저장'}).closest('form')!);expect(write).not.toHaveBeenCalled();
});

it('retains every stored date of an event with an unspecified end without persisting a made-up time',()=>{
 const row={...makeRow(other),end_date:'2026-12-06',is_all_day:false,start_time:'09:00:00',end_time:null};
 const event=projectBogunon(row);expect(event.endUnspecified).toBe(true);
 expect(displayEventOnDate(event,'2026-12-04')).toBe(true);expect(displayEventOnDate(event,'2026-12-06')).toBe(true);expect(displayEventOnDate(event,'2026-12-07')).toBe(false);
 expect(row.end_time).toBeNull();
});
