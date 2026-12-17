import type {AiSafetyReason} from '../../ai-failure.js';
import {inspectOfficialDocumentPrivacy} from '../ai-privacy.js';
import {AiError} from '../ai-network.js';
import {PUBLIC_ACTIONS,PUBLIC_METHODS,PUBLIC_MATERIALS,type SafetyCode} from './protocol.js';
export class AiSafetyError extends AiError{
 readonly reason:AiSafetyReason;
 constructor(safetyCode:SafetyCode,reason?:AiSafetyReason){super(({PRIVACY_BLOCKED:'개인정보 보호 검증 실패 · 전송 차단. 지원 항목만 남겨 다시 확인해 주세요.',UNINSPECTABLE:'검사할 수 없는 입력입니다. 허용된 공문 업무 항목으로 수정해 주세요.',ATTACHMENT_BLOCKED:'첨부파일·이미지를 검사할 수 없어 전송이 차단됩니다. 로컬에서 확인한 텍스트만 사용하세요.',NOT_APPROVED:'사용자 전송 승인이 필요합니다. 다시 검토해 주세요.',EXPIRED:'승인이 만료되었습니다. 전송본을 다시 검토해 주세요.',CHANGED:'요청·연결 또는 전송 내용이 변경되었습니다. 재승인이 필요합니다.',CANCELLED:'실행을 취소했습니다. 기존 입력은 유지합니다.'} satisfies Record<SafetyCode,string>)[safetyCode],reason==='EVIDENCE_MISMATCH'?'EVIDENCE_MISMATCH':safetyCode==='CANCELLED'?'CANCELLED':safetyCode==='NOT_APPROVED'?'AUTH':'INVALID_REQUEST');this.reason=reason??({NOT_APPROVED:'APPROVAL_MISSING',EXPIRED:'APPROVAL_EXPIRED',CHANGED:'REQUEST_CHANGED'} as Partial<Record<SafetyCode,AiSafetyReason>>)[safetyCode]??safetyCode as AiSafetyReason;if(reason==='LEGACY_BLOCKED')this.message='공유 창의 자유 AI 전송은 안전한 권한 분리 검증 전 지원 대기입니다. 로컬 편집·등록은 계속 사용할 수 있습니다.';}
}
const exact=(v:unknown,keys:string[]):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys.sort().join(',');
const privateLabels=/^(?:학생명|학생\s*이름|성명|이름|교직원명|교직원\s*이름|보호자명|보호자\s*이름|생년월일|학년|반|번호|학번|학생번호|학생\s*식별번호|전화번호|연락처|이메일|주소|주민등록번호|질병명?|진단명?|복약정보|검사\s*결과|상담\s*내용|건강\s*상태)\s*[:：]/;
const residual=/(?:\d{6}[- ]?[1-8]\d{6}|01[016789][- ]?\d{3,4}[- ]?\d{4}|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|https?:|<|>|`|\$\(|[\u200b-\u200f\u202a-\u202e\u2066-\u2069])/;
export function absoluteDate(v:string):boolean{if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||v<'1000-01-01'||v>'9999-12-31')return false;const d=new Date(v+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;}
/** A positive, finite public-field policy; arbitrary natural language is intentionally unsupported. */
export function preparePrivateText(input:unknown):{masked:string;candidate:string;maskedFields:number;originalFindings:number}{
 if(!exact(input,['source','attachments'])||!Array.isArray(input.attachments))throw new AiSafetyError('UNINSPECTABLE');
 if(input.attachments.length)throw new AiSafetyError('ATTACHMENT_BLOCKED');
 if(typeof input.source!=='string'||!input.source.trim()||input.source.length>20000||/[\x00-\x08\x0b-\x1f\x7f]/.test(input.source)||input.source.normalize('NFKC')!==input.source)throw new AiSafetyError('UNINSPECTABLE');
 // Inspect original, remove entire recognized private fields, then inspect the retained text.
 const originalInspection=inspectOfficialDocumentPrivacy(input.source);
 let maskedFields=0;
 const lines=input.source.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 const retained=lines.filter(line=>{if(privateLabels.test(line)){maskedFields++;return false;}return true;});
 const masked=retained.join('\n');
 if(!inspectOfficialDocumentPrivacy(masked).isSafe||residual.test(masked))throw new AiSafetyError('PRIVACY_BLOCKED');
 const fields=new Map<string,string>();
 for(const line of retained){const match=/^(업무|제출기한|제출방법|준비자료):\s*(.+)$/.exec(line);if(!match||fields.has(match[1]))throw new AiSafetyError('PRIVACY_BLOCKED');fields.set(match[1],match[2]);}
 const action=fields.get('업무');if(!action||!(PUBLIC_ACTIONS as readonly string[]).includes(action))throw new AiSafetyError('PRIVACY_BLOCKED');
 for(const [label,allowed]of [['제출방법',PUBLIC_METHODS],['준비자료',PUBLIC_MATERIALS]] as const){const v=fields.get(label);if(v&&!(allowed as readonly string[]).includes(v))throw new AiSafetyError('PRIVACY_BLOCKED');}
 const date=fields.get('제출기한');if(date&&!absoluteDate(date))throw new AiSafetyError('PRIVACY_BLOCKED','DATE_VALIDATION_FAILED');
 const candidate=['업무','제출기한','제출방법','준비자료'].filter(k=>fields.has(k)).map(k=>`${k}: ${fields.get(k)}`).join('\n');
 // All outbound user fields have been projected into bounded public vocabularies/date, not only regex checked.
 if(!inspectOfficialDocumentPrivacy(candidate).isSafe||residual.test(candidate))throw new AiSafetyError('PRIVACY_BLOCKED');
 return {masked,candidate,maskedFields,originalFindings:originalInspection.findings.length};
}
