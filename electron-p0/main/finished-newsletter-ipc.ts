import {finalizeCopy,type IssueCopy} from './newsletter-editorial.js';
import {ProductionError} from './newsletter-batch.js';
import {assertSender} from './policy.js';
import {FinishedNewsletterStore,FinishedConflict,validateSettings,validateTopics,exact,pageId,projectId} from './finished-newsletter.js';
import {issuePages,type IssueOptions} from '../finished-newsletter-protocol.js';
import type {FinishedRequest,FinishedResult,FinishedSelection} from '../finished-newsletter-protocol.js';
import type {IpcResult,NewsletterExportResult} from '../protocol.js';
import type {ExportFile} from './newsletter-export-storage.js';
import {collectProduction} from './newsletter-production.js';
type Ports={cancelGeneration?:()=>void;generate?:(month:string,model:string,guard:()=>void,options:IssueOptions & {editorial:IssueCopy})=>Promise<Extract<FinishedRequest,{action:'import'}>['files']>;prepare?:(month:string)=>Promise<string>;available?:()=>boolean;approve:(page:string)=>Promise<boolean>;save:(selection:FinishedSelection,files:ExportFile[],recheck:()=>Promise<void>)=>Promise<NewsletterExportResult>};
export function validateFinishedRequest(value:unknown):FinishedRequest{
 const base=exact(value,['action'],['singlePage','settings','topics','target','model','limitedBillingConfirmed','month','id','expected','files','page','revision','selection']);
 const fields:Record<string,string[]>={cancelGeneration:['id','expected'],generate:['id','expected','limitedBillingConfirmed','model'],prepare:['id','expected'],collect:['id','expected'],stop:['id','expected'],list:[],create:['month'],load:['id'],save:['id','expected'],import:['id','expected','files'],approve:['id','expected','page'],restore:['id','expected','page','revision'],view:['id','page','revision'],export:['id','expected','selection']};
 if(typeof base.action!=='string'||!Object.hasOwn(fields,base.action))throw Error('요청을 확인해 주세요.');
 const r=exact(value,['action',...fields[base.action]],base.action==='generate'?['topics','target','singlePage']:['create','save'].includes(base.action)?['settings']:[]);
 if(r.settings!==undefined)validateSettings(r.settings);
 if(r.action==='generate'){
  if(r.singlePage!==undefined){if(r.singlePage!==true)throw Error('페이지를 확인해 주세요.');pageId(r.target);}
  if(r.target!==undefined&&r.target!=='all'&&r.target!=='cards')pageId(r.target);
  if(r.topics!==undefined)validateTopics(r.topics);
 }
 if(r.action==='generate'&&(typeof r.model!=='string'||!/^[-a-z0-9.]{1,128}$/.test(r.model)))throw Error('이미지 모델을 선택하세요.');
 if(r.action==='generate'&&r.limitedBillingConfirmed!==true)throw Error('결제 설정 확인이 필요합니다.');
 if('id'in r)projectId(r.id);
 if('expected'in r&&(typeof r.expected!=='string'||!/^[a-f0-9]{64}$/.test(r.expected)))throw Error('저장 버전을 확인해 주세요.');
 if('page'in r)pageId(r.page);
 if('revision'in r&&(!Number.isInteger(r.revision)||Number(r.revision)<1||Number(r.revision)>256))throw Error('이전 버전을 확인해 주세요.');
 if('month'in r&&(typeof r.month!=='string'||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(r.month)))throw Error('제작 월을 확인해 주세요.');
 if('selection'in r&&!['a4-png','card-pngs','a4-pdf','cards-pdf'].includes(String(r.selection)))throw Error('출력 형식을 확인해 주세요.');
 if('files'in r){if(!Array.isArray(r.files)||r.files.length<1||r.files.length>8)throw Error('PNG 파일을 1~8개 선택해 주세요.');let total=0;for(const f of r.files){const v=exact(f,['page','bytesBase64']);pageId(v.page);if(typeof v.bytesBase64!=='string'||v.bytesBase64.length>16*1024*1024)throw Error('파일 크기를 확인해 주세요.');total+=v.bytesBase64.length;}if(total>Math.ceil(32*1024*1024/3)*4+32)throw Error('PNG 묶음은 32 MiB 이하여야 합니다.');}
 return value as FinishedRequest;
}
export function createFinishedHandler(contents:Parameters<typeof assertSender>[1],url:string,store:FinishedNewsletterStore,ports:Ports){
 let job:{folder:string;id:string;expected:string}|undefined;
 let generating:{id:string;expected:string}|undefined;
 let busy=false;
 return async(event:Parameters<typeof assertSender>[0],...args:unknown[]):Promise<IpcResult<FinishedResult>>=>{
  const guard=()=>assertSender(event,contents,url);
  try{guard();}catch{return {ok:false,error:{code:'FORBIDDEN',message:'허용되지 않은 창입니다.',retryable:false}};}
  let r:FinishedRequest;try{if(args.length!==1)throw Error('요청 수를 확인해 주세요.');r=validateFinishedRequest(args[0]);}catch(e){return {ok:false,error:{code:'INVALID_INPUT',message:e instanceof Error?e.message:'요청 형식을 확인해 주세요.',retryable:false}};}
  if(ports.available?.()===false)return {ok:false,error:{code:'CONFLICT',message:'종료 또는 업데이트를 준비하고 있습니다. 작업을 마친 뒤 다시 시도해 주세요.',retryable:true}};
  if(r.action==='cancelGeneration'){
   if(generating?.id===r.id&&generating.expected===r.expected)ports.cancelGeneration?.();
   return {ok:true,data:null};
  }
  if(busy)return {ok:false,error:{code:'CONFLICT',message:'저장·출력 작업이 진행 중입니다. 잠시 후 다시 시도해 주세요.',retryable:true}};
  busy=true;
  try{let data:FinishedResult;
   switch(r.action){
    case 'generate': {
     if(!ports.generate||job)throw new ProductionError('외부 작업 대기를 종료하고 AI 연결을 확인하세요.');
     const {project}=await store.load(r.id,r.expected);
     const topics=r.topics??project.settings?.topics;
     const saved=project.editorial;
     const editorial=saved&&(!topics||saved.items.every((t,i)=>t.title===topics[i]))?saved:finalizeCopy(project.month,topics);
     generating=r;
     const files=await ports.generate(project.month,r.model,guard,{target:r.target,topics,editorial}).finally(()=>{generating=undefined;});
     guard();
     const requested=issuePages(r.target);
     const received=new Set(files.map(f=>pageId(f.page)));
     if(files.length!==requested.length||requested.some(p=>!received.has(p)))throw new ProductionError('요청한 페이지가 모두 완성되지 않아 등록하지 않았습니다.');
     const format=r.singlePage?project.settings?.format??'all':r.target==='a4'||r.target==='cards'||r.target==='all'?r.target:project.settings?.format??'all';
     data=await store.import(r.id,r.expected,files,{topics:editorial.items.map(t=>t.title),format},editorial);
     break;
    }
    case 'prepare': {
     if(!ports.prepare||job)throw Error('준비 중');
     const {project}=await store.load(r.id,r.expected);
     const folder=await ports.prepare(project.month);
     job={folder,id:r.id,expected:r.expected};
     data=null;
     break;
    }
    case 'stop':
    case 'collect': {
     if(!job&&r.action==='stop'){data=null;break;}
     if(!job||job.id!==r.id||job.expected!==r.expected)throw new FinishedConflict();
     data=null;
     if(r.action==='stop'){job=undefined;break;}
     const files=await collectProduction(job.folder);
     if(files){guard();data=await store.import(r.id,r.expected,files);job=undefined;}
     break;
    }
    case'list':data=await store.list();break;
    case'create':data=await store.create(r.month,r.settings);break;
    case'load':data=await store.load(r.id);break;
    case'save':data=r.settings?await store.saveSettings(r.id,r.expected,r.settings):await store.load(r.id,r.expected);break;
    case'import':data=await store.import(r.id,r.expected,r.files);break;
    case'approve':data=await store.approve(r.id,r.expected,r.page,async()=>{const ok=await ports.approve(r.page);guard();return ok;});break;
    case'restore':data=await store.restore(r.id,r.expected,r.page,r.revision);break;
    case'view':data=await store.view(r.id,r.page,r.revision);break;
    case'export':data=await store.export(r.id,r.expected,r.selection,files=>ports.save(r.selection,files,async()=>{guard();})) as NewsletterExportResult;break;
   }
   guard();return {ok:true,data};
  }catch(e){return {ok:false,error:{code:e instanceof FinishedConflict?'CONFLICT':'STORAGE_ERROR',message:e instanceof ProductionError||e instanceof FinishedConflict?e.message:r.action==='generate'?'제작을 완료하지 못했습니다. AI 연결, 제작 자료, 프로젝트 버전을 확인하세요. 자동 재시도하지 않습니다.':'완성 이미지 작업을 마치지 못했습니다. PNG 형식·비율·원본 파일·현재 버전의 승인을 확인해 주세요. 기존 원본은 보존됩니다.',retryable:true}};}
  finally{busy=false;generating=undefined;}
 };
}
