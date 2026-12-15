import type {AiProvider,IpcResult} from './protocol.js';
import type {NewsletterAiBaseline,NewsletterAiProposal} from './newsletter-ai-protocol.js';
import type {NewsletterAiCandidateResult} from './newsletter-ai-bridge.js';
export type WriterKind='text'|'newsletter-text'|'education-image';
export type WriterOptions=Readonly<{kind:WriterKind;expectedProvider?:'openai'|'gemini';baseline?:NewsletterAiBaseline;topicId?:string}>;
export type WriterResult=Readonly<{kind:'text';value:{text:string}}|{kind:'newsletter-text';value:NewsletterAiProposal}|{kind:'education-image';value:NewsletterAiCandidateResult}>;
export type OpenWriter=(options:WriterOptions)=>Promise<IpcResult<WriterResult|null>>;

export type SudariProviderId=AiProvider|'chatgpt';
export type SudariProviderState=Readonly<{
  id:SudariProviderId;
  auth:'disconnected'|'connecting'|'authenticated'|'expired'|'error';
  plan:'not-applicable'|'unknown'|'not-granted'|'granted';
  model:string|null;
  execution:'unavailable'|'ready'|'blocked';
  reason:null|'NOT_CONNECTED'|'CONNECTING'|'PLAN_REQUIRED'|'MODEL_REQUIRED'|
    'LEGACY_BLOCKED'|'AUTH_EXPIRED'|'USAGE_LIMIT'|'RATE_LIMIT'|'CONNECTION_ERROR'|'BUSY';
}>;
