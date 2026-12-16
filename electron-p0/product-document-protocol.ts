import type {DocumentCapabilities,DocumentEditOperation,DocumentJobResponse} from './document-engine-protocol.js';
import type {IpcResult} from './protocol.js';

export const PRODUCT_DOCUMENT_ACTIONS=['capabilities','selectInput','selectOutput','read','createHwpx','editHwpxCopy','cancel','status'] as const;
export type ProductDocumentAction=typeof PRODUCT_DOCUMENT_ACTIONS[number];
export type ProductDocumentConsumer='official-document'|'general-writer'|'newsletter'|'sudari';
export type ProductDocumentInputOperation='read-document'|'edit-hwpx-copy';
export type ProductDocumentOutputOperation='create-hwpx'|'edit-hwpx-copy';
export type ProductDocumentGrantInfo=Readonly<{grantId:string;name:string;format:'hwp'|'hwpx';operation:ProductDocumentInputOperation|ProductDocumentOutputOperation;expiresAt:number}>;
export type ProductDocumentFileInfo=Readonly<{name:string;bytes:number;sha256:string;format:'hwp'|'hwpx'|'markdown'}>;
export type ProductDocumentReadOutput=Readonly<{text:string;file:ProductDocumentFileInfo}>;

export type ProductDocumentSelectInput=Readonly<{consumer:ProductDocumentConsumer;operation:ProductDocumentInputOperation}>;
export type ProductDocumentSelectOutput=Readonly<{consumer:ProductDocumentConsumer;operation:ProductDocumentOutputOperation}>;
export type ProductDocumentRead=Readonly<{consumer:ProductDocumentConsumer;grantId:string}>;
export type ProductDocumentCreateHwpx=Readonly<{consumer:ProductDocumentConsumer;markdown:string;outputGrantId:string}>;
export type ProductDocumentEditHwpx=Readonly<{consumer:ProductDocumentConsumer;inputGrantId:string;outputGrantId:string;operations:readonly DocumentEditOperation[]}>;
export type ProductDocumentJob=Readonly<{consumer:ProductDocumentConsumer;jobId:string}>;

export interface ProductDocumentBridge{
 getCapabilities():Promise<IpcResult<DocumentJobResponse<DocumentCapabilities>>>;
 selectInput(input:ProductDocumentSelectInput):Promise<IpcResult<ProductDocumentGrantInfo|null>>;
 selectOutput(input:ProductDocumentSelectOutput):Promise<IpcResult<ProductDocumentGrantInfo|null>>;
 readDocument(input:ProductDocumentRead):Promise<IpcResult<DocumentJobResponse<ProductDocumentReadOutput>>>;
 createHwpx(input:ProductDocumentCreateHwpx):Promise<IpcResult<DocumentJobResponse<ProductDocumentFileInfo>>>;
 editHwpxCopy(input:ProductDocumentEditHwpx):Promise<IpcResult<DocumentJobResponse<ProductDocumentFileInfo>>>;
 cancelJob(input:ProductDocumentJob):Promise<IpcResult<DocumentJobResponse>>;
 getJobStatus(input:ProductDocumentJob):Promise<IpcResult<DocumentJobResponse>>;
}
