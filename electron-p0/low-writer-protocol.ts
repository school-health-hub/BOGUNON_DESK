import type {IpcResult} from './protocol.js';
import type {NewsletterAiBaseline,NewsletterAiProposal} from './newsletter-ai-protocol.js';
import type {NewsletterAiCandidateResult} from './newsletter-ai-bridge.js';
export type WriterKind='text'|'newsletter-text'|'education-image';
export type WriterOptions=Readonly<{kind:WriterKind;expectedProvider?:'openai'|'gemini';baseline?:NewsletterAiBaseline;topicId?:string}>;
export type WriterResult=Readonly<{kind:'text';value:{text:string}}|{kind:'newsletter-text';value:NewsletterAiProposal}|{kind:'education-image';value:NewsletterAiCandidateResult}>;
export type OpenWriter=(options:WriterOptions)=>Promise<IpcResult<WriterResult|null>>;
