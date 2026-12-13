import {randomUUID,createHash} from 'node:crypto';
import {localCandidate} from './local-candidate.js';
import {performance} from 'node:perf_hooks';
import {buildAiTextPayload,type ProviderEnvelope} from '../ai-network.js';
import {AiSafetyError,preparePrivateText} from './privacy.js';
import {officialImagePrompt} from './official-analysis.js';
import {SAFETY_OPERATION,SAFETY_PURPOSE,SAFETY_TTL_MS,type SafetyPrepared} from './protocol.js';
import type {AiProvider} from '../../protocol.js';
import type {AiSafetyReason} from '../../ai-failure.js';
export type SafetyOwner=Readonly<{contents:unknown;frame:unknown}>;
export type SafetyConnection=Readonly<{provider:AiProvider;model:string;accountScope:number}>;
const ownerEqual=(a:SafetyOwner,b:SafetyOwner)=>a.contents===b.contents&&a.frame===b.frame;
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export const safeSummaryPrompt=(candidate:string)=>officialImagePrompt(candidate);
type Entry={owner:SafetyOwner;connection:SafetyConnection;view:SafetyPrepared;prompt:string;envelope:ProviderEnvelope;deadline:number;controller:AbortController;timer:ReturnType<typeof setTimeout>;state:'prepared'|'reviewing'|'approved'|'running';approvedAt?:number};
/** The only approval authority. Tokens never cross IPC; requestId alone is not a grant. */
export class AiSafetyAuthority{
 private entries=new Map<string,Entry>();
 private ended=new Map<string,AiSafetyReason>();
 constructor(private available:()=>boolean=()=>true,private now:()=>number=Date.now,private monotonic:()=>number=()=>performance.now()){}
 private ready(){if(!this.available())throw new AiSafetyError('CHANGED','SHUTTING_DOWN');}
 prepare(owner:SafetyOwner,connection:SafetyConnection,input:unknown):SafetyPrepared{
  this.ready();this.cancel(owner);if(this.entries.size>=16)throw new AiSafetyError('UNINSPECTABLE');
  // Main-owned immutable source snapshot. No caller-selected prompt/context is forwarded.
  const snapshot=structuredClone(input),checked=localCandidate(snapshot);
  const prompt=safeSummaryPrompt(checked.candidate),envelope=buildAiTextPayload(connection.provider,connection.model,prompt);
  const requestId=randomUUID(),expiresAt=this.now()+SAFETY_TTL_MS;
  const view:SafetyPrepared={requestId,operation:SAFETY_OPERATION,purpose:SAFETY_PURPOSE,provider:connection.provider,model:connection.model,masked:checked.masked,candidate:checked.candidate,checks:{originalFindings:checked.originalFindings,reinspection:'passed',candidateVerification:'bounded-public-v1'},preview:JSON.stringify(envelope,null,2),payloadHash:hash(envelope),attachments:[],maskedFields:checked.maskedFields,privacy:'validated-public-fields-v1',expiresAt};
  const controller=new AbortController(),timer=setTimeout(()=>this.drop(requestId,'APPROVAL_EXPIRED'),SAFETY_TTL_MS);timer.unref?.();
  this.entries.set(requestId,{owner:{...owner},connection:{...connection},view,prompt,envelope,deadline:this.monotonic()+SAFETY_TTL_MS,controller,timer,state:'prepared'});
  return structuredClone(view);
 }
 private drop(id:string,reason:AiSafetyReason='CANCELLED'){
  const e=this.entries.get(id);if(!e)return;this.entries.delete(id);clearTimeout(e.timer);this.ended.set(id,reason);e.controller.abort();e.prompt='';e.view={...e.view,masked:'',candidate:'',preview:''};e.envelope={url:'',body:''};
  this.ended.set(id,reason);if(this.ended.size>128)this.ended.delete(this.ended.keys().next().value!);
 }
 private entry(owner:SafetyOwner,id:unknown,c:SafetyConnection){
  this.ready();if(typeof id!=='string')throw new AiSafetyError('NOT_APPROVED');const e=this.entries.get(id);
  if(!e)throw new AiSafetyError('NOT_APPROVED',this.ended.get(id)??'APPROVAL_MISSING');
  if(!ownerEqual(owner,e.owner))throw new AiSafetyError('NOT_APPROVED','RENDERER_CHANGED');
  if(this.monotonic()>=e.deadline||this.now()>=e.view.expiresAt){this.drop(id,'APPROVAL_EXPIRED');throw new AiSafetyError('EXPIRED');}
  const reason=e.connection.accountScope!==c.accountScope?'ACCOUNT_CHANGED':e.connection.provider!==c.provider?'PROVIDER_CHANGED':e.connection.model!==c.model?'MODEL_CHANGED':null;
  if(reason){this.drop(id,reason);throw new AiSafetyError('CHANGED',reason);}
  return e;
 }
 async approve(owner:SafetyOwner,id:unknown,c:SafetyConnection,review:(v:SafetyPrepared,signal:AbortSignal)=>Promise<boolean>){
  const e=this.entry(owner,id,c);if(e.state!=='prepared')throw new AiSafetyError('NOT_APPROVED','DUPLICATE_REQUEST');e.state='reviewing';
  // Race independently of a UI port honoring AbortSignal. Actual Rose also closes on it.
  try{const accepted=await new Promise<boolean>((resolve,reject)=>{
   const abort=()=>reject(new AiSafetyError('CANCELLED',this.ended.get(e.view.requestId)??'CANCELLED'));
   e.controller.signal.addEventListener('abort',abort,{once:true});
   Promise.resolve(review(structuredClone(e.view),e.controller.signal)).then(resolve,reject).finally(()=>e.controller.signal.removeEventListener('abort',abort));
  });
  this.entry(owner,id,c);if(this.entries.get(e.view.requestId)!==e||e.controller.signal.aborted)throw new AiSafetyError('CANCELLED');
  if(!accepted)throw new AiSafetyError('CANCELLED','APPROVAL_DECLINED');e.state='approved';e.approvedAt=this.now();
  return {requestId:e.view.requestId,expiresAt:e.view.expiresAt};
  }catch(error){this.drop(e.view.requestId);throw error;}
 }
 request(owner:SafetyOwner,id:unknown,c:SafetyConnection){const e=this.entry(owner,id,c);return {prompt:e.prompt,candidate:e.view.candidate,signal:e.controller.signal};}
 /** No await between validation, single consumption and the caller's fetch. */
 consume(owner:SafetyOwner,id:unknown,c:SafetyConnection,actual:ProviderEnvelope){
  const e=this.entry(owner,id,c);
  if(e.state==='running')throw new AiSafetyError('NOT_APPROVED','APPROVAL_REUSED');
  if(e.state!=='approved'||e.approvedAt===undefined)throw new AiSafetyError('NOT_APPROVED');
  if(actual.url!==e.envelope.url){this.drop(e.view.requestId,'URL_CHANGED');throw new AiSafetyError('CHANGED','URL_CHANGED');}
  if(actual.body!==e.envelope.body||hash(actual)!==e.view.payloadHash){this.drop(e.view.requestId,'PAYLOAD_CHANGED');throw new AiSafetyError('CHANGED','PAYLOAD_CHANGED');}
  const checked=preparePrivateText({source:e.view.candidate,attachments:[]});
  if(hash(buildAiTextPayload(c.provider,c.model,safeSummaryPrompt(checked.candidate)))!==e.view.payloadHash||e.view.operation!==SAFETY_OPERATION||e.view.purpose!==SAFETY_PURPOSE||e.view.checks.reinspection!=='passed'||e.view.checks.candidateVerification!=='bounded-public-v1'||e.view.privacy!=='validated-public-fields-v1'||e.view.attachments.length)throw new AiSafetyError('CHANGED');
  e.state='running';clearTimeout(e.timer); // Approval expires only before dispatch; execution has service timeout.
 }
 finish(owner:SafetyOwner,id:string){const e=this.entries.get(id);if(e&&ownerEqual(owner,e.owner))this.drop(id,'APPROVAL_REUSED');}
 cancel(owner?:SafetyOwner){for(const [id,e]of this.entries)if(!owner||ownerEqual(owner,e.owner))this.drop(id);}
 size(){return this.entries.size;}
}
