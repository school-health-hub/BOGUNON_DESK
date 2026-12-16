import type {DocumentJobResponse} from '../../electron-p0/document-engine-protocol';
import type {ProductDocumentBridge,ProductDocumentFileInfo} from '../../electron-p0/product-document-protocol';
import {parseStudioDocument,type StudioDocument} from './studioDocument';

export const NEWSLETTER_HWPX_LIMITATIONS=Object.freeze([
  '이미지와 장식 요소는 HWPX 원고에 포함되지 않습니다.',
  '폰트, 복잡한 배치와 병합 셀은 원본 디자인과 동일하게 재현되지 않습니다.',
]);
export type NewsletterHwpxJob=Readonly<{jobId:string}>;
export type NewsletterHwpxHooks=Readonly<{onJob?:(job:NewsletterHwpxJob|null)=>void;wait?:(milliseconds:number)=>Promise<void>}>;
const pause=(milliseconds:number)=>new Promise<void>(resolve=>setTimeout(resolve,milliseconds));
const data=<T>(response:{readonly ok:boolean;readonly data?:T;readonly error?:{readonly message?:string}}):T=>{if(!response.ok||response.data===undefined)throw Error(response.error?.message?.trim()||'HWPX 원고 처리에 실패했습니다.');return response.data;};

/** Serializes only the accepted project snapshot. AI proposals, prompts, assets and layout metadata are intentionally excluded. */
export function newsletterToHwpxMarkdown(value:StudioDocument):string{
 const {project,design}=parseStudioDocument(value);
 const title=project.title.trim(),school=design.publicationMeta.schoolName.trim(),issue=design.publicationMeta.issueLabel.trim();
 const sections=project.topics.map((topic,index)=>{const section=project.canonicalCopy.sections[index];if(section===undefined||section.topicId!==topic.id)throw Error('소식지 원고 구조를 확인해 주세요.');const text=(section.userEdit?.text??section.aiGenerated.text).trim();return [`## ${topic.title.trim()}`,'',text].join('\n');});
 const markdown=[`# ${title}`,'',`- 발행: ${issue}`,`- 학교: ${school}`,'',...sections.flatMap((section,index)=>index===0?[section]:['',section])].join('\n');
 if(markdown.includes('\0')||new TextEncoder().encode(markdown).length>2*1024*1024)throw Error('HWPX에 저장할 원고의 크기 또는 문자를 확인해 주세요.');
 return markdown;
}

export async function saveNewsletterHwpx(bridge:ProductDocumentBridge,snapshot:StudioDocument,hooks:NewsletterHwpxHooks={}):Promise<ProductDocumentFileInfo|null>{
 const markdown=new String(newsletterToHwpxMarkdown(snapshot)).toString();
 const grant=data(await bridge.selectOutput({consumer:'newsletter',operation:'create-hwpx'}));if(grant===null)return null;
 let current=data(await bridge.createHwpx({consumer:'newsletter',markdown,outputGrantId:grant.grantId}));
 if(current.status==='queued'||current.status==='running')hooks.onJob?.({jobId:current.jobId});
 try{for(let attempt=0;(current.status==='queued'||current.status==='running')&&attempt<600;attempt++){await (hooks.wait??pause)(50);current=data(await bridge.getJobStatus({consumer:'newsletter',jobId:current.jobId})) as DocumentJobResponse<ProductDocumentFileInfo>;}}
 finally{hooks.onJob?.(null);}
 if(current.status==='queued'||current.status==='running')throw Error('HWPX 원고 처리가 제한 시간을 초과했습니다.');
 if(!current.success||current.status!=='succeeded'||current.output===undefined)throw Error(current.errorCode==='CANCELLED'?'HWPX 원고 저장을 취소했습니다.':'HWPX 원고 저장에 실패했습니다.');
 return current.output;
}

export async function cancelNewsletterHwpx(bridge:ProductDocumentBridge,job:NewsletterHwpxJob|null):Promise<void>{if(job)await bridge.cancelJob({consumer:'newsletter',jobId:job.jobId});}
