import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {createImageImportHandlers} from './purchase-image-ipc.js';
import {imageDimensions} from './purchase-image-files.js';
import {previewRegion} from './purchase-image-preview.js';
import {assertSender} from './policy.js';
import type {ImageBox,ImageSelection} from '../purchase-image-protocol.js';
import type {IpcResult,OfficialImageRequest,OfficialImagePreview} from '../protocol.js';
type BaseDeps=Parameters<typeof createImageImportHandlers>[2];
type Event=Parameters<typeof assertSender>[0];
/** Dedicated session; reuses validated purchase input/OCR, never purchase AI or network. */
export function createOfficialImageHandlers(contents:Parameters<typeof assertSender>[1],url:string,deps:BaseDeps&{
 clipboard:()=>Promise<Buffer|undefined>;redact:(bytes:Buffer,boxes:readonly ImageBox[])=>Buffer;
 display:(png:Buffer)=>string;
}){
 let session:ReturnType<typeof createImageImportHandlers>|undefined,selection:ImageSelection|undefined;
 let generation=0,busy=false,controller:AbortController|undefined;
 let prepared:{revision:string;pages:{id:string;png:Buffer;dataUrl:string;sha256:string}[]}|undefined;
 const jobs=new Set<Promise<unknown>>();
 const wipe=()=>{prepared?.pages.forEach(p=>p.png.fill(0));prepared=undefined;};
 const retire=(old:ReturnType<typeof createImageImportHandlers>|undefined)=>{if(!old)return;old.dispose();const job=old.flush().catch(()=>{});jobs.add(job);void job.finally(()=>jobs.delete(job));};
 const dispose=()=>{generation++;controller?.abort();const old=session;session=undefined;selection=undefined;retire(old);if(!busy)wipe();};
 const fail=(forbidden=false):IpcResult<never>=>({ok:false,error:{code:forbidden?'FORBIDDEN':'INVALID_INPUT',message:forbidden?'공문 이미지 호출을 허용하지 않습니다.':'공문 이미지 형식·크기·순서·가림 상태를 확인해 주세요. 입력은 유지됩니다.',retryable:!forbidden}});
 const authorized=(event:Event)=>{try{assertSender(event,contents,url);return true;}catch{return false;}};
 const guard=<T>(count:number,fn:(event:Event,input:unknown,gen:number)=>Promise<T>)=>(event:Event,...args:unknown[]):Promise<IpcResult<T>>=>{
  if(!authorized(event))return Promise.resolve(fail(true));
  if(args.length!==count||busy)return Promise.resolve(fail());
  busy=true;const gen=generation;
  const work=(async()=>{try{const data=await fn(event,args[0],gen);if(gen!==generation||!authorized(event))return {ok:false,error:{code:'INVALID_INPUT',message:'공문 이미지 처리를 취소했습니다. 기존 입력을 유지합니다.',retryable:true}} as IpcResult<T>;return {ok:true,data} as IpcResult<T>;}catch{return fail();}finally{busy=false;if(!selection)wipe();}})();
  jobs.add(work);void work.finally(()=>jobs.delete(work));return work;
 };
 const pick=(clipboard:boolean)=>guard(0,async(event,_input,gen)=>{
  let temporary:string|undefined;
  const candidate=createImageImportHandlers(contents,url,{...deps,select:async()=>{
   if(!clipboard)return deps.select();
   const png=await deps.clipboard();if(!png)return undefined;imageDimensions(png);
   temporary=await mkdtemp(join(deps.tempRoot,'bogunon-official-clipboard-'));
   const path=join(temporary,'clipboard.png');await writeFile(path,png,{flag:'wx',mode:0o600});return [path];
  }});
  try{const r=await candidate.pick(event);if(!r.ok)throw Error('Invalid selection');
   if(gen!==generation||!r.data){candidate.dispose();await candidate.flush();return null;}
   if(gen!==generation)throw Error('Stale selection');const old=session;wipe();session=candidate;selection=r.data;retire(old);return r.data;
  }catch{candidate.dispose();await candidate.flush();throw Error('Invalid image');}
  finally{if(temporary)await rm(temporary,{recursive:true,force:true});}
 });
 const validate=(input:unknown):OfficialImageRequest=>{
  const r=input as OfficialImageRequest;
  if(!r||Object.keys(r).sort().join(',')!=='pages,token'||r.token!==selection?.token||!Array.isArray(r.pages)||!r.pages.length||r.pages.length>10)throw Error('Invalid request');
  const seen=new Set<string>();
  for(const p of r.pages){const source=selection?.sources.find(s=>s.id===p.id);if(!source||seen.has(p.id)||Object.keys(p).sort().join(',')!=='boxes,id'||!Array.isArray(p.boxes)||p.boxes.length>24)throw Error('Invalid page');seen.add(p.id);p.boxes.forEach((box:unknown)=>previewRegion(box,source.width,source.height));}
  return r;
 };
 const prepare=guard(1,async(_event,input,gen):Promise<OfficialImagePreview>=>{
  const r=validate(input);const pages:NonNullable<typeof prepared>['pages']=[];let bytes=0;
  try{for(const page of r.pages){
   const source=await session!.readSource(r.token,page.id);if(gen!==generation)throw Error('Stale');
   // Always rasterize a COPY; OCR receives this PNG, never the original path/bytes.
   const png=deps.redact(source.bytes,page.boxes);bytes+=png.length;if(!png.length||png.length>48*1024*1024||bytes>100*1024*1024)throw Error('Size');
   const dataUrl=deps.display(png);if(!/^data:image\/png;base64,/.test(dataUrl)||dataUrl.length>4*1024*1024)throw Error('Preview');
   pages.push({id:page.id,png,dataUrl,sha256:createHash('sha256').update(png).digest('hex')});
  }
  if(gen!==generation)throw Error('Stale');wipe();prepared={revision:randomUUID(),pages};
  return {revision:prepared.revision,pages:pages.map(({id,dataUrl,sha256})=>({id,dataUrl,sha256}))};
  }catch{pages.forEach(p=>p.png.fill(0));throw Error('Invalid preparation');}
 });
 const analyze=guard(1,async(_event,input,gen)=>{
  const r=input as {revision:string};if(!r||Object.keys(r).join(',')!=='revision'||!prepared||r.revision!==prepared.revision)throw Error('Invalid prepared revision');
  const snapshot=prepared;controller=new AbortController();const signal=controller.signal;
  const timer=setTimeout(()=>controller?.abort(),240000);let root:string|undefined;
  try{await deps.ready();if(gen!==generation||signal.aborted)throw Error('Cancelled');
   root=await mkdtemp(join(deps.tempRoot,'bogunon-official-ocr-'));const texts:string[]=[];
   for(const [index,page] of snapshot.pages.entries()){
    if(gen!==generation||signal.aborted)throw Error('Cancelled');const path=join(root,index+'.png');
    await writeFile(path,page.png,{flag:'wx',mode:0o600});
    const lines=await deps.recognize(path,signal,{rotation:0,enhance:false,layout:'block'});
    if(gen!==generation||signal.aborted)throw Error('Cancelled');
    const text=lines.map(l=>l.text).join('\n');if(!text.trim())throw Error('Unreadable page');
    texts.push('[이미지 '+(index+1)+']\n'+text);
   }
   const text=texts.join('\n\n');if(text.length>50000)throw Error('Text limit');return {text,revision:snapshot.revision};
  }finally{clearTimeout(timer);controller=undefined;if(root)await rm(root,{recursive:true,force:true});}
 });
 return {pick:pick(false),paste:pick(true),prepare,analyze,
  cancel:async(event:Event,...args:unknown[]):Promise<IpcResult<null>>=>{if(!authorized(event))return fail(true);if(args.length)return fail();generation++;controller?.abort();return {ok:true,data:null};},
  clear:async(event:Event,...args:unknown[]):Promise<IpcResult<null>>=>{if(!authorized(event))return fail(true);if(args.length)return fail();dispose();return {ok:true,data:null};},
  dispose,flush:async()=>{while(jobs.size)await Promise.allSettled([...jobs]);await session?.flush();if(!selection)wipe();},
 };
}
