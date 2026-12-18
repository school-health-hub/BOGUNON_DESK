import {createHash} from 'node:crypto';
import type {nativeImage} from 'electron';
import {FINISHED_PAGES,issuePages,type IssueOptions,type IssueProgress,type FinishedPage} from '../finished-newsletter-protocol.js';
import {getNewsletterModelCapability} from './newsletter-ai-capabilities.js';
import {archiveSummary} from '../newsletter-archive.js';
import {AI_ERROR,AiError,type AiFetch} from './ai-network.js';
import {boundedJson,extract,mediaInfo,type NewsletterAiImageConnection} from './newsletter-ai-image.js';
import {finalizeCopy,pageCopy,type IssueCopy} from './newsletter-editorial.js';
import {loadNewsletterBundle,loadIssueGuide} from './newsletter-production.js';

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
export async function buildIssue(root:string,month:string,provider:NewsletterAiImageConnection['provider'],model:string,options:IssueOptions & {editorial?:IssueCopy}={}){
 if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(month))throw Error('month');
 if(!getNewsletterModelCapability(provider,model).image.referenceInput)throw new ProductionError('지원하는 이미지 모델을 선택해 주세요.');
 const bundle=await loadNewsletterBundle(root),guide=await loadIssueGuide(root);
 const m=Number(month.slice(-2));
 const plan=options.editorial??finalizeCopy(month,options.topics);
 if(plan.month!==month||options.topics&&plan.items.some((item,i)=>item.title!==options.topics![i]))throw new ProductionError('저장된 원고와 제작 주제가 다릅니다.');
 const selected=issuePages(options.target);
 const masters=bundle.filter(f=>f.path.startsWith('assets/'));
 const character=guide.find(f=>f.path==='assets/otter-teacher.jpg')!;
 const common=[...bundle,...guide].filter(f=>f.path.endsWith('.md')).map(f=>f.bytes.toString()).concat(archiveSummary(m),JSON.stringify(plan.items)).join(' ');
 const pages=FINISHED_PAGES.map((page,i)=>{
  const master=masters[Math.min(i,2)].path.slice(7);
  const size=provider==='openai'?(i===0?'1056x1488':'1024x1024'):(i===0?'2:3':'1:1');
  const instruction='Synthetic page '+JSON.stringify(pageCopy(plan,i));
  return {page,master,character:character.path.slice(7),size,instruction};
 }).filter(item=>selected.includes(item.page));
 const assets=[...masters.filter(f=>pages.some(p=>p.master===f.path.slice(7))),character];
 const files=assets.map(({path,bytes})=>({name:path.slice(7),byteSize:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),purpose:path===character.path?'수달쌤 캐릭터 원본':'9월 원본 디자인 마스터'}));
 const url=provider==='openai'?'https://api.openai.com/v1/images/edits':'https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent';
 const envelope={url,body:JSON.stringify({model,common,pages,files})};
 function requestFor(page:FinishedPage){
  const item=pages.find(p=>p.page===page);
  if(!item)throw Error('선택하지 않은 페이지입니다.');
  const inputs=[item.master,item.character].map(name=>{
   const bytes=assets.find(f=>f.path==='assets/'+name)!.bytes;
   return {name,bytes,mimeType:name.endsWith('.png')?'image/png':'image/jpeg'};
  });
  const prompt=common+'\n'+item.instruction;
  if(provider==='openai'){
   const form=new FormData();
   form.set('model',model);form.set('prompt',prompt);form.set('size',item.size);form.set('output_format','png');form.set('quality','high');form.set('n','1');
   for(const {name,bytes,mimeType} of inputs)form.append('image[]',new Blob([new Uint8Array(bytes)],{type:mimeType}),name);
   return form;
  }
  return {contents:[{role:'user',parts:[{text:prompt},...inputs.map(({mimeType,bytes})=>({inlineData:{mimeType,data:bytes.toString('base64')}}))]}],
   generationConfig:{responseModalities:['IMAGE'],imageConfig:{aspectRatio:item.size}}};
 }
 async function send(fetcher:AiFetch,connection:NewsletterAiImageConnection,signal:AbortSignal,check:()=>void,decode:DecodePage,progress?:(event:IssueProgress)=>void){
  const output=[];
  let total=0;
  for(const {page} of pages){
   check();
   const body=requestFor(page);
   progress?.({page,phase:'generating'});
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
    progress?.({page,phase:'generated'});
   }catch(error){
    progress?.({page,phase:'stopped'});
    const reason=signal.aborted?'생성을 취소했습니다.':error instanceof AiError&&error.message===AI_ERROR.limit?'무료 할당량·크레딧 또는 요청 한도를 확인하세요.':
     error instanceof AiError&&error.message===AI_ERROR.auth?'AI 연결과 사용 권한을 확인하세요.':'모델 지원, 연결 또는 응답 이미지 형식을 확인하세요.';
    throw new ProductionError((output.length+1)+'번째 요청에서 중단했습니다. '+reason+' 자동 재시도하지 않습니다. 처리된 호출에는 비용이 발생할 수 있습니다. 기존 프로젝트는 유지됩니다.');
   }
  }
  return output;
 }
 return {envelope,files,send,count:pages.length,requestFor};
}
