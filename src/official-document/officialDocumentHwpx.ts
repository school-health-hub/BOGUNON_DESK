import type {DocumentJobResponse} from '../../electron-p0/document-engine-protocol';
import type {ProductDocumentBridge,ProductDocumentFileInfo,ProductDocumentReadOutput} from '../../electron-p0/product-document-protocol';
import type {OfficialDocumentDraft} from './types';

export type OfficialDocumentEngineStatus='checking'|'available'|'unavailable';
export type OfficialDocumentEngineJob=Readonly<{jobId:string;operation:'import'|'save'}>;
export type OfficialDocumentEngineHooks=Readonly<{onJob?:(job:OfficialDocumentEngineJob|null)=>void;wait?:(milliseconds:number)=>Promise<void>}>;
const pause=(milliseconds:number)=>new Promise<void>(resolve=>setTimeout(resolve,milliseconds));
const message=(response:{readonly error?:{readonly message?:string}}):string=>response.error?.message?.trim()||'한글 문서 처리에 실패했습니다.';
const data=<T>(response:{readonly ok:boolean;readonly data?:T;readonly error?:{readonly message?:string}}):T=>{if(!response.ok||response.data===undefined)throw Error(message(response));return response.data;};
const complete=async<T>(bridge:ProductDocumentBridge,started:DocumentJobResponse<T>,operation:OfficialDocumentEngineJob['operation'],hooks:OfficialDocumentEngineHooks):Promise<DocumentJobResponse<T>>=>{
 if(started.status!=='queued'&&started.status!=='running')return started;
 hooks.onJob?.({jobId:started.jobId,operation});
 try{for(let attempt=0;attempt<600;attempt++){await (hooks.wait??pause)(50);const status=data(await bridge.getJobStatus({consumer:'official-document',jobId:started.jobId})) as DocumentJobResponse<T>;if(status.status!=='queued'&&status.status!=='running')return status;}throw Error('문서 처리 시간이 초과되었습니다.');}
 finally{hooks.onJob?.(null);}
};
const succeeded=<T>(response:DocumentJobResponse<T>):T=>{if(!response.success||response.status!=='succeeded'||response.output===undefined)throw Error(response.errorCode==='CANCELLED'?'문서 처리를 취소했습니다.':
 response.errorCode==='CORRUPT_DOCUMENT'?'파일이 손상되었거나 지원 범위를 벗어납니다. 암호·첨부·외부 참조가 없는 6MiB 이하의 문서를 선택해 주세요.':
 response.errorCode==='PATH_FORBIDDEN'?'문서 폴더에서 선택해 주세요. 사본 편집은 직접 생성한 HWPX만 지원합니다.':
 response.errorCode==='INPUT_INVALID'?'원고의 개인정보, 외부 링크와 크기(128KiB 이하)를 확인해 주세요.':'한글 문서 처리에 실패했습니다.');return response.output;};

export const probeOfficialDocumentEngine=async(bridge:ProductDocumentBridge):Promise<OfficialDocumentEngineStatus>=>{try{const result=data(await bridge.getCapabilities());return result.success&&result.output?.available?'available':'unavailable';}catch{return 'unavailable';}};
export const importOfficialHwp=async(bridge:ProductDocumentBridge,hooks:OfficialDocumentEngineHooks={}):Promise<ProductDocumentReadOutput|null>=>{const grant=data(await bridge.selectInput({consumer:'official-document',operation:'read-document'}));if(grant===null)return null;const started=data(await bridge.readDocument({consumer:'official-document',grantId:grant.grantId}));return succeeded(await complete(bridge,started,'import',hooks));};
export const officialDraftToHwpxMarkdown=(draft:OfficialDocumentDraft):string=>[`# ${draft.title.trim()}`,'',draft.body.trim(),'','## 붙임',draft.attachments.trim(),'','## 교직원 메신저',draft.messenger.trim(),'','## 기안 전 체크리스트',draft.checklist.trim(),...(draft.tableText?.trim()?['','## 표',draft.tableText.trim()]:[])].join('\n');
export const officialHwpxSaveIssues=(draft:OfficialDocumentDraft):readonly string[]=>{
 const issues:string[]=[];
 if(!draft.title.trim()||!draft.body.trim())issues.push('제목과 본문을 입력해 주세요.');
 if([draft.title,draft.body,draft.attachments,draft.messenger,draft.checklist,draft.tableText??''].some(value=>value.includes('\0')||new TextEncoder().encode(value).length>2*1024*1024))issues.push('HWPX에 저장할 원고의 크기 또는 문자를 확인해 주세요.');
 return issues;
};
export const saveOfficialHwpx=async(bridge:ProductDocumentBridge,draft:OfficialDocumentDraft,hooks:OfficialDocumentEngineHooks={}):Promise<ProductDocumentFileInfo|null>=>{const grant=data(await bridge.selectOutput({consumer:'official-document',operation:'create-hwpx'}));if(grant===null)return null;const started=data(await bridge.createHwpx({consumer:'official-document',markdown:officialDraftToHwpxMarkdown(draft),outputGrantId:grant.grantId}));return succeeded(await complete(bridge,started,'save',hooks));};
export const cancelOfficialDocumentEngineJob=async(bridge:ProductDocumentBridge,job:OfficialDocumentEngineJob|null):Promise<void>=>{if(job)await bridge.cancelJob({consumer:'official-document',jobId:job.jobId});};
