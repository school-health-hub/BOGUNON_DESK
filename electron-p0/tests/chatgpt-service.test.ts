import {it,expect,vi} from 'vitest';
import {ChatGptService,createChatGptHandlers} from '../main/chatgpt-service';
import {ChatGptError} from '../main/chatgpt-process';
import {AiSafetyAuthority,type SafetyOwner} from '../main/ai-safety/authority';
import {withSudariChatGptApproval} from '../main/sudari-chatgpt-approval';
import type {ChatGptNativePort} from '../main/chatgpt-native';
import {AiService} from '../main/ai-service';
const account='a'.repeat(64);
const native=(enabled=true,id=account)=>({accountId:id,connection:{status:'connected',email:'synthetic@example.invalid',planUsageEnabled:enabled,showPlanUsageNotice:false}});
function setup(){const run=vi.fn(async(request:Record<string,unknown>,_signal:AbortSignal):Promise<unknown>=>{
 if(request.action==='models')return {state:native(),models:[{slug:'gpt-synthetic',displayName:'합성 모델'}]};
 if(request.action==='generate')throw Error('Legacy CLI generation is forbidden');
 if(request.action==='disconnect')return {accountId:account,connection:{status:'disconnected',planUsageEnabled:false,showPlanUsageNotice:false}};
 return native();});const runner={available:true,run,dispose:vi.fn(),flush:vi.fn(async()=>{})},review=vi.fn(async()=>true);const send=vi.fn<ChatGptNativePort['generate']>(async()=> '합성 응답');
 const service=new ChatGptService(runner,review,{generate:send}),authority=new AiSafetyAuthority(()=>true);
 const frame={};const owner={contents:{mainFrame:frame,getURL:()=> 'file:///sudari'},frame} as unknown as SafetyOwner;
 const write=(prompt='보건실 행사 안내 문구를 작성해 주세요.')=>service.generateSudari((current,signal,dispatch)=>
  withSudariChatGptApproval(authority,owner,current,prompt,signal,dispatch));
 return {runner,review,service,send,write};}
async function ready(ctx:ReturnType<typeof setup>){await ctx.service.status();await ctx.service.refreshModels();}
it('status reads local state only; sign-in and catalog do not claim a completed AI call',async()=>{const c=setup();await c.service.status();expect(c.runner.run.mock.calls[0][0]).toEqual({action:'state'});expect(c.service.snapshot()).toMatchObject({phase:'ready',model:null,textCallVerified:false});await c.service.signIn();await c.service.refreshModels();expect(c.service.snapshot()).toMatchObject({model:'gpt-synthetic',textCallVerified:false});});
it('rejects missing plan permission, unknown models, PII and arbitrary request fields',async()=>{const c=setup();c.runner.run.mockResolvedValueOnce(native(false));await c.service.status();await expect(c.service.generate({tool:'finder',prompt:'합성'})).rejects.toThrow();expect(c.review).not.toHaveBeenCalled();await ready(c);await expect(c.service.selectModel({model:'arbitrary'})).rejects.toThrow();for(const value of [{tool:'finder',prompt:'이름: 홍길동'},{tool:'finder',prompt:'합성',url:'https://example.com'}])await expect(c.service.generate(value)).rejects.toThrow();expect(c.review).not.toHaveBeenCalled();});
it('keeps the shared action blocked and sends one exact approved native request without retry',async()=>{
 const c=setup();await ready(c);
 await expect(c.service.generate({tool:'finder',prompt:'합성'})).rejects.toMatchObject({reason:'LEGACY_BLOCKED'});
 expect(c.send).not.toHaveBeenCalled();
 expect(await c.write()).toEqual({text:'합성 응답'});
 expect(c.send).toHaveBeenCalledTimes(1);
 const [approval,generation,model,signal]=c.send.mock.calls[0];
 expect(approval).toMatchObject({accountId:account,model:'gpt-synthetic',generation,method:'POST',url:'https://api.openai.com/v1/responses'});
 expect(model).toBe('gpt-synthetic');expect(signal).toBeInstanceOf(AbortSignal);
 expect(JSON.parse(approval.body)).toEqual({model,input:[{role:'user',content:'보건실 행사 안내 문구를 작성해 주세요.'}],store:false,stream:true});
 expect(c.service.snapshot().textCallVerified).toBe(true);
 c.send.mockRejectedValueOnce(new ChatGptError('usageLimitExceeded'));
 await expect(c.write()).rejects.toThrow(/한도/);
 expect(c.send).toHaveBeenCalledTimes(2);
 expect(c.runner.run.mock.calls.every(([request])=>request.action!=='generate')).toBe(true);
 await c.service.status();expect(c.service.snapshot().phase).toBe('usage-limit');
});
it('cancels native work and discards a late reply',async()=>{
 const c=setup();await ready(c);let done!:(text:string)=>void;
 c.send.mockImplementationOnce(()=>new Promise(resolve=>{done=resolve;}));
 const pending=expect(c.write()).rejects.toThrow(/취소|취소됐/);
 expect(c.send).toHaveBeenCalledOnce();c.service.cancel();done('늦은 응답');
 await pending;expect(c.service.snapshot().textCallVerified).toBe(false);
});
it('rejects a native identity change and clears model state on account replacement',async()=>{
 const c=setup();await ready(c);
 c.send.mockRejectedValueOnce(new ChatGptError('accountChanged'));
 await expect(c.write()).rejects.toThrow(/계정이 변경/);
 expect(c.service.snapshot()).toMatchObject({phase:'reauthentication-required',model:null,textCallVerified:false});
 c.runner.run.mockResolvedValueOnce(native(true,'b'.repeat(64)));
 await c.service.signIn();
 expect(c.service.snapshot()).toMatchObject({accountId:'b'.repeat(64),models:[],model:null,textCallVerified:false});
});
it('keeps API credentials intact through ChatGPT sign-in, failure and disconnect',async()=>{const stored={provider:'openai' as const,key:'synthetic-api-key',model:'gpt-synthetic'},vault={available:true,exists:vi.fn(async()=>true),read:vi.fn(async()=>stored),write:vi.fn(),clear:vi.fn()};const api=new AiService({vault,fetch:vi.fn(),readClipboard:vi.fn(),clearClipboard:vi.fn(),reviewKey:vi.fn(),reviewSend:vi.fn()});const c=setup();await c.service.signIn();await c.service.disconnect();expect(vault.clear).not.toHaveBeenCalled();expect((await api.status()).stored).toBe(true);});
it('validates exact Main window/frame/url and argument count before any native work',async()=>{const c=setup(),frame={},contents={mainFrame:frame,getURL:()=> 'file:///renderer/index.html'},h=createChatGptHandlers(contents,contents.getURL(),c.service),event={sender:contents,senderFrame:frame};expect(await h.signIn({...event,senderFrame:{}})).toMatchObject({ok:false,error:{code:'FORBIDDEN'}});expect(await h.status(event,'extra')).toMatchObject({ok:false,error:{code:'INVALID_INPUT'}});expect(c.runner.run).not.toHaveBeenCalled();await h.status(event);expect(c.runner.run).toHaveBeenCalledTimes(1);c.service.dispose();await c.service.flush();expect(c.runner.dispose).toHaveBeenCalledOnce();});
it.each(['reauthenticationRequired','permissionDenied','usageUnavailable','timeout'])('normalizes %s without exposing diagnostics',async code=>{const c=setup();await ready(c);c.send.mockRejectedValueOnce(new ChatGptError(code));await expect(c.write()).rejects.toThrow();expect(c.service.snapshot().notice).not.toContain('Bearer');});
it('does not carry an inference success claim to a newly selected replacement model',async()=>{const c=setup();await ready(c);await c.write();expect(c.service.snapshot().textCallVerified).toBe(true);c.runner.run.mockResolvedValueOnce({state:native(),models:[{slug:'gpt-replacement',displayName:'다른 합성 모델'}]});await c.service.refreshModels();expect(c.service.snapshot()).toMatchObject({model:'gpt-replacement',textCallVerified:false});});
