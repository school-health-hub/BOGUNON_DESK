import type {LocalTaskDocument} from './local-tasks.js';
import type {EventDocument} from './local-events.js';
export type SkillId='sudari.write'|'sudari.today'|'sudari.task-draft'|'sudari.ieumoffice'|'sudari.document-review'|'sudari.official-summary'|'sudari.official-tasks'|'sudari.official-draft'|'sudari.family-letter';
export type SkillManifest=Readonly<{id:SkillId;version:'1.0.0';name:string;description:string;icon:'list'|'plus'|'file';type:'builtin'|'external';supported:boolean;aiRequired:boolean;externalToolRequired:boolean;permission:'workspace.read'|'task-draft.open'|'document-review.open'|'ai-operation.open'|'none';confirmation:boolean;inputSchema:'empty-v1'|'task-draft-v1';outputSchema:'workspace-snapshot-v1'|'composer-handoff-v1'|'document-review-v1'|'operation-v1'|'unavailable';execution:'on-demand';cancellation:'discard-late-results'}>;
export type SkillInput=Readonly<{title:string;date:string}>;
export type SkillCode='INVALID_INPUT'|'FORBIDDEN'|'DISABLED'|'UNAVAILABLE'|'BUSY'|'EXPIRED'|'CANCELLED'|'STORAGE_ERROR'|'INVALID_RESULT';
export type SkillHistory=Readonly<{skillId:SkillId;startedAt:string;status:'succeeded'|'cancelled'|'failed';durationMs:number;code:SkillCode|null}>;
export type SkillState=Readonly<{active?:Readonly<{skillId:SkillId;phase:string}>;skills:readonly (SkillManifest&{enabled:boolean})[];history:readonly SkillHistory[]}>;
export type SkillResult={kind:'operation';operation:'assist.text'|'common.official-summary-v1'}|{kind:'document-review'}|{kind:'today';tasks:LocalTaskDocument;events:EventDocument}|{kind:'composer';input:SkillInput};
export type SkillRun=Readonly<{runId:string;result:SkillResult}>;
export type SkillReply<T>={ok:true;data:T}|{ok:false;error:{code:SkillCode;message:string;retryable:boolean}};
export interface SkillBridge{
 state():Promise<SkillReply<SkillState>>;
 setEnabled(id:SkillId,enabled:boolean):Promise<SkillReply<SkillState>>;
 prepare(id:SkillId,input:unknown):Promise<SkillReply<{grant:string;expiresAt:number}>>;
 execute(grant:string):Promise<SkillReply<SkillRun>>;
 check(runId:string):Promise<SkillReply<null>>;
 cancel():Promise<SkillReply<null>>;
 finish(runId:string,outcome:'saved'|'cancelled'|'failed',taskId?:string):Promise<SkillReply<null>>;
}

export interface SkillOperationBridge{
 open(runId:string):Promise<import('./protocol.js').IpcResult<import('./low-writer-protocol.js').WriterResult|null>>;
 prepare(runId:string,input:import('./main/ai-safety/protocol.js').SafetyInput):Promise<import('./protocol.js').IpcResult<import('./main/ai-safety/protocol.js').SafetyPrepared>>;
 approve(runId:string,input:{requestId:string}):Promise<import('./protocol.js').IpcResult<import('./main/ai-safety/protocol.js').SafetyApproval>>;
 execute(runId:string,input:{requestId:string}):Promise<import('./protocol.js').IpcResult<import('./main/ai-safety/protocol.js').SafetyResult>>;
 cancel(runId:string):Promise<import('./protocol.js').IpcResult<null>>;
}
