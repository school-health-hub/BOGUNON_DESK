// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,fireEvent,waitFor} from '@testing-library/react';
import {SchoolHealthTools} from '../renderer/SchoolHealthTools';
import {healthInputs,type HealthRequest} from '../workspace-health-protocol';
import {medicationInventoryBridge} from '../renderer/medication-inventory-bridge';
import type {Bridge,State} from '../../school-workspace/school07/core/types';
afterEach(()=>{cleanup();vi.restoreAllMocks();});
const school='10000000-0000-4000-8000-000000000001',id='20000000-0000-4000-8000-000000000001';
const status={available:true,role:'SCHOOL_ADMIN',canManage:true,canImport:true,canDelegate:true,sources:[],assistants:[]};
function setup(kind:'aed'|'event'|'medicine'='aed',request?:HealthRequest){
 const invoke=vi.fn<HealthRequest>().mockImplementation(async(op,input)=>op==='status'?status:op==='read'?{kind:input.kind,canManage:true,devices:[],checks:[],events:[],prep:[]}:{id});
 render(<SchoolHealthTools school={school} schoolName="합성 학교" kind={kind} inventory={{command:async()=>({phase:'locked',items:[],locations:[],lots:[],movements:[]})}} request={request??invoke} onArchive={()=>{}}/>);return invoke;
}
it('uses strict existing WEB health contracts and rejects authority injection',()=>{
 expect(healthInputs.status.safeParse({school,role:'SCHOOL_ADMIN'}).success).toBe(false);
 expect(healthInputs.commit_import.safeParse({school,kind:'aed',ids:[id],request:id,fingerprint:'a'.repeat(64),consent:false}).success).toBe(false);
});
it('creates AED through exact school/version/request input and then rereads',async()=>{
 const r=setup();await screen.findByRole('button',{name:'+ 학교 AED 등록'});fireEvent.click(screen.getByRole('button',{name:'+ 학교 AED 등록'}));
 fireEvent.change(screen.getByLabelText('AED 이름'),{target:{value:'합성 기기'}});fireEvent.change(screen.getByLabelText('설치 위치'),{target:{value:'합성 위치'}});
 fireEvent.click(screen.getByRole('button',{name:'학교 자료 저장'}));
 await waitFor(()=>expect(r).toHaveBeenCalledWith('save_device',expect.objectContaining({school,id:null,version:0,name:'합성 기기',location:'합성 위치',request:expect.any(String)})));
 await screen.findByText('저장했습니다. 최신 학교 자료로 확인합니다.');
 expect(r.mock.calls.filter(c=>c[0]==='save_device')).toHaveLength(1);
});
it('assistant reads preparations/checks but cannot see management or private import',async()=>{
 const r:HealthRequest=async(op,input)=>op==='status'?{...status,role:'HEALTH_ASSISTANT',canManage:false,canImport:false,canDelegate:false}:op==='read'?{kind:input.kind,canManage:false,devices:[],checks:[],events:[],prep:[]}:{id};
 setup('event',r);await screen.findByText('등록된 학교 행사가 없습니다.');
 expect(screen.queryByRole('button',{name:'+ 학교 행사 등록'})).toBeNull();
 expect(screen.queryByText(/내 기존.*가져오기/)).toBeNull();
});
it.each(['OUTCOME_UNKNOWN','CONFLICT'])('uncertain/conflicting save %s blocks resubmit until explicit fresh read',async(code)=>{
 let fail=true;const r=vi.fn<HealthRequest>().mockImplementation(async(op,input)=>{if(op==='status')return status;if(op==='read')return {kind:input.kind,canManage:true,devices:[],checks:[],events:[],prep:[]};if(fail)throw Object.assign(Error('결과 확인 필요'),{code});return {id};});
 setup('aed',r);fireEvent.click(await screen.findByRole('button',{name:'+ 학교 AED 등록'}));fireEvent.change(screen.getByLabelText('AED 이름'),{target:{value:'합성'}});fireEvent.change(screen.getByLabelText('설치 위치'),{target:{value:'위치'}});
 const save=screen.getByRole('button',{name:'학교 자료 저장'});fireEvent.click(save);fireEvent.click(save);await screen.findByText(/중복 저장하지 말고/);
 expect(r.mock.calls.filter(c=>c[0]==='save_device')).toHaveLength(1);expect(screen.queryByText(/저장했습니다/)).toBeNull();expect((save.closest('fieldset') as HTMLFieldSetElement).disabled).toBe(true);
 fail=false;fireEvent.click(screen.getByRole('button',{name:'최신 자료 조회'}));await waitFor(()=>expect(screen.queryByRole('button',{name:'학교 자료 저장'})).toBeNull());expect((screen.getByRole('button',{name:'+ 학교 AED 등록'}) as HTMLButtonElement).disabled).toBe(false);
});
it('same stock IDs/lot/movement are filtered rather than cloned; create fixes category',async()=>{
 const state={phase:'ready',items:[{item_id:id,category:'의약품'},{item_id:'other',category:'물품'}],item:{item_id:'other',category:'물품'},lots:[{}],movements:[{}],locations:[]} as unknown as State;
 const command=vi.fn(async()=>state);const b=medicationInventoryBridge({command} as Bridge);const value=await b.command('create',{school,payload:{name:'합성'}});
 expect(command).toHaveBeenCalledWith('create',{school,payload:{name:'합성',category:'의약품'}});expect(value.items.map(i=>i.item_id)).toEqual([id]);expect(value.item).toBeUndefined();expect(value.lots).toEqual([]);
});
it('CLOSED is explicit rather than an empty AED list',async()=>{
 setup('aed',async()=>({...status,available:false}));await screen.findByText(/학교 공동 운영 기능을 준비/);expect(screen.queryByText('등록된 학교 AED가 없습니다.')).toBeNull();
});
