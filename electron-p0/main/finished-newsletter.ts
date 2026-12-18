import {createHash,randomUUID} from 'node:crypto';
import {lstat,mkdir,readFile,readdir,writeFile,rename,unlink} from 'node:fs/promises';
import {join,dirname,parse} from 'node:path';
import {PDFDocument} from 'pdf-lib';
import {SettingsStore} from './settings.js';
import {FINISHED_PAGES,type IssueCopy,type IssueSettings,type FinishedPage,type FinishedProject,type FinishedVersion,type FinishedSnapshot,type FinishedSelection} from '../finished-newsletter-protocol.js';
import type {ExportFile} from './newsletter-export-storage.js';
const MAX_FILE=12*1024*1024,MAX_ACTIVE=32*1024*1024;
const hash=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
const ID=/^finished-[a-f0-9-]{36}$/,SHA=/^[a-f0-9]{64}$/;
export function exact(value:unknown,required:readonly string[],optional:readonly string[]=[]):Record<string,unknown>{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('요청 형식을 확인해 주세요.');
 const v=value as Record<string,unknown>;
 if(required.some(k=>!Object.hasOwn(v,k))||Object.keys(v).some(k=>!required.includes(k)&&!optional.includes(k)))throw Error('요청 항목을 확인해 주세요.');
 return v;
}
export const pageId=(p:unknown):FinishedPage=>{if(!FINISHED_PAGES.includes(p as FinishedPage))throw Error('페이지를 확인해 주세요.');return p as FinishedPage;};
export const projectId=(id:unknown):string=>{if(typeof id!=='string'||!ID.test(id))throw Error('프로젝트를 확인해 주세요.');return id;};
const integer=(v:unknown,min=1,max=100000):number=>{if(typeof v!=='number'||!Number.isInteger(v)||v<min||v>max)throw Error('저장 정보를 확인해 주세요.');return v;};
const timestamp=(v:unknown):string=>{if(typeof v!=='string'||!Number.isFinite(Date.parse(v)))throw Error('저장 시각을 확인해 주세요.');return v;};
export function validateTopics(value:unknown){
 if(!Array.isArray(value)||value.length!==6||Array.from(value).some(t=>typeof t!=='string'||!t.trim()||t.length>48||/[\x00-\x1f]/.test(t)))throw Error('주제 여섯 개를 확인하세요.');
}
export function validateSettings(value:unknown){
 const setting=exact(value,['topics','format']);
 validateTopics(setting.topics);
 if(setting.format!=='all'&&setting.format!=='cards'&&setting.format!=='a4')throw Error('제작 유형을 확인하세요.');
}
function validate(value:unknown):FinishedProject{
 const p=exact(value,['kind','id','month','revision','pages'],['settings','editorial']);
 if(p.editorial!==undefined){
  const plan=exact(p.editorial,['month','theme','season','items']);
  const line=(x:unknown)=>typeof x==='string'&&x.length>0&&x.length<=200&&!/[\x00-\x1f]/.test(x);
  if(plan.month!==p.month||!line(plan.theme)||!line(plan.season)||!Array.isArray(plan.items)||plan.items.length!==6)throw Error('월별 원고를 확인하세요.');
  validateTopics(plan.items.map(raw=>{
   const item=exact(raw,['title','lead','actions','close','scene']);
   if(![item.lead,item.close,item.scene].every(line)||!Array.isArray(item.actions)||item.actions.length!==4||!item.actions.every(line))throw Error('교육 원고를 확인하세요.');
   return item.title;
  }));
 }
 if(p.settings!==undefined)validateSettings(p.settings);
 if(p.kind!=='finished-images-v1'||typeof p.month!=='string'||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(p.month))throw Error('완성 이미지 프로젝트 형식을 확인해 주세요.');
 projectId(p.id);integer(p.revision);const pages=exact(p.pages,FINISHED_PAGES);
 for(const id of FINISHED_PAGES){const versions=pages[id];if(!Array.isArray(versions)||versions.length>256)throw Error('페이지 이력을 확인해 주세요.');versions.forEach((raw,i)=>{const v=exact(raw,['revision','sha256','bytes','width','height','createdAt'],['approvedAt','restoredFrom']);if(v.revision!==i+1||typeof v.sha256!=='string'||!SHA.test(v.sha256))throw Error('페이지 원장을 확인해 주세요.');integer(v.bytes,1,MAX_FILE);integer(v.width,64,8192);integer(v.height,64,8192);timestamp(v.createdAt);if(v.approvedAt!==undefined)timestamp(v.approvedAt);if(v.restoredFrom!==undefined)integer(v.restoredFrom,1,i);});}
 return structuredClone(value) as FinishedProject;
}
const CRC=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let n=0;n<8;n++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function staticPng(bytes:Buffer){
 let at=8,first=true,idat=false,ended=false;
 while(at<bytes.length){
  if(at+12>bytes.length)throw Error('PNG 청크가 손상됐습니다.');const length=bytes.readUInt32BE(at),end=at+12+length;
  if(end>bytes.length)throw Error('PNG 청크 크기가 잘못됐습니다.');const type=bytes.toString('ascii',at+4,at+8);
  if(first&&(type!=='IHDR'||length!==13))throw Error('PNG 헤더가 손상됐습니다.');if(!first&&type==='IHDR')throw Error('중복 PNG 헤더입니다.');
  if(['acTL','fcTL','fdAT'].includes(type))throw Error('움직이는 PNG 대신 정지된 완성 PNG를 선택해 주세요.');
  let crc=0xffffffff;for(let i=at+4;i<end-4;i++)crc=CRC[(crc^bytes[i])&255]^(crc>>>8);
  if(((crc^0xffffffff)>>>0)!==bytes.readUInt32BE(end-4))throw Error('PNG 무결성 검증에 실패했습니다.');
  if(type==='IDAT')idat=true;
  if(type==='IEND'){if(length!==0||end!==bytes.length)throw Error('PNG 종료 정보가 잘못됐습니다.');ended=true;}
  first=false;at=end;
 }
 if(!idat||!ended)throw Error('완성된 PNG 데이터가 아닙니다.');
}
export class FinishedConflict extends Error{constructor(){super('프로젝트가 변경됐습니다. 다시 불러온 뒤 확인해 주세요.');}}
export type PngInspector=(bytes:Buffer)=>Promise<{width:number;height:number}>;
export class FinishedNewsletterStore{
 private queue:Promise<unknown>=Promise.resolve();
 private active=0;
 get pending(){return this.active>0;}
 flush(){return this.queue;}
 constructor(private readonly root:string,private readonly inspect:PngInspector){}
 private run<T>(fn:()=>Promise<T>):Promise<T>{this.active++;const op=this.queue.then(fn).finally(()=>{this.active--;});this.queue=op.catch(()=>{});return op;}
 private async safe(path:string){let at=path;while(at!==parse(at).root){try{const info=await lstat(at);if(info.isSymbolicLink()||!info.isDirectory())throw Error('안전한 프로젝트 경로가 아닙니다.');}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}at=dirname(at);}}
 private dir(id:string){return join(this.root,projectId(id));}
 private async file(id:string){const dir=this.dir(id);await this.safe(dir);try{const s=await lstat(join(dir,'project.json'));if(s.isSymbolicLink()||!s.isFile()||s.nlink!==1||s.size>2*1024*1024)throw Error('프로젝트 원본 파일을 확인해 주세요.');}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}return new SettingsStore<FinishedProject>(dir,'project.json',validate,2*1024*1024);}
 private async read(id:string,expected?:string){const p=await(await this.file(id)).read();if(!p||p.id!==id)throw Error('저장된 프로젝트를 찾을 수 없습니다.');if(expected!==undefined&&(!SHA.test(expected)||hash(JSON.stringify(p))!==expected))throw new FinishedConflict();return p;}
 private async png(bytes:Buffer,page:FinishedPage){
  if(bytes.length<24||bytes.length>MAX_FILE||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('12 MiB 이하의 PNG 원본을 선택해 주세요.');
  staticPng(bytes);
  const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
  if(w<64||h<64||w>8192||h>8192||w*h>33_554_432)throw Error('이미지 해상도는 한 변 64~8192px, 전체 33MP 이하여야 합니다.');
  const size=await this.inspect(bytes);if(size.width!==w||size.height!==h)throw Error('PNG를 정상적으로 읽을 수 없습니다.');
  const target=page==='a4'?1/Math.SQRT2:1;
  if(Math.abs(w/h/target-1)>0.02)throw Error(page==='a4'?'A4 세로 비율의 이미지가 필요합니다. 자동으로 자르지 않습니다.':'정사각형 카드 이미지가 필요합니다. 자동으로 자르지 않습니다.');
  return {width:w,height:h};
 }
 private async bytes(id:string,v:FinishedVersion,page:FinishedPage){const folder=join(this.dir(id),'images');await this.safe(folder);const path=join(folder,`${v.sha256}.png`);const s=await lstat(path);if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.size!==v.bytes||s.size>MAX_FILE)throw Error('이미지 원본 파일을 확인해 주세요.');const b=await readFile(path);if(hash(b)!==v.sha256)throw Error('이미지 원본 SHA-256이 다릅니다.');const size=await this.png(b,page);if(size.width!==v.width||size.height!==v.height)throw Error('이미지 크기가 원장과 다릅니다.');return b;}
 private async snapshot(p:FinishedProject):Promise<FinishedSnapshot>{const images:Partial<Record<FinishedPage,string>>={};let total=0;for(const page of FINISHED_PAGES){const v=p.pages[page].at(-1);if(v){total+=v.bytes;if(total>MAX_ACTIVE)throw Error('현재 이미지 묶음은 32 MiB 이하여야 합니다.');images[page]=(await this.bytes(p.id,v,page)).toString('base64');}}return {project:p,head:hash(JSON.stringify(p)),images};}
 private async commit(p:FinishedProject,expected?:string){const snapshot=await this.snapshot(p);if(expected!==undefined)await this.read(p.id,expected);await(await this.file(p.id)).write(p);return snapshot;}
 list(){return this.run(async()=>{await this.safe(this.root);let entries;try{entries=await readdir(this.root,{withFileTypes:true});}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e;}const rows=[];for(const e of entries){if(e.isDirectory()&&!e.isSymbolicLink()&&ID.test(e.name)){const p=await this.read(e.name);rows.push({id:p.id,month:p.month});}}return rows;});}
 create(month:string,settings?:IssueSettings){return this.run(async()=>{const p=validate({kind:'finished-images-v1',id:`finished-${randomUUID()}`,month,...(settings?{settings}:{}),revision:1,pages:Object.fromEntries(FINISHED_PAGES.map(id=>[id,[]]))});return this.commit(p);});}
 load(id:string,expected?:string){return this.run(async()=>this.snapshot(await this.read(id,expected)));}
 saveSettings(id:string,expected:string,settings:IssueSettings){return this.run(async()=>{
  const previous=await this.read(id,expected);
  validateSettings(settings);
  return this.commit({...previous,settings,revision:previous.revision+1},expected);
 });}
 import(id:string,expected:string,files:readonly {page:FinishedPage;bytesBase64:string}[],settings?:IssueSettings,editorial?:IssueCopy){return this.run(async()=>{
  const p=await this.read(id,expected);if(settings)validateSettings(settings);if(!Array.isArray(files)||!files.length||files.length>8)throw Error('한 번에 1~8개 이미지를 등록해 주세요.');
  const seen=new Set<string>(),prepared=[];let incoming=0;
  for(const raw of files){const f=exact(raw,['page','bytesBase64']),page=pageId(f.page);if(seen.has(page))throw Error('같은 페이지가 중복 선택됐습니다.');seen.add(page);if(typeof f.bytesBase64!=='string'||f.bytesBase64.length>16*1024*1024||!f.bytesBase64.length)throw Error('이미지 크기를 확인해 주세요.');const b=Buffer.from(f.bytesBase64,'base64');incoming+=b.length;if(incoming>MAX_ACTIVE||b.toString('base64')!==f.bytesBase64)throw Error('PNG 묶음 크기와 인코딩을 확인해 주세요.');prepared.push({page,b,size:await this.png(b,page)});}
  const pages={...p.pages};for(const f of prepared){const old=pages[f.page];if(old.length>=256)throw Error('이력 한도에 도달했습니다. 기존 원본은 보존했습니다.');pages[f.page]=[...old,{revision:old.length+1,sha256:hash(f.b),bytes:f.b.length,...f.size,createdAt:new Date().toISOString()}];}
  if(FINISHED_PAGES.reduce((sum,page)=>sum+(pages[page].at(-1)?.bytes??0),0)>MAX_ACTIVE)throw Error('현재 이미지 묶음은 32 MiB 이하여야 합니다.');
  const folder=join(this.dir(id),'images');await this.safe(folder);await mkdir(folder,{recursive:true,mode:0o700});
  for(const f of prepared){const v=pages[f.page].at(-1)!;const target=join(folder,`${v.sha256}.png`);let exists=false;try{await lstat(target);exists=true;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}if(exists){await this.bytes(id,v,f.page);continue;}const temp=join(folder,`${randomUUID()}.tmp`);try{await writeFile(temp,f.b,{flag:'wx',mode:0o600});await rename(temp,target);}finally{await unlink(temp).catch(()=>{});}}
  return this.commit({...p,...(editorial?{editorial}:{}),...(settings?{settings}:{}),revision:p.revision+1,pages},expected);
 });}
 approve(id:string,expected:string,page:FinishedPage,confirm:()=>Promise<boolean>){return this.run(async()=>{const p=await this.read(id,expected),current=p.pages[page].at(-1);if(!current)throw Error('이미지를 먼저 등록해 주세요.');await this.bytes(id,current,page);if(!await confirm())return this.snapshot(p);await this.read(id,expected);const pages={...p.pages,[page]:p.pages[page].map(v=>v.revision===current.revision?{...v,approvedAt:new Date().toISOString()}:v)};return this.commit({...p,revision:p.revision+1,pages},expected);});}
 restore(id:string,expected:string,page:FinishedPage,revision:number){return this.run(async()=>{const p=await this.read(id,expected),old=p.pages[page].find(v=>v.revision===revision);if(!old||p.pages[page].length>=256)throw Error('복원할 버전을 확인해 주세요.');await this.bytes(id,old,page);const {approvedAt:_,...unapproved}=old;const pages={...p.pages,[page]:[...p.pages[page],{...unapproved,revision:p.pages[page].length+1,createdAt:new Date().toISOString(),restoredFrom:revision}]};return this.commit({...p,revision:p.revision+1,pages},expected);});}
 view(id:string,page:FinishedPage,revision:number){return this.run(async()=>{const p=await this.read(id),v=p.pages[page].find(v=>v.revision===revision);if(!v)throw Error('이미지 버전을 확인해 주세요.');return {bytesBase64:(await this.bytes(id,v,page)).toString('base64')};});}
 export(id:string,expected:string,selection:FinishedSelection,write:(files:ExportFile[])=>Promise<unknown>){return this.run(async()=>{
  const p=await this.read(id,expected),roles:readonly FinishedPage[]=selection.startsWith('a4')?['a4']:FINISHED_PAGES.slice(1),files:ExportFile[]=[];
  for(const page of roles){const v=p.pages[page].at(-1);if(!v?.approvedAt)throw Error('현재 버전의 모든 출력 대상 페이지를 먼저 승인해 주세요.');files.push({fileName:page==='a4'?'newsletter-a4.png':page==='cover'?'01-card-cover.png':`${String(Number(page.slice(6))+1).padStart(2,'0')}-card-${page}.png`,bytes:await this.bytes(id,v,page)});}
  if(selection.endsWith('pdf')){const pdf=await PDFDocument.create();for(const f of files){const image=await pdf.embedPng(f.bytes),a4=selection==='a4-pdf',size:[number,number]=a4?[595.275590551,841.88976378]:[432,432],page=pdf.addPage(size);const scale=Math.min(size[0]/image.width,size[1]/image.height),width=image.width*scale,height=image.height*scale;page.drawImage(image,{x:(size[0]-width)/2,y:(size[1]-height)/2,width,height});}files.splice(0,files.length,{fileName:selection==='a4-pdf'?'newsletter-a4.pdf':'newsletter-cards.pdf',bytes:Buffer.from(await pdf.save())});}
  await this.read(id,expected);return write(files);
 });}
}
