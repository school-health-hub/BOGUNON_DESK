import {createHash} from 'node:crypto';
import type {nativeImage} from 'electron';
import {FINISHED_PAGES,type FinishedPage} from '../finished-newsletter-protocol.js';
import {archiveBrief,monthlyTopics} from '../newsletter-archive.js';
import {AI_ERROR,AiError,type AiFetch} from './ai-network.js';
import {boundedJson,extract,mediaInfo,type NewsletterAiImageConnection} from './newsletter-ai-image.js';
import {loadNewsletterBundle} from './newsletter-production.js';

export type DecodePage=(page:FinishedPage,bytes:Buffer)=>Buffer;
export class ProductionError extends Error{}

// Preserve all generated pixels. The APIs offer 2:3, not ISO A4.
export function decodePage(images:typeof nativeImage,page:FinishedPage,bytes:Buffer){
 const image=images.createFromBuffer(bytes);
 const {width,height}=image.getSize();
 if(image.isEmpty()||Math.min(width,height)<512||Math.max(width,height)>4096)throw Error('image size');
 if(page!=='a4'){
  if(width!==height)throw Error('square expected');
 }else if(Math.abs(width/height*Math.SQRT2-1)>0.02){
  if(Math.abs(width/height*1.5-1)>0.025)throw Error('portrait expected');
  const target=Math.round(height/Math.SQRT2),left=Math.floor((target-width)/2);
  const src=image.toBitmap(),dst=Buffer.alloc(target*height*4,255);
  for(let y=0;y<height;y++)src.copy(dst,(target*y+left)*4,width*y*4,width*(y+1)*4);
  return images.createFromBitmap(dst,{width:target,height}).toPNG();
 }
 return bytes.subarray(1,4).toString()==='PNG'?bytes:image.toPNG();
}

// Only the pinned package and validated project month contribute outbound data.
// The review manifest includes every text field and identifies binary parts by digest.
export async function buildIssue(root:string,month:string,provider:NewsletterAiImageConnection['provider'],model:string){
 if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(month))throw Error('month');
 const bundle=await loadNewsletterBundle(root),m=Number(month.slice(-2)),topics=monthlyTopics(m);
 const masters=bundle.filter(f=>f.path.startsWith('assets/'));
 const files=masters.map(({path,bytes})=>({name:path.slice(7),byteSize:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),purpose:'9월 원본 디자인 마스터'}));
 const common=[...bundle.filter(f=>f.path.endsWith('.md')).map(f=>f.bytes.toString()),
  month+' 보건소식지. '+archiveBrief(m),'주제 순서 '+topics.join(' · '),
  '이번 호출은 아래 지정한 한 장만 제작한다. 첨부 마스터의 구성과 수달쌤을 유지하고 예시 문구와 월은 교체한다. 한글 제목과 본문, 삽화가 함께 있는 완성 이미지 한 장. 학교명, 페이지 번호, 확인되지 않은 기념일과 통계 제외.'].join('\n');
 const pages=FINISHED_PAGES.map((page,i)=>({
  page,master:files[Math.min(i,2)].name,
  instruction:i===0?'A4 세로. 여섯 주제를 모두 다루고 각 주제별 행동 수칙 네 가지.':
   i===1?'정사각 표지. 첫 네 주제 미리보기.':'정사각 내지. 큰 제목은 정확히 “'+topics[i-2]+'”. 행동 수칙 네 줄과 마무리 한 문장.',
  size:provider==='openai'?(i===0?'1024x1536':'1024x1024'):(i===0?'2:3':'1:1'),
 }));
 const url=provider==='openai'?'https://api.openai.com/v1/images/edits':'https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent';
 const envelope={url,body:JSON.stringify({model,common,pages,files})};
 async function send(fetcher:AiFetch,connection:NewsletterAiImageConnection,signal:AbortSignal,check:()=>void,decode:DecodePage){
  const output=[];
  let total=0;
  for(const {page,master,instruction,size} of pages){
   check();
   const bytes=masters.find(f=>f.path==='assets/'+master)!.bytes;
   const mimeType=master.endsWith('.png')?'image/png':'image/jpeg';
   const prompt=common+'\n'+instruction;
   let body;
   if(provider==='openai'){
    const form=new FormData();
    form.set('model',model);form.set('prompt',prompt);form.set('size',size);form.set('output_format','png');
    form.set('image',new Blob([new Uint8Array(bytes)],{type:mimeType}),master);
    body=form;
   }else{
    body={contents:[{role:'user',parts:[{text:prompt},{inlineData:{mimeType,data:bytes.toString('base64')}}]}],
     generationConfig:{responseModalities:['IMAGE'],imageConfig:{aspectRatio:size}}};
   }
   try{
    const timeout=AbortSignal.timeout(180_000);
    const result=extract(provider,await boundedJson(fetcher,url,connection,body,AbortSignal.any([signal,timeout])));
    check();
    if(!['image/png','image/jpeg','image/webp'].includes(result.mediaType)||result.base64.length>16*1024*1024)throw Error('format');
    const raw=Buffer.from(result.base64,'base64');
    if(!raw.length||raw.toString('base64')!==result.base64)throw Error('encoding');
    mediaInfo(raw,result.mediaType);
    const png=decode(page,raw);
    total+=png.length;
    if(png.length>12*1024*1024||total>32*1024*1024)throw Error('size');
    output.push({page,bytesBase64:png.toString('base64')});
   }catch(error){
    const reason=signal.aborted?'생성을 취소했습니다.':error instanceof AiError&&error.message===AI_ERROR.limit?'무료 할당량·크레딧 또는 요청 한도를 확인하세요.':
     error instanceof AiError&&error.message===AI_ERROR.auth?'API 키와 모델 권한을 확인하세요.':'모델 지원, 연결 또는 응답 이미지 형식을 확인하세요.';
    throw new ProductionError((output.length+1)+'번째 요청에서 중단했습니다. '+reason+' 자동 재시도하지 않습니다. 처리된 호출에는 비용이 발생할 수 있습니다. 기존 프로젝트는 유지됩니다.');
   }
  }
  return output;
 }
 return {envelope,files,send};
}
