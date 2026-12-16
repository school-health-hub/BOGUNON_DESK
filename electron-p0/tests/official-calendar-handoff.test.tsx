// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import type {ReactNode} from 'react';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalEventStore,createLocalEventHandlers} from '../main/local-events';
import {LocalCalendarPanel} from '../renderer/local-calendar/LocalCalendarPanel';
import {LocalCalendarProvider} from '../renderer/local-calendar/LocalCalendarProvider';
import {OfficialCalendarHandoff} from '../renderer/official-document/OfficialCalendarHandoff';
import {OfficialAiWorkflow} from '../renderer/official-document/OfficialAiWorkflow';
import {officialCalendarPrefill,reviewedOfficialSummary} from '../renderer/official-document/calendarDraft';
import {GoogleCalendarReadProvider} from '../renderer/google-calendar/GoogleCalendarReadProvider';
import {createEmptyOfficialDocumentInput} from '../../src/official-document/documentGenerator';
import {formatOfficialDocumentSummary,extractOfficialDocumentSummary} from '../../src/official-document/summaryExtractor';
import type {GoogleEvent,GoogleReadSource} from '../renderer/google-calendar/read-model';

const f=vi.hoisted(()=>({confirm:vi.fn()}));
vi.mock('../renderer/WorkConfirmation',()=>({useWorkConfirmation:()=>f.confirm}));
vi.mock('../renderer/SurfaceDialog',()=>({SurfaceDialog:({children,title,onClose,headerAction}:{
 children:ReactNode;title:string;onClose:()=>void;headerAction?:ReactNode
})=><section role="dialog" aria-label={title}>{headerAction}<button type="button" onClick={onClose}>합성 일정창 닫기</button>{children}</section>}));
vi.mock('../../src/dashboard/WidgetSessionContext',()=>({useWidgetSession:()=>({now:new Date('2026-12-03T00:00:00Z')})}));
const roots:string[]=[];
beforeEach(()=>{f.confirm.mockReset().mockResolvedValue(true);});
afterEach(async()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();for(const root of roots.splice(0))await rm(root,{recursive:true,force:true});});
const id='33333333-3333-4333-8333-333333333333';
const sourceText='대상: 합성 교사\n감염병 예방 안전주간 운영 결과를 제출하여 주시기 바랍니다.\n제출기한: 2026-12-21\n제출방법: 붙임2 결과 서식으로 교내통 제출\n제출자료: 자체 모의훈련 결과\n- 자체점검 결과\n붙임: 결과 서식\n담당자: 저장하지 않을 연락처';
const resultText=formatOfficialDocumentSummary(extractOfficialDocumentSummary(sourceText));
const googleEvent:GoogleEvent={source:'GOOGLE_CALENDAR',accountId:'synthetic-account',calendarId:'qa-calendar',eventId:'synthetic-event',etag:'"v1"',title:'검토된 Google 합성 일정',timeZone:'Asia/Seoul',timing:{allDay:true,start:'2026-12-21',endExclusive:'2026-12-22'}};
const makeSource=()=>({accountId:'synthetic-account',listCalendars:async()=>[
 {id:'qa-calendar',title:'QA 전용',timeZone:'Asia/Seoul',accessRole:'owner' as const},
 {id:'readonly',title:'읽기 전용',timeZone:'Asia/Seoul',accessRole:'reader' as const},
],listEvents:async()=>[] as GoogleEvent[]} satisfies GoogleReadSource);
async function setup(source:GoogleReadSource|null=null){
 const root=await mkdtemp(join(tmpdir(),'official-calendar-'));roots.push(root);
 const store=new LocalEventStore(root),frame={},contents={mainFrame:frame,getURL:()=> 'file:///synthetic'};
 const handlers=createLocalEventHandlers(contents,contents.getURL(),store),sender={sender:contents,senderFrame:frame};
 const save=vi.fn((input:Parameters<typeof handlers.save>[1])=>handlers.save(sender,input));
 const tasks=vi.fn();
 vi.stubGlobal('electronWork',{events:{load:()=>handlers.load(sender),save,remove:vi.fn()},tasks:{save:tasks}});
 const submit=vi.fn().mockResolvedValue({ok:true,data:googleEvent});vi.stubGlobal('electronGoogleCalendarWrite',{submit});
 const busy=vi.fn();
 render(<GoogleCalendarReadProvider source={source}><LocalCalendarProvider><OfficialCalendarHandoff text={resultText} onBusyChange={busy}/></LocalCalendarProvider></GoogleCalendarReadProvider>);
 return {store,save,submit,tasks,busy};
}
it('maps existing structured results without source/contact copies and preserves explicit deadline/method/materials',()=>{
 const input=officialCalendarPrefill(resultText,id);
 expect(input.title).toBe('감염병 예방 안전주간 운영 결과 제출');
 expect(input.date).toBe('2026-12-21');
 expect(input.description).toContain('붙임2 결과 서식으로 교내통 제출');
 expect(input.description).toContain('자체 모의훈련 결과');
 expect(input.description).toContain('자체점검 결과');
 expect(input.description).not.toContain('저장하지 않을 연락처');
 expect(input.id).toBe(id);
});
it.each(['12월 21일','2026-12-21 ~ 2026-12-22','2026-02-30','2026-12-21 예정','확인 필요'])('requires manual confirmation for uncertain date %s',(deadline)=>{
 const text=resultText.replace('2026-12-21',deadline);
 const input=officialCalendarPrefill(text,id);
 expect(input.date).toBeNull();expect(input.review).toContain('직접 확인');
});
it('maps the existing numbered AI sections without another AI/parser service',()=>{
 const input=officialCalendarPrefill('1. 내가 해야 할 일\n- 점검 결과 제출\n2. 대상\n합성 교사\n3. 제출기한\n2026-12-21\n4. 제출방법\n교내통\n5. 제출자료\n- 점검표\n6. 붙임\n- 결과 서식',id);
 expect(input.title).toBe('점검 결과 제출');expect(input.date).toBe('2026-12-21');expect(input.description).toContain('교내통');
 expect(reviewedOfficialSummary(sourceText).deadline.value).toBe('2026-12-21');
});
it('prefills editable title/date/description but writes nothing until explicit local save, then locks repeated registration',async()=>{
 const c=await setup();
 fireEvent.click(screen.getByRole('button',{name:'할 일로 등록'}));
 const title=await screen.findByLabelText('일정 제목');
 expect(title).toHaveProperty('value','감염병 예방 안전주간 운영 결과 제출');
 expect(screen.getByLabelText('시작 날짜')).toHaveProperty('value','2026-12-21');
 expect(screen.getByLabelText('설명·메모')).toHaveProperty('value',expect.stringContaining('교내통 제출'));
 expect(c.save).not.toHaveBeenCalled();expect(c.submit).not.toHaveBeenCalled();expect(c.tasks).not.toHaveBeenCalled();
 fireEvent.change(title,{target:{value:'사용자 검토 제목'}});
 fireEvent.change(screen.getByLabelText('설명·메모'),{target:{value:'사용자가 확인한 제출 방법'}});
 await waitFor(()=>expect(screen.getByRole('button',{name:'일정 저장'})).toHaveProperty('disabled',false));
 const button=screen.getByRole('button',{name:'일정 저장'});
 fireEvent.submit(button.closest('form')!);fireEvent.submit(button.closest('form')!);
 await screen.findByText('선택한 일정 시스템에 등록했습니다. 기존 공문과 로컬 업무는 변경하지 않았습니다.');
 expect(c.save).toHaveBeenCalledOnce();expect(c.submit).not.toHaveBeenCalled();expect(c.tasks).not.toHaveBeenCalled();
 expect((await c.store.load()).document.events).toHaveLength(1);
 expect((await c.store.load()).document.events[0]).toMatchObject({title:'사용자 검토 제목',description:'사용자가 확인한 제출 방법'});
 expect(screen.getByRole('button',{name:'일정 등록 완료'})).toHaveProperty('disabled',true);
 expect(c.busy).toHaveBeenLastCalledWith(false);
});
it('cancel writes nothing and reopening retains the same request identity',async()=>{
 const c=await setup();
 vi.spyOn(crypto,'randomUUID').mockReturnValueOnce(id);
 fireEvent.click(screen.getByRole('button',{name:'할 일로 등록'}));
 await screen.findByLabelText('일정 제목');
 fireEvent.click(screen.getByRole('button',{name:'합성 일정창 닫기'}));
 await waitFor(()=>expect(screen.queryByLabelText('일정 제목')).toBeNull());
 expect(c.save).not.toHaveBeenCalled();expect(c.submit).not.toHaveBeenCalled();
 expect((await c.store.load()).document.events).toHaveLength(0);
 fireEvent.click(screen.getByRole('button',{name:'할 일로 등록'}));
 await screen.findByLabelText('일정 제목');
 await waitFor(()=>expect(screen.getByRole('button',{name:'일정 저장'})).toHaveProperty('disabled',false));
 fireEvent.click(screen.getByRole('button',{name:'일정 저장'}));
 await screen.findByRole('button',{name:'일정 등록 완료'});
 expect(c.save).toHaveBeenCalledOnce();
 expect(c.save.mock.calls[0]![0]).toMatchObject({event:{id}});
});
it('uses the unchanged explicit Google destination and existing insert IPC, with failure/retry UUID and no local fallback',async()=>{
 const c=await setup(makeSource());c.submit.mockResolvedValueOnce({ok:false,status:403});
 fireEvent.click(screen.getByRole('button',{name:'할 일로 등록'}));
 await screen.findByLabelText('일정 제목');
 fireEvent.click(screen.getByRole('button',{name:'Google Calendar 일정'}));
 await waitFor(()=>expect(screen.getByLabelText('Google 저장 캘린더')).toHaveProperty('disabled',false));
 expect(screen.queryByRole('option',{name:'읽기 전용'})).toBeNull();
 expect(screen.getByRole('button',{name:'Google 일정 생성'})).toHaveProperty('disabled',true);
 fireEvent.change(screen.getByLabelText('Google 저장 캘린더'),{target:{value:'qa-calendar'}});
 const button=screen.getByRole('button',{name:'Google 일정 생성'});
 fireEvent.submit(button.closest('form')!);fireEvent.submit(button.closest('form')!);
 await screen.findByText(/캘린더 쓰기 권한/);
 expect(c.submit).toHaveBeenCalledOnce();expect(c.save).not.toHaveBeenCalled();
 expect(screen.getByLabelText('일정 제목')).toHaveProperty('value','감염병 예방 안전주간 운영 결과 제출');
 fireEvent.click(screen.getByRole('button',{name:'Google 일정 생성'}));
 await screen.findByRole('button',{name:'일정 등록 완료'});
 expect(c.submit).toHaveBeenCalledTimes(2);
 expect(c.submit.mock.calls[0]![0]).toMatchObject({action:'insert',calendarId:'qa-calendar',draft:{title:'감염병 예방 안전주간 운영 결과 제출',start:'2026-12-21',endExclusive:'2026-12-22'}});
 expect(c.submit.mock.calls[1]![0].requestId).toBe(c.submit.mock.calls[0]![0].requestId);
 expect(c.save).not.toHaveBeenCalled();expect(c.tasks).not.toHaveBeenCalled();
});
it('shows the handoff on actual existing analysis output and does not initiate new AI generation',async()=>{
 const input=createEmptyOfficialDocumentInput();
 const context={version:'synthetic-v1',sessionId:1,source:sourceText,draft:null,input,busy:false,apply:vi.fn(),onBusyChange:vi.fn(),onDirtyChange:vi.fn()};
 const generate=vi.fn();
 vi.stubGlobal('electronWork',{ai:{status:async()=>({ok:true,data:{connected:false,busy:false}}),generate}});
 const view=render(<OfficialAiWorkflow context={context} onSettings={vi.fn()}/>);
 expect(screen.queryByRole('button',{name:'할 일로 등록'})).toBeNull();
 fireEvent.change(screen.getByRole('combobox',{name:'공문 AI 작업'}),{target:{value:'summary'}});
 fireEvent.change(screen.getByLabelText('분석할 문서'),{target:{value:'source'}});
 fireEvent.click(screen.getByRole('button',{name:'선택 문서 로컬 핵심정리'}));
 const result=screen.getByRole('region',{name:'공문 AI 제안'});
 expect(within(result).getByRole('button',{name:'할 일로 등록'})).toBeTruthy();
 expect(generate).not.toHaveBeenCalled();
 view.rerender(<OfficialAiWorkflow context={{...context,version:'changed',source:'바뀐 원문'}} onSettings={vi.fn()}/>);
 expect(screen.getByRole('button',{name:'할 일로 등록'})).toHaveProperty('disabled',true);
});

it('leaves uncertain prefilled dates empty and refuses save until the user supplies them',async()=>{
 const c=await setup();cleanup();
 render(<LocalCalendarProvider><OfficialCalendarHandoff text={resultText.replace('2026-12-21','12월 21일')} onBusyChange={vi.fn()}/></LocalCalendarProvider>);
 fireEvent.click(screen.getByRole('button',{name:'할 일로 등록'}));
 await screen.findByLabelText('일정 제목');
 expect(screen.getByLabelText('시작 날짜')).toHaveProperty('value','');
 expect(screen.getByLabelText('종료 날짜')).toHaveProperty('value','');
 await waitFor(()=>expect(screen.getByRole('button',{name:'일정 저장'})).toHaveProperty('disabled',false));
 fireEvent.submit(screen.getByRole('button',{name:'일정 저장'}).closest('form')!);
 await screen.findByText(/날짜|형식/, {selector:'p[role=status]'});
 expect(c.save).not.toHaveBeenCalled();expect(c.submit).not.toHaveBeenCalled();
});

it('returns to the document on editor cancel without any save',async()=>{
 const c=await setup();
 fireEvent.click(screen.getByRole('button',{name:'할 일로 등록'}));
 await screen.findByLabelText('일정 제목');
 fireEvent.click(screen.getByRole('button',{name:'일정 편집 취소'}));
 expect(screen.queryByLabelText('일정 제목')).toBeNull();
 expect(screen.getByRole('button',{name:'할 일로 등록'})).toHaveProperty('disabled',false);
 expect(c.save).not.toHaveBeenCalled();expect(c.submit).not.toHaveBeenCalled();
 expect(c.busy).toHaveBeenLastCalledWith(false);
});
it('does not mark an unrelated calendar save as completion of the document handoff',async()=>{
 const c=await setup();cleanup();
 const saved=vi.fn();
 render(<LocalCalendarProvider><LocalCalendarPanel initialDraft={officialCalendarPrefill(resultText,id)} date="2026-12-21" onSaved={saved} onClose={vi.fn()}/></LocalCalendarProvider>);
 await screen.findByLabelText('일정 제목');
 fireEvent.click(screen.getByRole('button',{name:'2026-12-22 일정 0개'}));
 await waitFor(()=>expect(screen.queryByLabelText('일정 제목')).toBeNull());
 await waitFor(()=>expect(screen.getByRole('button',{name:'일정 추가'})).toHaveProperty('disabled',false));
 fireEvent.click(screen.getByRole('button',{name:'일정 추가'}));
 fireEvent.change(await screen.findByLabelText('일정 제목'),{target:{value:'다른 합성 일정'}});
 fireEvent.click(screen.getByRole('button',{name:'일정 저장'}));
 await screen.findByText(/일정을 저장했습니다. 이 PC의 일정과 위젯에 반영됩니다/);
 expect((await c.store.load()).document.events).toMatchObject([{title:'다른 합성 일정',startDate:'2026-12-22'}]);
 expect(c.save).toHaveBeenCalledOnce();
 expect(c.save.mock.calls[0]![0]).not.toMatchObject({event:{id}});
 expect(saved).not.toHaveBeenCalled();
});
