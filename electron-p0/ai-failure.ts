// Safe, content-free AI diagnostics shared by Main, IPC and Renderer.
export const aiFailureCodes=['NOT_CONFIGURED','AUTH','LIMIT','NETWORK','TIMEOUT','RESPONSE_FORMAT','EVIDENCE_MISMATCH','TASK_REGISTRATION','INVALID_REQUEST','CANCELLED','BUSY','UNKNOWN'] as const;
export type AiFailureCode=typeof aiFailureCodes[number];
export const aiFailureStages=['configuration','authorization','transport','response','evidence','task-registration','request'] as const;
export type AiFailureStage=typeof aiFailureStages[number];
export const aiSafetyReasons=['PRIVACY_BLOCKED','UNINSPECTABLE','ATTACHMENT_BLOCKED','APPROVAL_MISSING','APPROVAL_DECLINED','APPROVAL_EXPIRED','APPROVAL_REUSED','REQUEST_CHANGED','RENDERER_CHANGED','ACCOUNT_CHANGED','PROVIDER_CHANGED','MODEL_CHANGED','URL_CHANGED','PAYLOAD_CHANGED','DUPLICATE_REQUEST','CANCELLED','SHUTTING_DOWN','LEGACY_BLOCKED','DATE_VALIDATION_FAILED','EVIDENCE_MISMATCH'] as const;
export type AiSafetyReason=typeof aiSafetyReasons[number];
export type AiFailureDiagnostic=Readonly<{code:AiFailureCode;stage:AiFailureStage;requestId:string;reason?:AiSafetyReason}>;
export function safeAiFailure(value:unknown):AiFailureDiagnostic|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 if(!aiFailureCodes.includes(v.code as AiFailureCode)||!aiFailureStages.includes(v.stage as AiFailureStage)||typeof v.requestId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v.requestId))return null;
 if(v.reason!==undefined&&!aiSafetyReasons.includes(v.reason as AiSafetyReason))return null;
 return {...(v.reason===undefined?{}:{reason:v.reason as AiSafetyReason}),code:v.code as AiFailureCode,stage:v.stage as AiFailureStage,requestId:v.requestId};
}
export function aiFailureStage(code:AiFailureCode):AiFailureStage{
 return code==='NOT_CONFIGURED'?'configuration':code==='AUTH'?'authorization':code==='NETWORK'||code==='TIMEOUT'||code==='LIMIT'?'transport':code==='RESPONSE_FORMAT'?'response':code==='EVIDENCE_MISMATCH'?'evidence':code==='TASK_REGISTRATION'?'task-registration':'request';
}
export function aiFailureMessage(code:AiFailureCode):string{
 const messages:Record<AiFailureCode,string>={
 NOT_CONFIGURED:'AI 공급자 또는 계정과 사용할 모델이 설정되지 않았습니다. AI 연결 설정을 확인해 주세요.',
 AUTH:'AI 인증 또는 사용 권한을 확인하지 못했습니다. AI 연결 설정에서 현재 연결과 권한을 확인해 주세요.',
 LIMIT:'AI 사용 한도에 도달했습니다. 공급자의 사용량·요금 한도를 확인한 뒤 다시 시도해 주세요.',
 NETWORK:'AI 서비스에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.',
 TIMEOUT:'AI 요청 시간이 초과되었습니다. 잠시 후 다시 분석해 주세요. 자동으로 재전송하지 않습니다.',
 RESPONSE_FORMAT:'AI 응답 형식을 확인하지 못했습니다. 입력 자료는 유지했습니다. 내용을 확인하고 다시 분석해 주세요.',
 EVIDENCE_MISMATCH:'분석 결과의 원문 근거를 확인하지 못했습니다. 원문과 OCR 내용을 확인한 뒤 다시 분석해 주세요.',
 TASK_REGISTRATION:'업무를 등록하지 못했습니다. 기존 업무와 검토 내용을 유지했습니다. 저장 상태를 새로고침한 뒤 확인해 주세요.',
 INVALID_REQUEST:'분석할 내용과 입력 항목을 확인해 주세요. 기존 입력은 유지했습니다.',
 CANCELLED:'AI 요청을 취소했습니다. 기존 입력과 결과는 유지했습니다. 이미 전송한 내용은 회수되지 않습니다.',
 BUSY:'다른 AI 요청이 진행 중입니다. 완료하거나 취소한 뒤 다시 시도해 주세요.',
 UNKNOWN:'요청을 완료하지 못했습니다. 기존 입력과 결과는 유지했습니다. 오류 확인 정보를 통해 실패 단계를 확인할 수 있습니다.'
 };return messages[code];
}
export class AiWorkflowFailure extends Error{
 constructor(readonly diagnostic:AiFailureDiagnostic){super(aiFailureMessage(diagnostic.code));}
}
export function localAiFailure(code:AiFailureCode,stage:AiFailureStage=aiFailureStage(code)):AiWorkflowFailure{
 return new AiWorkflowFailure({code,stage,requestId:crypto.randomUUID()});
}
