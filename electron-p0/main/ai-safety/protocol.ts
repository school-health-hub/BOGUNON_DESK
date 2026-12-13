// Pure shared contract: no Node imports or Main capabilities.
import type {IpcResult,AiProvider} from '../../protocol.js';
import type {OfficialImageAnalysis} from './official-analysis.js';
export const SAFETY_OPERATION='common.official-summary-v1' as const;
export const SAFETY_PROMPT_MARKER='[BOGUNON common.official-summary-v1]' as const;
export const SAFETY_PURPOSE='비식별 공문 업무 항목 요약' as const;
export const SAFETY_TTL_MS=120000;
export const PUBLIC_ACTIONS=['보건교육 자료 제출','연수 결과 보고','교육 일정 안내'] as const;
export const PUBLIC_METHODS=['내부 시스템','전자문서','업무포털'] as const;
export const PUBLIC_MATERIALS=['결과 보고서','교육 자료','신청서'] as const;
export type SafetyCode='PRIVACY_BLOCKED'|'UNINSPECTABLE'|'ATTACHMENT_BLOCKED'|'NOT_APPROVED'|'EXPIRED'|'CHANGED'|'CANCELLED';
export type SafetyInput=Readonly<{source:string;attachments:readonly never[]}>;
export type SafetyPrepared=Readonly<{requestId:string;operation:typeof SAFETY_OPERATION;purpose:typeof SAFETY_PURPOSE;provider:AiProvider;model:string;masked:string;candidate:string;checks:Readonly<{originalFindings:number;reinspection:'passed';candidateVerification:'bounded-public-v1'}>;preview:string;payloadHash:string;attachments:readonly never[];maskedFields:number;privacy:'validated-public-fields-v1';expiresAt:number}>;
export type SafetyApproval=Readonly<{requestId:string;token:string;expiresAt:number}>;
export type SafetyDate=Readonly<{value:string;state:'source-explicit'|'needs-confirmation'|'unknown';evidence:string}>;
export type SafetyResult=Readonly<{requestId:string;analysis:OfficialImageAnalysis;dates:readonly SafetyDate[];summaryClassification:'ai-summary-unverified';suggestionClassification:'ai-suggestion-unverified';evidenceScope:'reviewed-minimal-text'}>;
export interface AiSafetyBridge{
 prepare(input:SafetyInput):Promise<IpcResult<SafetyPrepared>>;
 approve(input:Readonly<{requestId:string}>):Promise<IpcResult<SafetyApproval>>;
 execute(input:Readonly<{requestId:string;token:string}>):Promise<IpcResult<SafetyResult>>;
 cancel():Promise<IpcResult<null>>;
}
