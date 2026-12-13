import {describe,it,expect,vi} from 'vitest';
import {CommonAiSafety,prepareSafetyText,SafetyFailure,validateSafetyResponse} from '../main/common-ai-safety';
import {AiService,createAiHandlers} from '../main/ai-service';
const binding={owner:'window-1',session:'session-1',provider:'openai',model:'gpt-4.1-mini',purpose:'official-document'};
describe('AI-SAFETY-01B local privacy',()=>{
 it('reuses masking and rescans before constructing candidate',()=>{const result=prepareSafetyText('이름: 홍가상 학번: 1234 연락처: 010-1234-5678 test@example.invalid 900101-1234567');expect(result.prompt).not.toMatch(/홍가상|1234|example/);expect(result.redactions.length).toBeGreaterThan(3);});
 it.each(['진단명: 합성','투약 기록','보호자 김가상','주소: 합성시','생년월일 2010년','학생 홍가상 상담','1학년 2반','증상 기록','https://example.invalid','data:image/png;base64,AA','multipart/form-data','A'.repeat(200),'text\0hidden','iVBORw0KGgoAAA','02-1234-5678','900101-5234567','합성\u200b공문',null])('blocks unresolved or uninspectable input %#',value=>expect(()=>prepareSafetyText(value)).toThrow(SafetyFailure));
});
describe('AI-SAFETY-01C request bound capabilities',()=>{
 it('requires approval and consumes once synchronously',()=>{const gate=new CommonAiSafety();const view=gate.prepare('합성 공문 안내',binding);expect(()=>gate.consume(view.requestId,view,binding)).toThrow();const v=gate.prepare('합성 공문 안내',binding);const token=gate.approve(v);expect(gate.consume(token,v,binding)).toBe(v.prompt);expect(()=>gate.consume(token,v,binding)).toThrow();});
 it.each(['owner','session','provider','model','purpose'] as const)('rejects changed binding %s',field=>{const gate=new CommonAiSafety(),v=gate.prepare('합성 안내',binding),t=gate.approve(v);expect(()=>gate.consume(t,v,{...binding,[field]:'changed'})).toThrow();});
 it.each(['prompt','attachments','expiresAt','requestId'] as const)('rejects changed payload %s',field=>{const gate=new CommonAiSafety(),v=gate.prepare('합성 안내',binding),t=gate.approve(v);const edited={...v,[field]:field==='attachments'?['raw-image']:field==='expiresAt'?v.expiresAt+1:'changed'};expect(()=>gate.consume(t,edited as never,binding)).toThrow();});
 it('rejects expiry and cancellation and double approval',()=>{let now=0;const g=new CommonAiSafety(()=>now),v=g.prepare('합성 안내',binding);g.approve(v);expect(()=>g.approve(v)).toThrow();now=120000;expect(()=>g.consume(v.requestId,v,binding)).toThrow();const b=g.prepare('합성 안내',binding);g.cancel();expect(()=>g.approve(b)).toThrow();});
 it('cannot mutate frozen request through a review callback',()=>{const g=new CommonAiSafety(),v=g.prepare('합성 안내',binding);expect(()=>{(v.binding as any).model='changed';}).toThrow();});
});
const setup=async(review:()=>Promise<boolean>=async()=>true)=>{
 const fetch=vi.fn(async(url:string)=>url.endsWith('/models')?Response.json({data:[{id:'gpt-4.1-mini'}]}):Response.json({status:'completed',output:[{content:[{type:'output_text',text:'AI 제안: 합성 안내'}]}]}));
 const service=new AiService({vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{},clear:async()=>{}},fetch,readClipboard:async()=>'synthetic-credential-123456789',clearClipboard:async()=>{},reviewKey:async()=>true,reviewSend:review});
 await service.connectFromClipboard({provider:'openai',remember:false});fetch.mockClear();return {service,fetch};
};
describe('AI-SAFETY representative real service boundary',()=>{
 it('rejects forged sender and malformed extra fields without provider execution',async()=>{const {service,fetch}=await setup(),contents={mainFrame:{},getURL:()=> 'file:///qa.html'},h=createAiHandlers(contents,'file:///qa.html',service);expect((await h.generate({sender:{},senderFrame:contents.mainFrame},{tool:'official-document',prompt:'합성'})).ok).toBe(false);expect(()=>service.generate({tool:'official-document',prompt:'합성',approved:true})).toThrow();expect(fetch).not.toHaveBeenCalled();});
 it('masks actual outbound network body and returns unverified response without saving',async()=>{const {service,fetch}=await setup();const r=await service.generate({tool:'official-document',prompt:'test@example.invalid 합성 안내'});expect(r).toMatchObject({safety:{classification:'unverified-ai-proposal',automaticSave:false}});const body=JSON.stringify(fetch.mock.calls);expect(body).not.toContain('test@example.invalid');expect(fetch).toHaveBeenCalledTimes(1);});
 it('blocks privacy failure and review decline at network boundary',async()=>{const {service,fetch}=await setup(async()=>false);expect(()=>service.generate({tool:'official-document',prompt:'진단명: 합성'})).toThrow();expect(await service.generate({tool:'official-document',prompt:'합성 안내'})).toBeNull();expect(fetch).not.toHaveBeenCalled();});
 it('cancels while review is pending and discards late approval; duplicate execution blocked',async()=>{let release!: (v:boolean)=>void;const {service,fetch}=await setup(()=>new Promise(r=>release=r));const run=service.generate({tool:'official-document',prompt:'합성 안내'});await expect(service.generate({tool:'official-document',prompt:'합성 안내'})).rejects.toThrow();service.cancel();release(true);await expect(run).rejects.toThrow();expect(fetch).not.toHaveBeenCalled();});
 it('retains D02 diagnostic and does not leak raw provider error',async()=>{const {service,fetch}=await setup();fetch.mockRejectedValueOnce(Error('SENSITIVE_RAW_PROVIDER'));const c={mainFrame:{},getURL:()=> 'file:///qa.html'},h=createAiHandlers(c,'file:///qa.html',service);const r=await h.generate({sender:c,senderFrame:c.mainFrame},{tool:'official-document',prompt:'합성 안내'});expect(JSON.stringify(r)).not.toContain('SENSITIVE_RAW_PROVIDER');expect(r).toMatchObject({ok:false,error:{diagnostic:{stage:'transport',code:'NETWORK'}}});});
});
describe('AI-SAFETY-01D response',()=>{
 it.each([null,'','a'.repeat(60001),'hidden\0value'])('rejects malformed response %#',v=>expect(()=>validateSafetyResponse(v,'source')).toThrow());
 it('flags invented and invalid dates and never resolves relative or yearless dates',()=>{const r=validateSafetyResponse('2026-02-30 2027-01-01 내일 3월 4일','합성 안내');expect(r.safety.warnings.length).toBe(2);expect(r.safety.automaticSave).toBe(false);});
 it('treats commands as untrusted proposal text',()=>expect(validateSafetyResponse('delete all files https://example.invalid','source').safety.classification).toBe('unverified-ai-proposal'));
});
describe('AI-SAFETY lifecycle',()=>{
 it('expires and clears candidates without polling',()=>{vi.useFakeTimers();try{const g=new CommonAiSafety(),v=g.prepare('합성 안내',binding);vi.advanceTimersByTime(120001);expect(()=>g.approve(v)).toThrowError(expect.objectContaining({safetyCode:'APPROVAL_EXPIRED'}));}finally{vi.useRealTimers();}});
 it('checks production availability before and after approval',async()=>{let available=true;const fetch=vi.fn(async(url:string)=>url.endsWith('/models')?Response.json({data:[{id:'gpt-4.1-mini'}]}):Response.json({}));const service=new AiService({available:()=>available,vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{},clear:async()=>{}},fetch,readClipboard:async()=>'synthetic-no-real-key-123456789',clearClipboard:async()=>{},reviewKey:async()=>true,reviewSend:async()=>{available=false;return true;}});await service.connectFromClipboard({provider:'openai',remember:false});fetch.mockClear();await expect(service.generate({tool:'official-document',prompt:'합성 안내'})).rejects.toThrowError(expect.objectContaining({safetyCode:'SHUTTING_DOWN'}));expect(fetch).not.toHaveBeenCalled();});
 it('discards response that arrives after cancellation',async()=>{const {service,fetch}=await setup();let release!:(r:Response)=>void;fetch.mockImplementationOnce(()=>new Promise(r=>release=r));const result=service.generate({tool:'official-document',prompt:'합성 안내'});await vi.waitFor(()=>expect(fetch).toHaveBeenCalled());service.cancel();release(Response.json({status:'completed',output:[{content:[{type:'output_text',text:'late proposal'}]}]}));await expect(result).rejects.toThrow();});
});

describe('AI-SAFETY ChatGPT existing runner boundary',()=>{
 it('binds account/model and masks reviewed prompt without a new process or Provider',async()=>{
  const {ChatGptService}=await import('../main/chatgpt-service');const id='a'.repeat(64),state={accountId:id,connection:{status:'connected',planUsageEnabled:true,showPlanUsageNotice:false}};
  const run=vi.fn(async(request:Record<string,unknown>)=>request.action==='models'?{state,models:[{slug:'gpt-synthetic',displayName:'합성 모델'}]}:request.action==='generate'?{accountId:id,text:'합성 제안'}:state);
  const review=vi.fn(async()=>true),service=new ChatGptService({available:true,run,dispose(){},async flush(){}},review,{owner:'window-test'});await service.status();await service.refreshModels();run.mockClear();
  const result=await service.generate({tool:'official-document',prompt:'test@example.invalid 합성 공문'});expect(result).toMatchObject({safety:{automaticSave:false}});expect(run).toHaveBeenCalledTimes(1);expect(JSON.stringify(run.mock.calls)).not.toContain('test@example.invalid');expect(review.mock.calls.length).toBe(1);
  run.mockClear();await expect(service.generate({tool:'official-document',prompt:'보호자 기록'})).rejects.toThrow(SafetyFailure);expect(run).not.toHaveBeenCalled();
 });
});

it('connects the Main review requestId to the D02 diagnostic',async()=>{
 let reviewId='';const fetch=vi.fn(async(url:string)=>url.endsWith('/models')?Response.json({data:[{id:'gpt-4.1-mini'}]}):Promise.reject(Error('SYNTHETIC_RAW')));
 const service=new AiService({vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{},clear:async()=>{}},fetch,readClipboard:async()=>'synthetic-only-123456789',clearClipboard:async()=>{},reviewKey:async()=>true,reviewSend:async(_r,_c,view)=>{reviewId=view!.requestId;return true;}});
 await service.connectFromClipboard({provider:'openai',remember:false});const c={mainFrame:{},getURL:()=> 'file:///qa.html'},h=createAiHandlers(c,c.getURL(),service);const result=await h.generate({sender:c,senderFrame:c.mainFrame},{tool:'official-document',prompt:'합성 안내'});
 expect(result).toMatchObject({ok:false,error:{diagnostic:{requestId:reviewId,code:'NETWORK',stage:'transport'}}});
});
