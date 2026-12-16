import {describe,it,expect,vi,afterEach} from 'vitest';
import {SAFETY_TTL_MS} from '../main/ai-safety/protocol';
import {createHash} from 'node:crypto';
import {AiSafetyAuthority} from '../main/ai-safety/authority';
import {AiService} from '../main/ai-service';

const owner={contents:{},frame:{}},connection={provider:'openai' as const,model:'gpt-5',accountScope:1};
const envelope={url:'https://api.openai.com/v1/responses',body:JSON.stringify({model:'gpt-5',input:'건강 교육'})};
afterEach(()=>vi.useRealTimers());
describe('Newsletter explicit consent is independent of LOW risk',()=>{
 for(const id of ['newsletter.text','newsletter.image'] as const)it(id+' requires approval and consumes exactly once',async()=>{
  const a=new AiSafetyAuthority();try{const p=a.prepareOperation(owner,connection,id,'건강 교육',envelope,true);
   expect(p).toMatchObject({risk:'LOW',approvalSource:'native-review'});
   expect(()=>a.consume(owner,p.requestId,connection,envelope)).toThrow();
   await a.approve(owner,p.requestId,connection,async()=>true);a.consume(owner,p.requestId,connection,envelope);
   expect(()=>a.consume(owner,p.requestId,connection,envelope)).toThrow();
  }finally{a.cancel();}
 });
 it('ordinary assist LOW keeps policy auto approval',()=>{const a=new AiSafetyAuthority();try{const p=a.prepareOperation(owner,connection,'assist.text','건강 교육',envelope,true);expect(p.approvalSource).toBe('policy-user-request');a.consume(owner,p.requestId,connection,envelope);}finally{a.cancel();}});
 for(const mutation of ['contents','frame','provider','model','account','payload'] as const)it('approved Newsletter rejects changed '+mutation,async()=>{
  const a=new AiSafetyAuthority();try{const p=a.prepareOperation(owner,connection,'newsletter.text','건강 교육',envelope,true);await a.approve(owner,p.requestId,connection,async()=>true);
   const o=mutation==='contents'?{...owner,contents:{}}:mutation==='frame'?{...owner,frame:{}}:owner;
   const c=mutation==='provider'?{...connection,provider:'gemini' as const}:mutation==='model'?{...connection,model:'other'}:mutation==='account'?{...connection,accountScope:2}:connection;
   expect(()=>a.consume(o,p.requestId,c,mutation==='payload'?{...envelope,body:envelope.body+' '}:envelope)).toThrow();
  }finally{a.cancel();}
 });
 it('pending authority approval expires and cannot later send',async()=>{vi.useFakeTimers();const a=new AiSafetyAuthority();try{const p=a.prepareOperation(owner,connection,'newsletter.text','건강 교육',envelope,true);const result=a.approve(owner,p.requestId,connection,async()=>new Promise<boolean>(()=>{})).then(()=>false,()=>true);await vi.advanceTimersByTimeAsync(p.expiresAt-Date.now()+1);expect(await result).toBe(true);expect(()=>a.consume(owner,p.requestId,connection,envelope)).toThrow();expect(a.size()).toBe(0);}finally{a.cancel();}});
});

const baseline={projectId:'consent-test',projectRevision:1,projectHash:'a'.repeat(64),designRevision:1,designHash:'b'.repeat(64)};
const request={baseline,requestId:'synthetic-consent',month:12,schoolType:'coeducational',brief:'건강 교육 안내'};
function fixture(customReview?:()=>Promise<any>){let release!:(value:'approved')=>void;const gate=new Promise<'approved'>(r=>release=r),review=vi.fn(customReview??(async()=>gate)),sends=vi.fn();const generic=vi.fn(async()=>true);
 const service=new AiService({owner:()=>owner,vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{},clear:async()=>{}} as any,readClipboard:async()=> 'synthetic-api-key',clearClipboard:async()=>{},reviewKey:async()=>true,reviewSend:generic,reviewNewsletter:review,fetch:async(_url,init)=>{if(init.method==='GET')return Response.json({data:[{id:'gpt-5'},{id:'gpt-image-1'}]});sends(_url,String(init.body));if(String(_url).includes('/images/generations'))return Response.json({data:[{b64_json:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAF/wJ+Y9Z2AAAAAElFTkSuQmCC'}]});return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({topics:Array.from({length:6},(_,i)=>({id:'topic-'+i,title:'건강 교육',lead:'교육 안내',actions:['환기','운동','휴식','손 씻기'],closing:'건강을 지켜요',sources:[],currentFactReview:'verification-required'}))})}]}]});}});
 return {service,review,sends,generic,release};
}
describe('Newsletter LOW Main service pending boundaries',()=>{
 for(const outcome of ['throw','unknown'] as const)it('fails closed when dedicated review returns '+outcome,async()=>{const f=fixture(async()=>{if(outcome==='throw')throw Error('synthetic review failure');return 'unknown';});try{await f.service.connectFromClipboard({provider:'openai',remember:false});f.service.registerLowContext(owner,'newsletter-text');await f.service.lowExecute(owner,'newsletter-text',request).catch(()=>null);expect(f.review).toHaveBeenCalledOnce();expect(f.sends).not.toHaveBeenCalled();expect(f.generic).not.toHaveBeenCalled();}finally{f.service.dispose();}});
 it('rejects sensitive Newsletter text before consent and network',async()=>{const f=fixture();try{await f.service.connectFromClipboard({provider:'openai',remember:false});f.service.registerLowContext(owner,'newsletter-text');await expect(f.service.lowExecute(owner,'newsletter-text',{...request,brief:'학생명: TEST_STUDENT'})).rejects.toThrow();expect(f.review).not.toHaveBeenCalled();expect(f.sends).not.toHaveBeenCalled();}finally{f.service.dispose();}});
 it('LOW image waits for dedicated consent before mock image generation',async()=>{const f=fixture();try{await f.service.connectFromClipboard({provider:'openai',remember:false});f.service.registerLowContext(owner,'education-image');const image={baseline,requestId:'synthetic-image',topicId:'topic-1',target:{kind:'topic',topicId:'topic-1'},provider:'openai',model:'gpt-image-1',prompt:'건강 교육 손 씻기 삽화'};const result=f.service.lowExecute(owner,'education-image',image).then(value=>({value}),error=>({error}));await vi.waitFor(()=>expect(f.review).toHaveBeenCalledOnce());expect(f.sends).not.toHaveBeenCalled();f.release('approved');expect(await result).toHaveProperty('value');expect(f.sends).toHaveBeenCalledOnce();expect(f.generic).not.toHaveBeenCalled();}finally{f.release('approved');f.service.dispose();}});
 it('sends only after dedicated approval and rejects concurrent duplicate',async()=>{const f=fixture();try{await f.service.connectFromClipboard({provider:'openai',remember:false});f.service.registerLowContext(owner,'newsletter-text');const pending=f.service.lowExecute(owner,'newsletter-text',request);const settled=pending.then(value=>({value}),error=>({error}));await vi.waitFor(()=>expect(f.review).toHaveBeenCalledOnce());expect(f.sends).not.toHaveBeenCalled();const reviewed=f.service.currentReview()!.view;expect(reviewed).toMatchObject({operation:'newsletter.text',risk:'LOW',approvalSource:'native-review',provider:'openai',model:'gpt-5'});await expect(f.service.lowExecute(owner,'newsletter-text',request)).rejects.toThrow();f.release('approved');expect(await settled).toHaveProperty('value');expect(f.sends).toHaveBeenCalledOnce();const [url,body]=f.sends.mock.calls[0];expect(createHash('sha256').update(JSON.stringify({url,body})).digest('hex')).toBe(reviewed.payloadHash);expect(JSON.parse(reviewed.preview)).toEqual({url,body});expect(f.generic).not.toHaveBeenCalled();}finally{f.release('approved');f.service.dispose();}});
 for(const change of ['cancel','owner','model','account'] as const)it('blocks pending approval after '+change+' change',async()=>{const f=fixture();try{await f.service.connectFromClipboard({provider:'openai',remember:false});f.service.registerLowContext(owner,'newsletter-text');const outcome=f.service.lowExecute(owner,'newsletter-text',request).then(()=>false,()=>true);await vi.waitFor(()=>expect(f.review).toHaveBeenCalledOnce());expect(f.sends).not.toHaveBeenCalled();if(change==='cancel')f.service.cancel();else if(change==='owner')f.service.cancelSafe(owner);else if(change==='model')await f.service.selectModel({model:'gpt-5'}).catch(()=>{});else await f.service.disconnect();f.release('approved');expect(await outcome).toBe(true);expect(f.sends).not.toHaveBeenCalled();expect(f.generic).not.toHaveBeenCalled();}finally{f.release('approved');f.service.dispose();}});
});


it('Main pending Newsletter approval times out with no mock provider call',async()=>{let entered!:()=>void;const started=new Promise<void>(resolve=>{entered=resolve;});const f=fixture(async()=>{entered();return new Promise<'approved'>(()=>{});});try{await f.service.connectFromClipboard({provider:'openai',remember:false});f.service.registerLowContext(owner,'newsletter-text');vi.useFakeTimers();const outcome=f.service.lowExecute(owner,'newsletter-text',request).then(()=>false,()=>true);await started;expect(f.sends).not.toHaveBeenCalled();await vi.advanceTimersByTimeAsync(SAFETY_TTL_MS+1);expect(await outcome).toBe(true);expect(f.sends).not.toHaveBeenCalled();expect(f.service.safetyMetadata().pending).toBe(0);expect(f.generic).not.toHaveBeenCalled();}finally{f.service.dispose();vi.useRealTimers();}});
