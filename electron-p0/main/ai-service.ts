import {buildIssue,ProductionError,type DecodePage} from './newsletter-batch.js';
import {withSudariChatGptApproval} from './sudari-chatgpt-approval.js';
import type {ChatGptService} from './chatgpt-service.js';
import {parseOfficialImageAnalysis} from './ai-safety/official-analysis.js';
import {absoluteDate} from './ai-safety/privacy.js';
import {inspectWorkText,type OperationId} from './ai-safety/operations.js';
import type {AuthorityView} from './ai-safety/authority.js';
import {AiSafetyAuthority,type SafetyOwner} from './ai-safety/authority.js';
import {AiSafetyError} from './ai-safety/privacy.js';
import {validateSafeResponse} from './ai-safety/response.js';
import {safeAiFailure} from '../ai-failure.js';
import type {SafetyPrepared} from './ai-safety/protocol.js';
import {aiFailureStage} from '../ai-failure.js';
import type {ImageAiConnection} from '../purchase-ai-protocol.js';
import {randomUUID} from 'node:crypto';
import {generateApiImages} from './ai-image-network.js';
import {supportsImage,type OutboundImage} from './ai-image-contract.js';
import type {AiConnect,AiRequest,AiStatus,AiModel,IpcResult} from '../protocol.js';
import type {AiCredential,AiVault} from './ai-vault.js';
import {validAiKey} from './ai-vault.js';
import {AI_ERROR,AiError,discoverAiCatalog,generateAiText,type AiFetch} from './ai-network.js';
import {buildNewsletterCapabilitySelection,selectNewsletterCapabilityModel,type NewsletterCapabilityKind,type NewsletterCapabilitySelection} from './newsletter-ai-capabilities.js';
import {generateNewsletterTextProposal,parseNewsletterAiTextRequest,regenerateNewsletterTopicText} from './newsletter-ai-text.js';
import {generateNewsletterImageCandidate} from './newsletter-ai-image.js';
import {type NewsletterAiConsentFile,type NewsletterAiConsentRequest,type NewsletterAiConsentReview,type NewsletterAiPreparedConsent} from './newsletter-ai-consent.js';
import type {NewsletterAiImageRequest} from '../newsletter-ai-bridge.js';
import type {NewsletterAiTextResult} from '../newsletter-ai-protocol.js';
import type {NewsletterAiStoredCandidate} from './newsletter-ai-candidate-store.js';
import {inspectOfficialDocumentPrivacy} from './ai-privacy.js';
import {assertSender} from './policy.js';
const INPUT_ERROR='AI 요청 내용을 확인해 주세요.';
const keys=(value:unknown,expected:string[]):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join(',')===expected.sort().join(',');
export function validateAiConnect(value:unknown):AiConnect{
 if(!keys(value,['provider','remember'])||(value.provider!=='openai'&&value.provider!=='gemini')||typeof value.remember!=='boolean')throw new AiError(INPUT_ERROR,'INVALID_REQUEST');return {provider:value.provider as AiConnect['provider'],remember:value.remember};
}
export function validateAiRequest(value:unknown):AiRequest{
 if(!keys(value,['tool','prompt'])||!(['official-document','newsletter','finder'] as unknown[]).includes(value.tool)||typeof value.prompt!=='string'||!value.prompt.trim()||value.prompt.length>60000||Buffer.byteLength(value.prompt)>65536||value.prompt.includes('\0'))throw new AiError(INPUT_ERROR,'INVALID_REQUEST');
 if(!inspectOfficialDocumentPrivacy(value.prompt).isSafe)throw new AiError('개인정보 가능 항목이 있습니다. 제거한 뒤 다시 확인해 주세요.');return {tool:value.tool as AiRequest['tool'],prompt:value.prompt};
}
type Dependencies={owner?:()=>SafetyOwner;available?:()=>boolean;chatGptSupported?:boolean;vault:AiVault;fetch:AiFetch;readClipboard:()=>Promise<string>;clearClipboard:(expected:string)=>Promise<void>;reviewKey:(input:AiConnect)=>Promise<boolean>;reviewSend:(request:AiRequest,connection:Readonly<{provider:string;model:string}>,prepared?:SafetyPrepared,signal?:AbortSignal)=>Promise<boolean>;reviewNewsletter?:(manifest:NewsletterAiPreparedConsent)=>Promise<NewsletterAiConsentReview>;nextNewsletterRequestId?:()=>string;now?:()=>Date;timeoutMs?:number};
type NewsletterConsentExecution<T>=Readonly<{request:NewsletterAiConsentRequest;currentFiles:readonly NewsletterAiConsentFile[];signal:AbortSignal;epoch:number;send:(signal:AbortSignal)=>Promise<T>}>;
export class AiService{
 private readonly safety=new AiSafetyAuthority(()=>this.deps.available?.()!==false,()=>this.deps.now?.().getTime()??Date.now());
 private connectionGeneration=0;
 private safeActiveOwner:SafetyOwner|null=null;
 private connection:AiCredential|null=null;
 private models:AiModel[]=[];
 private newsletterSelection:NewsletterCapabilitySelection|null=null;
 private remembered=false;
 private credentialQueue:Promise<unknown>=Promise.resolve();
 private credentialWork<T>(work:()=>Promise<T>):Promise<T>{const operation=this.credentialQueue.then(work);this.credentialQueue=operation.catch(()=>{});return operation;}
 private epoch=0;
 private imageVersion=0;
 private controller:AbortController|null=null;
 private readonly deps:Dependencies;
 private readonly defaultOwner:SafetyOwner={contents:{},frame:{}};
 private readonly lowContexts=new Map<unknown,{owner:SafetyOwner;generation:number;kind:string}>();
 private operation:{id:OperationId;content:string;owner:SafetyOwner;low:boolean;model?:string;request?:AiRequest;epoch:number;newsletter?:NewsletterAiPreparedConsent}|null=null;
 private lastPolicyValue:{requestId:string;operation:string;version:string;risk:string;approvalSource:string}|null=null;
 policyMetadata(){return this.lastPolicyValue?{...this.lastPolicyValue}:null;}
 private networkTimer:ReturnType<typeof setTimeout>|null=null;
 private reviewState:{view:AuthorityView;signal:AbortSignal}|null=null;
 currentReview(){return this.reviewState;}
 registerLowContext(owner:SafetyOwner,kind:string){this.lowContexts.set(owner.contents,{owner:{...owner},generation:this.connectionGeneration,kind});return ()=>{this.cancelSafe(owner);this.lowContexts.delete(owner.contents);};}
 private assertLow(owner:SafetyOwner){const c=this.lowContexts.get(owner.contents);if(!c||c.owner.frame!==owner.frame)throw new AiSafetyError('CHANGED','RENDERER_CHANGED');if(c.generation!==this.connectionGeneration)throw new AiSafetyError('CHANGED','ACCOUNT_CHANGED');}
 async lowExecute(owner:SafetyOwner,kind:unknown,value:unknown){this.assertLow(owner);if(this.lowContexts.get(owner.contents)?.kind!==kind)throw new AiSafetyError('UNINSPECTABLE');
  if(kind==='text'){if(!keys(value,['prompt'])||typeof value.prompt!=='string')throw new AiSafetyError('UNINSPECTABLE');return this.generate({tool:'finder',prompt:value.prompt},{owner});}
  if(kind==='newsletter-text')return this.proposeNewsletterText(value,{owner});
  if(kind==='education-image')return this.generateNewsletterImageCandidate(value as NewsletterAiImageRequest,[],{owner});
  throw new AiSafetyError('UNINSPECTABLE');
 }
 async lowExecuteChatGpt(owner:SafetyOwner,prompt:string,chat:ChatGptService){
  this.assertLow(owner);
  if(this.lowContexts.get(owner.contents)?.kind!=='text')throw new AiSafetyError('UNINSPECTABLE');
  const request=validateAiRequest({tool:'finder',prompt});
  return this.runOperation('assist.text',request.prompt,{owner},async(signal,_epoch,network)=>{
   const result=await network(()=>chat.generateSudari((current,chatSignal,send)=>withSudariChatGptApproval(
    this.safety,owner,current,request.prompt,AbortSignal.any([signal,chatSignal]),send)));
   this.assertLow(owner);
   return result;
  },request);
 }
 private async safeFetch(raw:AiFetch,url:string,init:RequestInit):Promise<Response>{
  if(init.method!=='POST'){if(init.body||!url.includes('/models'))throw new AiSafetyError('UNINSPECTABLE');return raw(url,init);}
  if(this.safeActiveOwner&&!this.operation)return raw(url,init); // Bounded consume already ran in aiJson's synchronous beforeSend.
  const op=this.operation;if(!op||!this.controller)throw new AiSafetyError('CHANGED','LEGACY_BLOCKED');
  this.check(this.controller.signal,op.epoch);if(op.low)this.assertLow(op.owner);
  const c={...this.safeConnection(),model:op.model??this.connection!.model};
  const envelope=Object.freeze({url,body:String(init.body)});
   if((op.id==='newsletter.text'||op.id==='newsletter.image')&&(!op.newsletter||!this.deps.reviewNewsletter))throw new AiSafetyError('NOT_APPROVED');
  const view=this.safety.prepareOperation(op.owner,c,op.id,op.content,envelope,op.low);this.lastPolicyValue={requestId:view.requestId,version:view.privacy,operation:view.operation,risk:view.risk!,approvalSource:view.approvalSource!};
  try{
   if(this.networkTimer)clearTimeout(this.networkTimer);
   if(view.approvalSource==='native-review')await this.safety.approve(op.owner,view.requestId,c,async(v,signal)=>{
    this.reviewState={view:v,signal};
    try{
     if(op.newsletter)return (await this.deps.reviewNewsletter?.(op.newsletter))==='approved';
     return await this.deps.reviewSend(op.request??{tool:'newsletter',prompt:op.content},{provider:c.provider,model:c.model});
    }finally{this.reviewState=null;}
   });
   this.check(this.controller.signal,op.epoch);if(op.low)this.assertLow(op.owner);
   this.safety.consume(op.owner,view.requestId,{...this.safeConnection(),model:op.model??this.connection!.model},envelope);
   const controller=this.controller;this.networkTimer=setTimeout(()=>controller?.abort(new AiError(AI_ERROR.timeout)),this.deps.timeoutMs??20000);
   return await raw(envelope.url,{...init,body:envelope.body});
  }finally{this.safety.finish(op.owner,view.requestId);}
 }
 private runOperation<T>(id:OperationId,content:string,low:{owner:SafetyOwner}|undefined,work:(signal:AbortSignal,epoch:number,network:<R>(work:()=>Promise<R>)=>Promise<R>)=>Promise<T>,request?:AiRequest,model?:string){
  inspectWorkText(content);if(low)this.assertLow(low.owner);
  return this.run(async(signal,epoch,network)=>{const op={id,content,owner:low?.owner??this.deps.owner?.()??this.defaultOwner,low:!!low,epoch,request,model};this.operation=op;
   try{const generation=this.connectionGeneration,result=await work(signal,epoch,network);if(generation!==this.connectionGeneration)throw new AiSafetyError('CHANGED','ACCOUNT_CHANGED');if(low)this.assertLow(low.owner);return result;}finally{if(this.operation===op)this.operation=null;}
  });
 }
 private readonly batchTransport:AiFetch;
 generateFinishedIssue(root:string,month:string,model:string,decode:DecodePage,guard:()=>void,options:import('../finished-newsletter-protocol.js').IssueOptions & {editorial?:import('./newsletter-editorial.js').IssueCopy}={},progress?:(event:import('../finished-newsletter-protocol.js').IssueProgress)=>void){
  return this.run(async(signal,epoch)=>{
   const connection=this.connection;
   if(!connection||!this.newsletterSelection?.imageModels.some(item=>item.id===model))throw new ProductionError('AI 설정에서 OpenAI 또는 Gemini를 연결하고 이미지 모델을 선택하세요.');
   const review=this.deps.reviewNewsletter;
   if(!review)throw new ProductionError('전송 확인 창을 열 수 없습니다.');
   const owner=this.deps.owner?.()??this.defaultOwner;
   const account={...this.safeConnection(),model};
   const check=()=>{
    this.check(signal,epoch);guard();
    const current=this.deps.owner?.()??this.defaultOwner;
    if(current.frame!==owner.frame||current.contents!==owner.contents||this.deps.available?.()===false||
       connection!==this.connection||account.accountScope!==this.connectionGeneration)throw new AiSafetyError('CHANGED');
   };
   const batch=await buildIssue(root,month,connection.provider,model,options);
   check();
   const view=this.safety.prepareOperation(owner,account,'newsletter.image',month+' 한글 완성 이미지 '+batch.count+'장',batch.envelope,false);
   try{
    await this.safety.approve(owner,view.requestId,account,async(v,approvalSignal)=>{
     this.reviewState={view:v,signal:approvalSignal};
     try{
      return await review({requestId:v.requestId,operation:'edit-image',provider:connection.provider,model,mock:false,
       files:batch.files,totalByteSize:batch.files.reduce((n,f)=>n+f.byteSize,0),
       externalDataCategories:[month+' 완성 이미지 최대 '+batch.count+'회 · 이용 비용 발생 가능. 잔액은 앱에서 확인할 수 없습니다.','무료 할당량·보유 크레딧이 충분하고 공급자 초과 결제 및 자동 충전을 차단한 경우에만 승인하세요.','제작 지침과 참고 문서, 확정 원고, 지면별 디자인 예시와 수달쌤 캐릭터 원본'],
       cost:{status:'unknown'},noRecallAfterTransmission:true,preparedAt:new Date().toISOString()})==='approved';
     }finally{this.reviewState=null;}
    });
    check();
    this.safety.consume(owner,view.requestId,account,batch.envelope);
    return await batch.send(this.batchTransport,{provider:connection.provider,model,key:connection.key},signal,check,decode,progress);
   }catch(error){
    if(error instanceof ProductionError)throw error;
    throw new ProductionError('전송 승인이 취소 또는 만료되었거나 연결이 변경되었습니다. 자동으로 다시 요청하지 않습니다.');
   }finally{this.safety.finish(owner,view.requestId);}
  });
 }
 constructor(deps:Dependencies){const raw=deps.fetch;this.batchTransport=raw;this.deps={...deps,fetch:(url,init)=>this.safeFetch(raw,url,init)};}
 private safeConnection(){const c=this.connection;if(!c)throw new AiError('AI 연결을 확인해 주세요.','NOT_CONFIGURED');return {provider:c.provider,model:c.model,accountScope:this.connectionGeneration};}
 invalidateSafety(){this.safety.cancel();}
 safetyMetadata(){return {pending:this.safety.size(),active:this.safeActiveOwner!==null};}
 prepareSafe(owner:SafetyOwner,input:unknown){if(this.controller)throw new AiError('다른 AI 요청이 진행 중입니다.','BUSY');return this.safety.prepare(owner,this.safeConnection(),input);}
 async approveSafe(owner:SafetyOwner,input:unknown){
  if(!keys(input,['requestId'])){this.safety.cancel(owner);throw new AiSafetyError('NOT_APPROVED');}
  const connection=this.safeConnection();
  return this.safety.approve(owner,input.requestId,connection,async (p,signal)=>{
   const accepted=await this.deps.reviewSend({tool:'official-document',prompt:`${p.purpose} · 첨부 없음\n${p.preview}`},{provider:p.provider,model:p.model},p as SafetyPrepared,signal);
   if(JSON.stringify(connection)!==JSON.stringify(this.safeConnection()))throw new AiSafetyError('CHANGED');return accepted;
  });
 }
 async executeSafe(owner:SafetyOwner,input:unknown){
  if(!keys(input,['requestId'])||typeof input.requestId!=='string'){this.safety.cancel(owner);throw new AiSafetyError('NOT_APPROVED');}
  if(this.controller)throw new AiError('다른 AI 요청이 진행 중입니다.','BUSY');
  const requestId=input.requestId,runOwner={...owner};
  return this.run(async(signal,epoch,network)=>{
   this.safeActiveOwner=runOwner;
   const connection=this.safeConnection(),credential=this.connection!;
   const request=this.safety.request(owner,requestId,connection);
   this.check(signal,epoch);
   const text=await network(()=>generateAiText(this.deps.fetch,connection.provider,credential.key,connection.model,request.prompt,AbortSignal.any([signal,request.signal]),body=>{
    this.check(signal,epoch);this.safety.consume(owner,requestId,this.safeConnection(),body);
   }));
   this.check(signal,epoch);if(text.includes(credential.key))throw new AiError(AI_ERROR.invalid);
   return validateSafeResponse(text,request.candidate,requestId);
  }).finally(()=>{this.safety.finish(owner,requestId);if(this.safeActiveOwner===runOwner)this.safeActiveOwner=null;});
 }
 cancelSafe(owner:SafetyOwner){this.safety.cancel(owner);if(this.safeActiveOwner?.contents===owner.contents&&this.safeActiveOwner?.frame===owner.frame||this.operation?.owner.contents===owner.contents&&this.operation?.owner.frame===owner.frame)this.cancel();return null;}
 async status():Promise<AiStatus>{return {connected:this.connection!==null,provider:this.connection?.provider??null,model:this.connection?.model??null,models:[...this.models],textModel:this.newsletterSelection?.textModel??null,imageModel:this.newsletterSelection?.imageModel??null,textModels:[...(this.newsletterSelection?.textModels??[])],imageModels:[...(this.newsletterSelection?.imageModels??[])],stored:await this.deps.vault.exists(),secureStorage:this.deps.vault.available,busy:this.controller!==null,chatGptSupported:this.deps.chatGptSupported??false};}
 private selectedCredential(provider:AiCredential['provider'],key:string,model:string,selection:NewsletterCapabilitySelection):AiCredential{
  return selection.textModel===null?{provider,key,model}:{provider,key,model,textModel:selection.textModel,imageModel:selection.imageModel};
 }
 private check(signal:AbortSignal,epoch:number){if(signal.aborted||epoch!==this.epoch)throw new AiError(AI_ERROR.cancelled);}
 private async executeNewsletterConsent<T>(execution:NewsletterConsentExecution<T>):Promise<{status:'completed';value:T}|{status:'declined'}|{status:'cancelled'}>{
  if(!this.deps.reviewNewsletter)throw new AiError('보건소식지 전용 전송 검토를 열 수 없습니다. 다시 시도해 주세요.');
  if(this.operation)this.operation.newsletter={requestId:randomUUID(),operation:execution.request.operation,provider:execution.request.provider,model:execution.request.model,mock:execution.request.mock,files:execution.request.files,totalByteSize:execution.request.files.reduce((n,f)=>n+f.byteSize,0),externalDataCategories:execution.request.externalDataCategories,cost:execution.request.cost,noRecallAfterTransmission:true,preparedAt:new Date().toISOString()};
  try{return {status:'completed' as const,value:await execution.send(execution.signal)};}catch(error){if(error instanceof AiSafetyError&&error.reason==='APPROVAL_DECLINED')return {status:'declined'};throw error;}
 }
 private async run<T>(work:(signal:AbortSignal,epoch:number,network:<R>(work:()=>Promise<R>)=>Promise<R>)=>Promise<T>):Promise<T>{
  if(this.controller)throw new AiError('다른 AI 요청이 진행 중입니다. 완료하거나 취소해 주세요.','BUSY');
  const controller=new AbortController(),epoch=++this.epoch;this.controller=controller;
  const network=async<R>(work:()=>Promise<R>):Promise<R>=>{const timer=setTimeout(()=>controller.abort(new AiError(AI_ERROR.timeout)),this.deps.timeoutMs??20000);this.networkTimer=timer;try{return await work();}finally{clearTimeout(timer);if(this.networkTimer)clearTimeout(this.networkTimer);this.networkTimer=null;}};
  try{const result=await work(controller.signal,epoch,network);this.check(controller.signal,epoch);return result;}
  catch(error){if(controller.signal.reason instanceof AiError&&controller.signal.reason.message===AI_ERROR.timeout)throw controller.signal.reason;throw error;}
  finally{if(this.controller===controller)this.controller=null;}
 }
 connectFromClipboard(value:unknown){this.invalidateSafety();this.connectionGeneration++;const input=validateAiConnect(value);
  return this.run(async(signal,epoch,network)=>{
   if(input.remember&&!this.deps.vault.available)throw new AiError('이 환경에서는 안전한 인증정보 저장을 사용할 수 없습니다. 세션 연결을 선택해 주세요.');
   if(!await this.deps.reviewKey(input))return null;this.check(signal,epoch);
   const clipboard=await this.deps.readClipboard();this.check(signal,epoch);const key=clipboard.trim();if(!validAiKey(key))throw new AiError(AI_ERROR.auth);
   const catalog=await network(()=>discoverAiCatalog(this.deps.fetch,input.provider,key,signal));this.check(signal,epoch);if([...catalog.models,...catalog.capabilityModels].some(m=>m.id.includes(key)||m.label.includes(key)))throw new AiError(AI_ERROR.invalid);
   const selection=buildNewsletterCapabilitySelection(input.provider,catalog.capabilityModels,null);const credential=this.selectedCredential(input.provider,key,catalog.models[0].id,selection);
   if(input.remember){await this.credentialWork(async()=>{this.check(signal,epoch);await this.deps.vault.write(credential);});this.check(signal,epoch);}
   else {await this.credentialWork(async()=>{this.check(signal,epoch);await this.deps.vault.clear();});this.check(signal,epoch);}
   this.imageVersion++;this.connection=credential;this.models=[...catalog.models];this.newsletterSelection=selection;this.remembered=input.remember;await this.deps.clearClipboard(clipboard);this.check(signal,epoch);
   return {...await this.status(),busy:false};
  });
 }
 restore(){this.invalidateSafety();this.connectionGeneration++;return this.run(async(signal,epoch,network)=>{
  const credential=await this.deps.vault.read();this.check(signal,epoch);if(!credential)throw new AiError('저장된 API 연결이 없습니다.');
  const catalog=await network(()=>discoverAiCatalog(this.deps.fetch,credential.provider,credential.key,signal));this.check(signal,epoch);if([...catalog.models,...catalog.capabilityModels].some(m=>m.id.includes(credential.key)||m.label.includes(credential.key)))throw new AiError(AI_ERROR.invalid);
  const model=catalog.models.some(candidate=>candidate.id===credential.model)?credential.model:catalog.models[0].id;
  const selection=buildNewsletterCapabilitySelection(credential.provider,catalog.capabilityModels,{textModel:credential.textModel??credential.model,imageModel:credential.imageModel??null});
  this.imageVersion++;this.connection=this.selectedCredential(credential.provider,credential.key,model,selection);this.models=[...catalog.models];this.newsletterSelection=selection;this.remembered=true;
  return {...await this.status(),busy:false};
 });}
 selectModel(value:unknown){this.invalidateSafety();this.connectionGeneration++;
  if(!keys(value,['model'])||typeof value.model!=='string')throw new AiError(INPUT_ERROR,'INVALID_REQUEST');const model=value.model;
  return this.run(async(signal,epoch)=>{if(!this.connection||!this.models.some(m=>m.id===model))throw new AiError('계정에서 조회한 모델을 선택해 주세요.');
   const selection=this.newsletterSelection;const next=selection?this.selectedCredential(this.connection.provider,this.connection.key,model,selection):{...this.connection,model};if(this.remembered)await this.credentialWork(async()=>{this.check(signal,epoch);await this.deps.vault.write(next);});this.check(signal,epoch);this.connection=next;return {...await this.status(),busy:false};});
 }
 selectNewsletterModel(value:unknown){this.invalidateSafety();this.connectionGeneration++;
  if(!keys(value,['kind','model'])||(value.kind!=='text'&&value.kind!=='image')||typeof value.model!=='string')throw new AiError(INPUT_ERROR,'INVALID_REQUEST');
  const kind:NewsletterCapabilityKind=value.kind;const model=value.model;
  return this.run(async(signal,epoch)=>{if(!this.connection||!this.newsletterSelection)throw new AiError('AI 서비스가 연결되지 않았습니다.','NOT_CONFIGURED');
   let selection:NewsletterCapabilitySelection;try{selection=selectNewsletterCapabilityModel(this.newsletterSelection,kind,model);}catch(error){if(error instanceof Error)throw new AiError('선택한 모델은 이 기능을 지원하지 않습니다.');throw error;}
   const next=this.selectedCredential(this.connection.provider,this.connection.key,this.connection.model,selection);if(this.remembered)await this.credentialWork(async()=>{this.check(signal,epoch);await this.deps.vault.write(next);});this.check(signal,epoch);this.connection=next;this.newsletterSelection=selection;return {...await this.status(),busy:false};});
 }
 generate(value:unknown,low?:{owner:SafetyOwner}){const request=validateAiRequest(value);inspectWorkText(request.prompt);
  return this.runOperation(low?'assist.text':'legacy.text',request.prompt,low,async(signal,epoch,network)=>{
   const connection=this.connection;if(!connection)throw new AiError('AI 서비스가 연결되지 않았습니다.','NOT_CONFIGURED');
   this.check(signal,epoch);
   let text=await network(()=>generateAiText(this.deps.fetch,connection.provider,connection.key,connection.model,request.prompt,signal));this.check(signal,epoch);
   if(text.includes(connection.key)||Buffer.byteLength(text)>65536||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text))throw new AiError(AI_ERROR.invalid);
   if(request.tool==='official-document'&&request.prompt.startsWith('공문 OCR 텍스트를 분석')){const start=request.prompt.indexOf('<untrusted_document>\n'),end=request.prompt.lastIndexOf('\n</untrusted_document>');if(start<0||end<start)throw new AiError(AI_ERROR.invalid);const source=request.prompt.slice(start+21,end),analysis=parseOfficialImageAnalysis(text,source);for(const t of analysis.tasks)if(t.deadline&&(!absoluteDate(t.deadline)||!source.includes(t.deadline))){t.deadline='';t.uncertain=[t.uncertain,'날짜 확인 필요'].filter(Boolean).join(' · ');}text=JSON.stringify(analysis);}
   return {text};
  },request).catch(error=>{if(error instanceof AiSafetyError&&error.reason==='APPROVAL_DECLINED')return null;throw error;});
 }
 proposeNewsletterText(value:unknown,low?:{owner:SafetyOwner}){const request=parseNewsletterAiTextRequest(value);
  if(!inspectOfficialDocumentPrivacy(request.brief).isSafe)throw new AiError('개인정보 가능 항목이 있습니다. 제거한 뒤 다시 확인해 주세요.');
  return this.runOperation('newsletter.text',request.brief,low,async(signal,epoch,network)=>{
   const connection=this.connection,textModel=this.newsletterSelection?.textModel;if(!connection||!textModel)throw new AiError('구조화 원고 생성을 지원하는 AI 모델이 연결되지 않았습니다.');
   const consentRequest:NewsletterAiConsentRequest={operation:'generate-text',provider:connection.provider,model:textModel,mock:false,files:[],externalDataCategories:['보건소식지 생성 지시문'],cost:{status:'unknown'},privacyReviewText:request.brief};
   const sendText=(consentSignal:AbortSignal):Promise<NewsletterAiTextResult>=>request.regenerate===undefined
    ?generateNewsletterTextProposal(this.deps.fetch,{provider:connection.provider,key:connection.key,model:textModel},request,consentSignal)
    :regenerateNewsletterTopicText(this.deps.fetch,{provider:connection.provider,key:connection.key,model:textModel},request,consentSignal);
   const result=await this.executeNewsletterConsent<NewsletterAiTextResult>({request:consentRequest,currentFiles:[],signal,epoch,send:consentSignal=>network(()=>sendText(consentSignal))});
   switch(result.status){
    case 'declined':return null;
    case 'cancelled':throw new AiError(AI_ERROR.cancelled);
    case 'completed':
     this.check(signal,epoch);if(JSON.stringify(result.value).includes(connection.key))throw new AiError(AI_ERROR.invalid);return result.value;
    default: {const unreachable:never=result;throw unreachable;}
   }
  },undefined,this.newsletterSelection?.textModel??undefined);
 }
 generateNewsletterImageCandidate(request:NewsletterAiImageRequest,references:readonly NewsletterAiStoredCandidate[],low?:{owner:SafetyOwner}){if(references.length)throw new AiSafetyError('ATTACHMENT_BLOCKED');
  if(!inspectOfficialDocumentPrivacy(request.prompt).isSafe)throw new AiError('개인정보 가능 항목이 있습니다. 제거한 뒤 다시 확인해 주세요.');
  return this.runOperation('newsletter.image',request.prompt,low,async(signal,epoch,network)=>{
   const connection=this.connection,imageModel=this.newsletterSelection?.imageModel;
   if(!connection||!imageModel||request.provider!==connection.provider||request.model!==imageModel)throw new AiError('이미지 생성을 지원하는 AI 모델 연결을 확인해 주세요.');
   const extension=(mediaType:NewsletterAiStoredCandidate['mediaType'])=>mediaType==='image/png'?'png':mediaType==='image/jpeg'?'jpg':'webp';
   const files:NewsletterAiConsentFile[]=references.map(reference=>({name:`${reference.candidateId}.${extension(reference.mediaType)}`,sha256:reference.sha256,byteSize:Buffer.from(reference.bytesBase64,'base64').byteLength,purpose:'사용자가 선택한 보건교육 삽화 참고'}));
   const consentRequest:NewsletterAiConsentRequest={operation:references.length===0?'generate-image':'edit-image',provider:connection.provider,model:imageModel,mock:false,files,externalDataCategories:['보건교육 삽화 생성 지시문',...(references.length===0?[]:['선택한 참고 이미지'])],cost:{status:'unknown'},privacyReviewText:request.prompt};
   const imageRequest={baseline:request.baseline,requestId:request.requestId,topicId:request.topicId,target:request.target,prompt:request.prompt,references:references.map((reference,index)=>({name:files[index]?.name??'reference-image',sha256:reference.sha256,byteSize:files[index]?.byteSize??0,purpose:files[index]?.purpose??'선택한 참고 이미지',mediaType:reference.mediaType,bytesBase64:reference.bytesBase64}))};
   const result=await this.executeNewsletterConsent({request:consentRequest,currentFiles:files,signal,epoch,send:consentSignal=>network(()=>generateNewsletterImageCandidate(this.deps.fetch,{provider:connection.provider,key:connection.key,model:imageModel},imageRequest,consentSignal,this.deps.now??(()=>new Date())))});
   switch(result.status){
    case 'declined':throw new AiError('이미지 외부 전송이 승인되지 않았습니다.');
    case 'cancelled':throw new AiError(AI_ERROR.cancelled);
    case 'completed':{
     this.check(signal,epoch);const {candidate,bytesBase64}=result.value;
     return {candidateId:candidate.candidateId,baseline:candidate.baseline,mediaType:candidate.mediaType,bytesBase64,sha256:candidate.outputHash,width:candidate.width,height:candidate.height,provenance:candidate};
    }
    default:{const unreachable:never=result;throw unreachable;}
   }
  },undefined,this.newsletterSelection?.imageModel??undefined);
 }
 private readonly incomingImageInspectionAvailable=false;
 private blockUnverifiedImage():void{throw new AiSafetyError('ATTACHMENT_BLOCKED');}
 imageContext():ImageAiConnection|null{if(!this.incomingImageInspectionAvailable)return null;return this.connection&&!this.controller?{provider:this.connection.provider,connectionId:`${this.connection.provider}:${this.imageVersion}`,models:[...this.models]}:null;}
 async generateImages(expected:string,model:string,prompt:string,images:readonly OutboundImage[],outerSignal:AbortSignal){this.blockUnverifiedImage();
  if(this.imageContext()?.connectionId!==expected)throw new AiError('AI 연결이 변경되었습니다.');
  return this.run(async(signal,epoch)=>{const c=this.connection;if(!c||!this.models.some(m=>m.id===model)||!supportsImage(c.provider,model)||outerSignal.aborted)throw new AiError('이미지 모델·권한을 확인해 주세요.');
   const abort=()=>this.cancel();outerSignal.addEventListener('abort',abort,{once:true});
   try{const text=await generateApiImages(this.deps.fetch,c.provider,c.key,model,prompt,images,signal);this.check(signal,epoch);return text;}finally{outerSignal.removeEventListener('abort',abort);}
  });
 }
 cancel(){this.invalidateSafety();this.epoch++;this.controller?.abort();return null;}
 async disconnect(){this.imageVersion++;this.cancel();this.connection=null;this.models=[];this.newsletterSelection=null;this.remembered=false;try{await this.credentialWork(()=>this.deps.vault.clear());}catch{throw new AiError('세션 연결은 해제했지만 저장된 인증정보를 삭제하지 못했습니다. 앱 설정에서 다시 해제해 주세요.');}return this.status();}
 dispose(){this.imageVersion++;this.cancel();this.connection=null;this.models=[];this.newsletterSelection=null;this.remembered=false;}
}
export function createAiHandlers(contents:{mainFrame:unknown;getURL():string},url:string,service:AiService){
 const wrap=<T>(count:number,fn:(input:unknown,owner:SafetyOwner)=>Promise<T>|T,boundRequest=false)=>async(event:{sender:unknown;senderFrame:unknown},...args:unknown[]):Promise<IpcResult<T>>=>{
  let requestId:string=randomUUID();
  try{assertSender(event,contents,url);}catch{return {ok:false,error:{code:'FORBIDDEN',message:'AI 요청을 허용하지 않습니다.',retryable:false,diagnostic:{code:'AUTH',stage:'authorization',requestId}}};}
  if(args.length!==count)return {ok:false,error:{code:'INVALID_INPUT',message:INPUT_ERROR,retryable:false,diagnostic:{code:'INVALID_REQUEST',stage:'request',requestId}}};
  if(boundRequest&&args[0]&&typeof args[0]==='object'&&'requestId' in args[0]&&typeof args[0].requestId==='string'&&/^[0-9a-f-]{36}$/i.test(args[0].requestId))requestId=args[0].requestId;
  try{return {ok:true,data:await fn(args[0],{contents:event.sender,frame:event.senderFrame})};}catch(error){const responseFailure=safeAiFailure(error&&typeof error==='object'&&'diagnostic' in error?error.diagnostic:null);const code=responseFailure?.code??(error instanceof AiError?error.failureCode:'UNKNOWN');return {ok:false,error:{code:'INTERNAL_ERROR',message:error instanceof AiError?error.message:'AI 연결을 완료하지 못했습니다. 인증정보·원고는 로그에 기록하지 않습니다.',retryable:true,diagnostic:{code,stage:responseFailure?.stage??aiFailureStage(code),requestId,...(error instanceof AiSafetyError?{reason:error.reason}:{})}}};}
 };
 return {safetyPrepare:wrap(1,(v,o)=>service.prepareSafe(o,v)),safetyApprove:wrap(1,(v,o)=>service.approveSafe(o,v),true),safetyExecute:wrap(1,(v,o)=>service.executeSafe(o,v),true),safetyCancel:wrap(0,(_v,o)=>service.cancelSafe(o)),status:wrap(0,()=>service.status()),connectFromClipboard:wrap(1,input=>service.connectFromClipboard(input)),restore:wrap(0,()=>service.restore()),selectModel:wrap(1,input=>service.selectModel(input)),generate:wrap(1,input=>service.generate(input)),cancel:wrap(0,()=>service.cancel()),disconnect:wrap(0,()=>service.disconnect())};
}
