import {randomUUID,createHash} from 'node:crypto';
import {SAFETY_OPERATION,SAFETY_PROMPT_MARKER,SAFETY_PURPOSE,SAFETY_TTL_MS,type SafetyPrepared,type SafetyApproval} from './protocol.js';
import type {AiProvider} from '../../protocol.js';
import {officialImagePrompt} from './official-analysis.js';
import {buildAiTextPayload} from '../ai-network.js';
import {AiSafetyError,preparePrivateText} from './privacy.js';
export type SafetyOwner=Readonly<{contents:unknown;frame:unknown}>;
export type SafetyConnection=Readonly<{provider:AiProvider;model:string;accountScope:number}>;
export const safeSummaryPrompt=(candidate:string)=>SAFETY_PROMPT_MARKER+'\n'+officialImagePrompt(candidate);
export const payloadHash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const sameOwner=(a:SafetyOwner,b:SafetyOwner)=>a.contents===b.contents&&a.frame===b.frame;
type Entry={owner:SafetyOwner;connection:SafetyConnection;prepared:SafetyPrepared;prompt:string;token?:string;approvedAt?:number;approving:boolean;timer:ReturnType<typeof setTimeout>};
export class AiSafetyRequests{
 private entries=new Map<string,Entry>();
 constructor(private now:()=>number=Date.now){}
 prepare(owner:SafetyOwner,connection:SafetyConnection,input:unknown):SafetyPrepared{
  this.cancel(owner);
  const {candidate,masked,maskedFields,originalFindings}=preparePrivateText(input),prompt=safeSummaryPrompt(candidate),payload=buildAiTextPayload(connection.provider,connection.model,prompt);
  if(this.entries.size>=16)throw new AiSafetyError('UNINSPECTABLE');
  const requestId=randomUUID(),expiresAt=this.now()+SAFETY_TTL_MS;
  const prepared:SafetyPrepared={requestId,operation:SAFETY_OPERATION,purpose:SAFETY_PURPOSE,provider:connection.provider,model:connection.model,masked,candidate,checks:{originalFindings,reinspection:'passed',candidateVerification:'bounded-public-v1'},preview:JSON.stringify(payload,null,2),payloadHash:payloadHash(payload),attachments:[],maskedFields,privacy:'validated-public-fields-v1',expiresAt};
  const timer=setTimeout(()=>this.drop(requestId),SAFETY_TTL_MS);timer.unref?.();
  this.entries.set(requestId,{owner,connection:{...connection},prepared,prompt,approving:false,timer});return structuredClone(prepared);
 }
 private drop(id:string){const e=this.entries.get(id);if(e){clearTimeout(e.timer);this.entries.delete(id);e.prompt='';e.token=undefined;e.prepared={...e.prepared,masked:'',candidate:'',preview:''};}}
 private entry(owner:SafetyOwner,id:unknown,connection:SafetyConnection):Entry{
  if(typeof id!=='string')throw new AiSafetyError('NOT_APPROVED');const e=this.entries.get(id);if(!e)throw new AiSafetyError('NOT_APPROVED');
  if(!sameOwner(e.owner,owner))throw new AiSafetyError('NOT_APPROVED');
  if(e.prepared.expiresAt<=this.now()){this.drop(id);throw new AiSafetyError('EXPIRED');}
  if(payloadHash(e.connection)!==payloadHash(connection)){this.drop(id);throw new AiSafetyError('CHANGED');}
  return e;
 }
 async approve(owner:SafetyOwner,id:unknown,connection:SafetyConnection,review:(prepared:SafetyPrepared)=>Promise<boolean>):Promise<SafetyApproval>{
  const e=this.entry(owner,id,connection);if(e.approving||e.token)throw new AiSafetyError('NOT_APPROVED');e.approving=true;
  try{const accepted=await review(structuredClone(e.prepared));if(this.entries.get(e.prepared.requestId)!==e)throw new AiSafetyError('CHANGED');this.entry(owner,id,connection);if(!accepted)throw new AiSafetyError('CANCELLED');e.approving=false;e.approvedAt=this.now();e.token=randomUUID();return {requestId:e.prepared.requestId,token:e.token,expiresAt:e.prepared.expiresAt};}
  catch(error){this.drop(e.prepared.requestId);throw error;}
 }
 /** Consume synchronously at the final Provider body boundary, before any fetch await. */
 consume(owner:SafetyOwner,id:unknown,token:unknown,connection:SafetyConnection,actualPayload:unknown){
  const e=this.entry(owner,id,connection);
  if(typeof token!=='string'||token!==e.token||e.approvedAt===undefined){this.drop(e.prepared.requestId);throw new AiSafetyError('NOT_APPROVED');}
  if(payloadHash(actualPayload)!==e.prepared.payloadHash||e.prepared.operation!==SAFETY_OPERATION||e.prepared.purpose!==SAFETY_PURPOSE||e.prepared.attachments.length||e.prepared.privacy!=='validated-public-fields-v1'){this.drop(e.prepared.requestId);throw new AiSafetyError('CHANGED');}
  // Re-validate retained minimal fields and reconstruct the exact body; no late contexts or files.
  const checked=preparePrivateText({source:e.prepared.candidate,attachments:[]});
  if(payloadHash(buildAiTextPayload(connection.provider,connection.model,safeSummaryPrompt(checked.candidate)))!==e.prepared.payloadHash){this.drop(e.prepared.requestId);throw new AiSafetyError('CHANGED');}
  const result={candidate:e.prepared.candidate,prompt:e.prompt};this.drop(e.prepared.requestId);return result;
 }
 request(owner:SafetyOwner,id:unknown,connection:SafetyConnection){const e=this.entry(owner,id,connection);return {prompt:e.prompt,candidate:e.prepared.candidate};}
 cancel(owner?:SafetyOwner){for(const [id,e]of this.entries)if(!owner||sameOwner(e.owner,owner))this.drop(id);}
 /** Content-free lifecycle diagnostic, not a grant inspection API. */
 size(){return this.entries.size;}
}
