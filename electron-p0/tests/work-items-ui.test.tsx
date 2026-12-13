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
 let offline=false;const mutate=vi.fn(async()=>{offline=true;return {ok:false as const,code:503,message:'전송 결과 확인 중'};});
 bridge({mutate,snapshot:async()=>offline?{ok:false,code:503,message:'합성 오프라인'}:{ok:true,data:structuredClone(view)}});
 render(<WorkItemsPanel/>);await screen.findByRole('button',{name:'온라인 업무 저장'});
 fireEvent.change(screen.getByLabelText('온라인 업무 제목'),{target:{value:'합성 대기 업무'}});
 fireEvent.click(screen.getByRole('button',{name:'온라인 업무 저장'}));
 await waitFor(()=>expect(mutate).toHaveBeenCalledOnce());await waitFor(()=>expect(screen.getByLabelText('온라인 업무 제목').closest('fieldset')).toHaveProperty('disabled',true));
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
