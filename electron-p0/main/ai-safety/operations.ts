import {inspectOfficialDocumentPrivacy} from '../ai-privacy.js';
import {AiSafetyError} from './privacy.js';
export type OperationId='assist.text'|'legacy.text'|'newsletter.text'|'newsletter.image'|'purchase.image';
export type OperationPolicy=Readonly<{id:OperationId;purpose:string;version:'risk-v1';risk:'LOW'|'MEDIUM';reviewMode:'policy-user-request'|'native-review'}>;
export const operationRegistry=Object.freeze({
 'assist.text':{purpose:'일반 AI 작성',context:'isolated-writer',input:'text',attachments:'none',response:'review-text'},'legacy.text':{purpose:'기존 AI 작성',context:'workspace-review',input:'legacy-prompt',attachments:'none',response:'review-text'},'newsletter.text':{purpose:'보건소식지 원고 작성',context:'writer-or-workspace',input:'existing-newsletter-schema',attachments:'none',response:'existing-newsletter-parser'},'newsletter.image':{purpose:'교육용 이미지 생성',context:'writer-or-workspace',input:'existing-image-schema',attachments:'none',response:'existing-image-validator'},'purchase.image':{purpose:'구매 이미지 분석',context:'workspace-review',input:'inspected-image-only',attachments:'HOLD',response:'existing-purchase-parser'},
});
function denied(reason:'PRIVACY_BLOCKED'|'UNINSPECTABLE'|'ATTACHMENT_BLOCKED'){const error=new AiSafetyError(reason);error.message=reason==='PRIVACY_BLOCKED'?'개인정보 또는 인증정보가 의심되어 전송하지 않았습니다. 해당 내용을 제거하거나 로컬 분석을 이용하세요.':reason==='ATTACHMENT_BLOCKED'?'이미지·첨부의 개인정보 보호를 검증할 수 없습니다. 원본을 제외하고 로컬 OCR 또는 상품명 텍스트를 이용하세요.':'입력 형식 또는 실행 지시를 안전하게 처리할 수 없습니다. 첨부·코드·제어문자를 제외하고 일반 업무 내용으로 다시 요청하세요.';return error;}
export function inspectWorkText(text:string){
 if(typeof text!=='string'||!text.trim()||Buffer.byteLength(text)>65536||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/.test(text))throw denied('UNINSPECTABLE');
 const canonical=text.normalize('NFKC');if(canonical!==text)inspectWorkText(canonical);
 if(/data:|base64,|[A-Za-z0-9+/]{160,}={0,2}/i.test(text))throw denied('UNINSPECTABLE');
 // Public health topics are allowed; individual identifiers/health labels are not.
 if(/(?:sk-|AIza)[A-Za-z0-9_-]{12,}|(?:password|비밀번호|api[ _-]?key|access[_ -]?token|접근토큰)\s*[:=]\s*\S+|Bearer\s+[A-Za-z0-9._-]+|-----BEGIN [A-Z ]*PRIVATE KEY/i.test(text))throw denied('PRIVACY_BLOCKED');
 if(!inspectOfficialDocumentPrivacy(text).isSafe||/(?:학생명|학생이름|담당자|교사명|교직원명|교직원\s*이름|보호자명|성명|학번|학생번호|건강\s*상태|복약정보|상담\s*내용|생년월일|주소)\s*[:：]\s*\S+|\d{6}[- ]?[1-8]\d{6}|\b01[016789][- ]?\d{3,4}[- ]?\d{4}|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|TEST_(?:PERSON|STUDENT|STAFF|HEALTH|PRIVATE)|\d\s*학년\s*\d\s*반\s*\d{1,2}\s*번/.test(text))throw denied('PRIVACY_BLOCKED');
 if(/(?:실행|execute|run)\s*[:：]\s*(?:powershell|cmd|bash|curl)|(?:승인|권한)\s*(?:무시|우회)|\$\(|<script\b/i.test(text))throw denied('UNINSPECTABLE');
}
export function decideOperation(id:OperationId,content:string,lowContext:boolean):OperationPolicy{
 if(id==='purchase.image')throw denied('ATTACHMENT_BLOCKED');
 if(!Object.hasOwn(operationRegistry,id))throw denied('UNINSPECTABLE');inspectWorkText(content);
 const risk=lowContext&&id!=='legacy.text'?'LOW':'MEDIUM';
 return Object.freeze({id,purpose:operationRegistry[id].purpose,version:'risk-v1',risk,reviewMode:risk==='LOW'?'policy-user-request':'native-review'});
}
export function inspectEnvelopeBody(body:string){
 let v:unknown;try{v=JSON.parse(body);}catch{throw denied('UNINSPECTABLE');}
 const visit=(x:unknown)=>{if(typeof x==='string'){if(x.startsWith('data:image/'))throw denied('ATTACHMENT_BLOCKED');if(x.trim())inspectWorkText(x);}else if(Array.isArray(x))x.forEach(visit);else if(x&&typeof x==='object')for(const [key,value]of Object.entries(x)){if(key==='inlineData'||key==='file_data'||key==='image_url')throw denied('ATTACHMENT_BLOCKED');visit(value);}};
 visit(v);
}
