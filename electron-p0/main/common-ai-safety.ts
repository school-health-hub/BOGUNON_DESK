import {createHash,randomUUID} from 'node:crypto';
import {AiError} from './ai-network.js';
import {inspectOfficialDocumentPrivacy} from './ai-privacy.js';
import {deidentifyRecordHelperContent,inspectRecordHelperIdentityContent} from './record-helper/deidentification.js';

// Main only. A capability is never accepted from Renderer or persisted.
export type SafetyBinding=Readonly<{owner:string;session:string;provider:string;model:string;purpose:string}>;
export type SafetyReview=Readonly<{requestId:string;binding:SafetyBinding;prompt:string;redactions:readonly string[];attachments:readonly never[];expiresAt:number}>;
export type SafetyCode=import('../ai-failure.js').AiSafetyFailureReason;
export class SafetyFailure extends AiError {
 constructor(readonly safetyCode:SafetyCode){super('공통 AI 안전 검증을 통과하지 못했습니다. 입력은 유지됩니다.','INVALID_REQUEST');}
}
const canonical=(v:SafetyReview)=>JSON.stringify([v.requestId,v.binding.owner,v.binding.session,v.binding.provider,v.binding.model,v.binding.purpose,v.prompt,v.attachments,v.expiresAt]);
const digest=(v:SafetyReview)=>createHash('sha256').update(canonical(v)).digest('hex');
const uninspectable=/(?:data:|base64|multipart|iVBORw0KGgo|\/9j\/|UEsDB|JVBERi0|https?:\/\/|file:\/\/|[A-Za-z0-9+/]{160,}={0,2})/i;
// Conservative blockers deliberately trade false positives for local-only handling.
const unresolved=/(?:\d{6}[-\s]?[1-8]\d{6}|0(?:2|[3-6][1-5])[-\s]?\d{3,4}[-\s]?\d{4}|\S+@\S+|[가-힣]{2,4}\s*(?:학생|어머니|아버지)|생년월일|주소|보호자|투약|복약|약물|복용|병력|알레르기|건강정보|증상|상담|진단|질병|치료|장애|특수교육|\d{1,2}\s*학년|\d{1,2}\s*반|\d{1,3}\s*번\s*[가-힣]{2,4}|(?:학생|대상자)\s+[가-힣]{2,4})/;
export function prepareSafetyText(value:unknown){
 if(typeof value!=='string'||!value.trim()||value.length>60000||Buffer.byteLength(value)>65536||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)||uninspectable.test(value))throw new SafetyFailure('UNINSPECTABLE');
 if(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f]/.test(value))throw new SafetyFailure('UNINSPECTABLE');
 const masked=deidentifyRecordHelperContent({reportText:value.normalize('NFKC'),teacherMemo:'',studentLabel:'',classLabel:''});
 // Exact existing promptBuilder safety instruction contains category names, no personal values.
 const inspected=masked.reportText.replaceAll('학생 이름, 학번, 연락처, 건강정보 등 개인 식별 정보를 만들거나 보완하지 말 것','').replaceAll('[학생 식별정보 제거]','[식별정보 제거]');
 if(masked.blockers.length||unresolved.test(inspected))throw new SafetyFailure('PRIVACY_BLOCKED');
 if(!inspectOfficialDocumentPrivacy(masked.reportText).isSafe||inspectRecordHelperIdentityContent(masked.reportText).length)throw new SafetyFailure('MASK_FAILED');
 return {prompt:masked.reportText,redactions:masked.redactions};
}
export class CommonAiSafety {
 private readonly expired=new Set<string>();
 private readonly consumed=new Set<string>();
 private readonly pending=new Map<string,{view:SafetyReview;hash:string;approved:boolean;timer:ReturnType<typeof setTimeout>}>();
 constructor(private readonly now:()=>number=Date.now){}
 prepare(input:unknown,binding:SafetyBinding,requestId:string=randomUUID()):SafetyReview{
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)||this.pending.has(requestId)||this.consumed.has(requestId))throw new SafetyFailure('REQUEST_CHANGED');
  const {prompt,redactions}=prepareSafetyText(input);
  const view:SafetyReview=Object.freeze({requestId,binding:Object.freeze({...binding}),prompt,redactions:Object.freeze([...redactions]),attachments:Object.freeze([]) as readonly never[],expiresAt:this.now()+120_000});
  const timer=setTimeout(()=>{this.cancel(view.requestId);this.expired.add(view.requestId);if(this.expired.size>128)this.expired.delete(this.expired.values().next().value!);},120_000);timer.unref();
  this.pending.set(view.requestId,{view,hash:digest(view),approved:false,timer});return view;
 }
 approve(view:SafetyReview):string{const entry=this.pending.get(view.requestId);if(!entry)throw new SafetyFailure(this.expired.has(view.requestId)?'APPROVAL_EXPIRED':this.consumed.has(view.requestId)?'APPROVAL_REUSED':'APPROVAL_MISSING');if(entry.approved)throw new SafetyFailure('APPROVAL_REUSED');this.verify(entry,view,view.binding);entry.approved=true;return view.requestId;}
 consume(token:string,view:SafetyReview,binding:SafetyBinding){
  const entry=this.pending.get(token);if(!entry)throw new SafetyFailure(this.expired.has(token)?'APPROVAL_EXPIRED':this.consumed.has(token)?'APPROVAL_REUSED':'APPROVAL_MISSING');
  // Delete synchronously before any await, including failed validation; one attempt only.
  clearTimeout(entry.timer);this.pending.delete(token);this.consumed.add(token);if(this.consumed.size>128)this.consumed.delete(this.consumed.values().next().value!);if(!entry.approved)throw new SafetyFailure('APPROVAL_MISSING');this.verify(entry,view,binding);const rechecked=prepareSafetyText(view.prompt);if(rechecked.prompt!==view.prompt)throw new SafetyFailure('MASK_FAILED');return view.prompt;
 }
 private verify(entry:{hash:string},view:SafetyReview,b:SafetyBinding){
  if(this.now()>=view.expiresAt)throw new SafetyFailure('APPROVAL_EXPIRED');
  for(const [key,code] of [['owner','OWNER_CHANGED'],['session','SESSION_CHANGED'],['provider','PROVIDER_CHANGED'],['model','MODEL_CHANGED']] as const)if(view.binding[key]!==b[key])throw new SafetyFailure(code);
  if(digest(view)!==entry.hash||JSON.stringify(view.binding)!==JSON.stringify(b))throw new SafetyFailure('REQUEST_CHANGED');
 }
 cancel(id?:string){if(id){const e=this.pending.get(id);if(e)clearTimeout(e.timer);this.pending.delete(id);}else {for(const e of this.pending.values())clearTimeout(e.timer);this.pending.clear();}}
}
export function formatSafetyReview(view:SafetyReview){return `공문 AI · ${view.binding.purpose}\n${view.binding.provider} · ${view.binding.model}\n첨부파일: 없음 · 텍스트 전용\n로컬 마스킹 ${view.redactions.length}건 · 재검사 완료\n자동 검사는 완전한 익명화를 보장하지 않습니다. 아래 실제 전송본을 확인하세요.\n승인 유효기간: 120초 · 한 번만 사용\n요청 ID: ${view.requestId}\n\n${view.prompt}`;}
export function validateSafetyResponse(value:unknown,source:string){
 if(typeof value!=='string'||!value.trim()||value.length>60000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))throw new AiError('AI 응답 형식을 확인하지 못했습니다.','RESPONSE_FORMAT');
 // Existing feature parsers validate structured evidence. All prose is explicitly unverified.
 const dates=value.match(/\d{4}-\d{2}-\d{2}/g)??[];
 const warnings:string[]=[];
 for(const date of dates){const parsed=new Date(date+'T00:00:00Z');if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date||!source.includes(date))warnings.push('원문 근거 또는 날짜 확인 필요');}
 if(/내일|다음\s*주|이번\s*주|\d{1,2}월\s*\d{1,2}일/.test(value))warnings.push('연도 없는 날짜·상대 날짜 확인 필요');
 return {text:value,safety:{classification:'unverified-ai-proposal' as const,warnings:[...new Set(warnings)],automaticSave:false as const}};
}
