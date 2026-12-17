import type {IpcResult} from './protocol.js';

export const DOCUMENT_ENGINE_ACTIONS=['capabilities','read','createHwpx','editHwpxCopy','cancel','status'] as const;
export type DocumentEngineAction=typeof DOCUMENT_ENGINE_ACTIONS[number];
export type DocumentOperation='capabilities'|'read-document'|'create-hwpx'|'edit-hwpx-copy';
export type DocumentJobStatus='queued'|'running'|'succeeded'|'failed'|'cancelled'|'unavailable';
export type DocumentErrorCode='BUSY'|'CANCELLED'|'CORRUPT_DOCUMENT'|'ENGINE_CORRUPT'|'ENGINE_MISSING'|'ENGINE_UNAVAILABLE'|'FILE_TOO_LARGE'|'INPUT_INVALID'|'JOB_COMPLETED'|'JOB_FORBIDDEN'|'JOB_NOT_FOUND'|'OUTPUT_EXISTS'|'OUTPUT_INVALID'|'PATH_FORBIDDEN'|'RESOURCE_LIMIT'|'TERMINATION_FAILED'|'TIMEOUT';

export type DocumentFileInfo=Readonly<{path:string;name:string;bytes:number;sha256:string;format:'hwp'|'hwpx'|'markdown'}>;
export type DocumentCapabilities=Readonly<{
 available:boolean;
 engineVersion:string;
 sourceSha:string;
 operations:Readonly<{readHwp:boolean;readHwpx:boolean;createHwpx:boolean;editHwpxCopy:boolean}>;
 limits:Readonly<{concurrency:1;timeoutMs:number;maxInputBytes:number;maxTextBytes:number;maxOutputBytes:number}>;
 limitations:readonly string[];
}>;
export type DocumentJobResponse<T=unknown>=Readonly<{
 jobId:string;
 operation:DocumentOperation;
 success:boolean;
 status:DocumentJobStatus;
 output?:T;
 originalSha256?:string;
 resultSha256?:string;
 errorCode?:DocumentErrorCode;
 warnings:readonly string[];
 limitations:readonly string[];
}>;
export type DocumentReadInput=Readonly<{path:string}>;
export type DocumentCreateHwpxInput=Readonly<{markdown:string;outputPath:string}>;
export type DocumentEditOperation=Readonly<{op:'replace_text';find:string;replace:string;occurrence?:number}>;
export type DocumentEditHwpxInput=Readonly<{inputPath:string;outputPath:string;operations:readonly DocumentEditOperation[]}>;
export type DocumentJobStatusInput=Readonly<{jobId:string}>;
export type DocumentCancelInput=Readonly<{jobId:string}>;

export interface DocumentProcessingBridge{
 getCapabilities():Promise<IpcResult<DocumentJobResponse<DocumentCapabilities>>>;
 readDocument(input:DocumentReadInput):Promise<IpcResult<DocumentJobResponse<Readonly<{text:string;file:DocumentFileInfo}>>>>;
 createHwpx(input:DocumentCreateHwpxInput):Promise<IpcResult<DocumentJobResponse<DocumentFileInfo>>>;
 editHwpxCopy(input:DocumentEditHwpxInput):Promise<IpcResult<DocumentJobResponse<DocumentFileInfo>>>;
 cancelJob(input:DocumentCancelInput):Promise<IpcResult<DocumentJobResponse>>;
 getJobStatus(input:DocumentJobStatusInput):Promise<IpcResult<DocumentJobResponse>>;
}
