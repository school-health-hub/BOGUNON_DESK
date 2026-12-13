// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup,waitFor} from '@testing-library/react';
import {WorkItemsPanel} from '../renderer/bogunon-calendar/WorkItemsPanel';
import type {WorkBridge,WorkView} from '../work-items-protocol';
vi.mock('../renderer/WorkConfirmation',()=>({useWorkConfirmation:()=>async()=>true}));
const owner='11111111-1111-4111-8111-111111111111',identity={accountId:owner,epoch:1};
const view:WorkView={snapshot:{events:[],tasks:[],deletions:[],eventLinks:[],eventReminders:[],taskLinks:[],taskReminders:[],checklist:[]},stale:false,pending:[]};
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
function bridge(overrides:Partial<WorkBridge>={}){
 const value:WorkBridge={status:async()=>({ok:true,data:{enabled:true,identity}}),snapshot:async()=>({ok:true,data:structuredClone(view)}),mutate:async()=>({ok:false,code:503,message:'synthetic unavailable'}),retry:async()=>({ok:true,data:structuredClone(view)}),resolve:async()=>({ok:true,data:structuredClone(view)}),...overrides};
 vi.stubGlobal('electronWorkItems',value);return value;
}
it('keeps the feature invisible when disabled',async()=>{
 const snapshot=vi.fn();bridge({status:async()=>({ok:true,data:{enabled:false,identity:null}}),snapshot});render(<WorkItemsPanel/>);
 await waitFor(()=>expect(screen.queryByRole('heading')).toBeNull());expect(snapshot).not.toHaveBeenCalled();
});
it('locks ambiguous creates until owner queue reconciliation while preserving the input',async()=>{
 let offline=false;const mutate=vi.fn(async(_input:Parameters<WorkBridge['mutate']>[0])=>{offline=true;return {ok:false as const,code:503,message:'전송 결과 확인 중'};});
 bridge({mutate,snapshot:async()=>offline?{ok:false,code:503,message:'합성 오프라인'}:{ok:true,data:structuredClone(view)}});
 render(<WorkItemsPanel/>);await screen.findByRole('button',{name:'온라인 업무 저장'});
 fireEvent.change(screen.getByLabelText('온라인 업무 제목'),{target:{value:'합성 대기 업무'}});
 fireEvent.click(screen.getByRole('button',{name:'온라인 업무 저장'}));
 await waitFor(()=>expect(mutate).toHaveBeenCalledOnce());await waitFor(()=>expect(screen.getByLabelText('온라인 업무 제목').closest('fieldset')).toHaveProperty('disabled',true));
 expect(mutate.mock.calls[0]![0].operation.values).toMatchObject({category:'other',memo:null});
 expect((screen.getByLabelText('온라인 업무 제목') as HTMLInputElement).value).toBe('합성 대기 업무');
 fireEvent.submit(screen.getByRole('button',{name:'온라인 업무 저장'}).closest('form')!);
 // Main's durable queue is the final authority even for forged/repeated Renderer submissions.
 expect(mutate).toHaveBeenCalledOnce();
});
it('clears a draft and canonical view on account notification',async()=>{
 let changed=()=>{},signedIn=true;bridge({status:async()=>({ok:true,data:{enabled:true,identity:signedIn?identity:null}})});
 vi.stubGlobal('electronBogunonCalendar',{onChange:(listener:()=>void)=>{changed=listener;return()=>{};}});
 render(<WorkItemsPanel/>);await screen.findByLabelText('온라인 업무 제목');fireEvent.change(screen.getByLabelText('온라인 업무 제목'),{target:{value:'이전 계정 초안'}});
 signedIn=false;changed();await screen.findByText('BOGUNON 계정을 연결해 주세요.');expect((screen.getByLabelText('온라인 업무 제목') as HTMLInputElement).value).toBe('');
});
it('an empty retry queue is not an acknowledgement and cannot discard an unsaved draft',async()=>{
 const mutate=vi.fn(async(_input:Parameters<WorkBridge['mutate']>[0])=>({ok:false as const,code:503,message:'합성 보안 저장 실패'}));
 bridge({mutate,retry:async()=>({ok:true,data:{...view,acknowledged:[]}})});render(<WorkItemsPanel/>);
 fireEvent.change(await screen.findByLabelText('온라인 업무 제목'),{target:{value:'아직 저장되지 않은 합성 초안'}});fireEvent.click(screen.getByRole('button',{name:'온라인 업무 저장'}));await waitFor(()=>expect(mutate).toHaveBeenCalledOnce());
 await waitFor(()=>expect(screen.getByRole('button',{name:'대기 요청 재시도'})).toHaveProperty('disabled',false));fireEvent.click(screen.getByRole('button',{name:'대기 요청 재시도'}));
 await screen.findByText(/대기 요청의 처리 결과/);expect((screen.getByLabelText('온라인 업무 제목') as HTMLInputElement).value).toBe('아직 저장되지 않은 합성 초안');
});
it('undo restores the previous server status and preserves canonical bundle relations',async()=>{
 const id='22222222-2222-4222-8222-222222222222';
 const row={id,user_id:owner,title:'합성 회신 업무',sync_version:7,status:'completed',last_non_completed_status:'waitingForReply',category:'officialDocument',priority:'high',scheduled_date:'2026-12-13',due_date:null,memo:'기존 합성 메모'};
 const detailed:WorkView={...view,snapshot:{...view.snapshot!,tasks:[row],checklist:[{user_id:owner,task_id:id,title:'두 번째',is_completed:true,position:1},{user_id:owner,task_id:id,title:'첫 번째',is_completed:false,position:0}],taskLinks:[{user_id:owner,task_id:id,title:'합성 링크',url:'https://example.test'}],taskReminders:[{user_id:owner,task_id:id,offset_minutes:30,reference_type:'due'}]}};
 const mutate=vi.fn(async(_input:Parameters<WorkBridge['mutate']>[0])=>({ok:true as const,data:row}));
 bridge({snapshot:async()=>({ok:true,data:detailed}),mutate});render(<WorkItemsPanel/>);
 fireEvent.click(await screen.findByRole('button',{name:'완료 취소',exact:true}));await waitFor(()=>expect(mutate).toHaveBeenCalledOnce());
 expect(mutate.mock.calls[0]![0]).toMatchObject({identity,operation:{kind:'task',action:'update',id,expectedVersion:7,values:{title:row.title,status:'waitingForReply',category:'officialDocument',priority:'high',memo:row.memo},checklist:[{title:'첫 번째',isCompleted:false},{title:'두 번째',isCompleted:true}],links:[{title:'합성 링크',url:'https://example.test'}],reminders:[{offsetMinutes:30,referenceType:'due'}]}});
});
