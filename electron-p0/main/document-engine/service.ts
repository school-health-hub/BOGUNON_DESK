import {checkExternalDocument} from './external.js';
import {localDraft,type InternalDocuments} from './installed.js';
import {randomUUID} from 'node:crypto';
import {link,lstat,mkdir,mkdtemp,readdir,rm,writeFile} from 'node:fs/promises';
import {basename,dirname,extname,join,parse,resolve} from 'node:path';
import {approval,sameNode,snapshotFile,type DirectoryIdentity,type FileIdentity} from './file-snapshot.js';
import type {DocumentCapabilities,DocumentCreateHwpxInput,DocumentEditHwpxInput,DocumentErrorCode,DocumentFileInfo,DocumentJobResponse,DocumentJobStatus,DocumentOperation,DocumentReadInput} from '../../document-engine-protocol.js';
import {DocumentPathError,DocumentPathPolicy,rejectLinks} from './path-policy.js';
import {createInput,editInput,readInput} from './contracts.js';
import {DOCUMENT_ENGINE_SOURCE,DOCUMENT_ENGINE_VERSION,verifyDocumentEngine} from './manifest.js';
import {runDocumentEngine,type EngineProcessOptions} from './process.js';
import {verifySafeHwpxArchive} from './zip-policy.js';


const LIMITS=Object.freeze({concurrency:1 as const,timeoutMs:30_000,maxInputBytes:25*1024*1024,maxTextBytes:2*1024*1024,maxOutputBytes:25*1024*1024});
const LIMITATIONS=Object.freeze(['HWP는 읽기 전용입니다.','HWPX만 생성·사본 편집할 수 있습니다.','PDF·DOCX·XLSX·PPTX·AI·네트워크 명령은 지원하지 않습니다.']);

type Run=(options:EngineProcessOptions)=>ReturnType<typeof runDocumentEngine>;
const INTERNAL_OWNER=Symbol('document-engine-internal-owner'),RESULT_TTL_MS=60_000;
type Owner=object|typeof INTERNAL_OWNER;
type Entry={response:DocumentJobResponse;owner:Owner;controller?:AbortController;expiresAt?:number;expiry?:NodeJS.Timeout};
const code=(error:unknown):DocumentErrorCode=>{
 const message=error instanceof Error?error.message:'';
 if(['CANCELLED','TIMEOUT','RESOURCE_LIMIT','TERMINATION_FAILED','ENGINE_MISSING','ENGINE_CORRUPT','ENGINE_UNAVAILABLE'].includes(message))return message as DocumentErrorCode;
 if(error instanceof DocumentPathError)return message==='output exists'?'OUTPUT_EXISTS':'PATH_FORBIDDEN';
 if(message==='FILE_TOO_LARGE'||message==='CORRUPT_DOCUMENT'||message==='OUTPUT_INVALID')return message;
 return 'OUTPUT_INVALID';
};

export class DocumentProcessingService{
 private readonly jobs=new Map<string,Entry>();private readonly revokedOwners=new WeakSet<object>();private readonly tempDirs=new Map<string,DirectoryIdentity>();private quarantined=false;private unavailable=false;private active:string|null=null;private publishing:string|null=null;private disposed=false;
 private readonly policy:DocumentPathPolicy;
 constructor(private readonly options:Readonly<{runtimePath:string;resourcesRoot:string;allowedRoots:readonly string[];tempRoot:string;internal?:InternalDocuments;run?:Run}>){this.policy=new DocumentPathPolicy(options.allowedRoots);}
 private prune(){const now=Date.now();for(const [id,entry] of this.jobs)if(id!==this.active&&entry.expiresAt!==undefined&&entry.expiresAt<=now)this.jobs.delete(id);while(this.jobs.size>128){const removable=[...this.jobs].find(([id])=>id!==this.active);if(!removable)break;this.jobs.delete(removable[0]);}}
 private remember<T>(response:DocumentJobResponse<T>,controller?:AbortController,owner:Owner=INTERNAL_OWNER):DocumentJobResponse<T>{if(typeof owner==='object'&&this.revokedOwners.has(owner))return response;const previous=this.jobs.get(response.jobId);if(previous?.expiry)clearTimeout(previous.expiry);const expiresAt=response.status==='running'?undefined:Date.now()+RESULT_TTL_MS,entry:Entry={response,controller:controller??previous?.controller,owner:previous?.owner??owner,...(expiresAt===undefined?{}:{expiresAt})};if(expiresAt!==undefined){entry.expiry=setTimeout(()=>{const current=this.jobs.get(response.jobId);if(current?.expiresAt===expiresAt)this.jobs.delete(response.jobId);},RESULT_TTL_MS);entry.expiry.unref?.();}this.jobs.set(response.jobId,entry);this.prune();return response;}
 private response<T>(jobId:string,operation:DocumentOperation,status:DocumentJobStatus,output?:T,errorCode?:DocumentErrorCode,hashes:Readonly<{original?:string;result?:string}>={}):DocumentJobResponse<T>{return Object.freeze({jobId,operation,success:status==='succeeded',status,...(output===undefined?{}:{output}),...(hashes.original?{originalSha256:hashes.original}:{}),...(hashes.result?{resultSha256:hashes.result}:{}),...(errorCode?{errorCode}:{}),warnings:[],limitations:LIMITATIONS});}
 private async engine(){if(this.disposed||this.quarantined||this.unavailable)throw Error('ENGINE_UNAVAILABLE');await this.policy.ready();const verified=await verifyDocumentEngine(this.options.resourcesRoot);if(this.disposed||this.quarantined||this.unavailable)throw Error('ENGINE_UNAVAILABLE');return verified;}
 private async run(args:readonly string[],roots:readonly string[],signal:AbortSignal,maxStdoutBytes=LIMITS.maxTextBytes){
  await this.engine();const execute=this.options.run??runDocumentEngine;try{return await execute({runtime:this.options.runtimePath,args:[join(this.options.resourcesRoot,'cli','genoffice.cjs'),...args],allowedRoots:roots,timeoutMs:LIMITS.timeoutMs,maxStdoutBytes,maxStderrBytes:16*1024,signal,resourcesRoot:this.options.resourcesRoot});}
  catch(error){
   if(code(error)==='TERMINATION_FAILED')this.quarantined=true;
   if(!(error instanceof Error)||!['TERMINATION_FAILED','TIMEOUT','RESOURCE_LIMIT','CANCELLED'].includes(error.message)){
    this.unavailable=true;
    throw Error('ENGINE_UNAVAILABLE');
   }
   throw error;
  }
 }
 async getCapabilities(owner:Owner=INTERNAL_OWNER):Promise<DocumentJobResponse<DocumentCapabilities>>{
  const jobId=randomUUID();try{const verified=await this.engine();return this.remember(this.response(jobId,'capabilities','succeeded',Object.freeze({available:true,engineVersion:verified.manifest.version,sourceSha:verified.manifest.sourceSha,operations:{readHwp:true,readHwpx:true,createHwpx:true,editHwpxCopy:true},limits:LIMITS,limitations:this.options.internal?[...LIMITATIONS,'문서 폴더의 신뢰된 비민감 외부 문서(6MiB 이하)는 읽기 전용입니다.']:LIMITATIONS})),undefined,owner);}
  catch(error){const errorCode=code(error);return this.remember(this.response(jobId,'capabilities','unavailable',Object.freeze({available:false,engineVersion:DOCUMENT_ENGINE_VERSION,sourceSha:DOCUMENT_ENGINE_SOURCE,operations:{readHwp:false,readHwpx:false,createHwpx:false,editHwpxCopy:false},limits:LIMITS,limitations:this.options.internal?[...LIMITATIONS,'문서 폴더의 신뢰된 비민감 외부 문서(6MiB 이하)는 읽기 전용입니다.']:LIMITATIONS}),errorCode),undefined,owner);}
 }
 private start<T>(operation:Exclude<DocumentOperation,'capabilities'>,work:(jobId:string,signal:AbortSignal)=>Promise<{output:T;original?:string;result?:string}>,owner:Owner):DocumentJobResponse<T>{
  const jobId=randomUUID();if(this.disposed||this.quarantined||this.unavailable||(typeof owner==='object'&&this.revokedOwners.has(owner)))return this.remember(this.response(jobId,operation,'unavailable',undefined,'ENGINE_UNAVAILABLE'),undefined,owner);
  if(this.active)return this.remember(this.response(jobId,operation,'failed',undefined,'BUSY'),undefined,owner);
  const controller=new AbortController();let deadline=false;const timer=setTimeout(()=>{deadline=true;controller.abort();},LIMITS.timeoutMs);timer.unref?.();this.active=jobId;const accepted=this.remember<T>(this.response(jobId,operation,'running'),controller,owner);
  void (async()=>{try{await this.engine();const result=await work(jobId,controller.signal);if(controller.signal.aborted&&operation==='read-document')throw Error('CANCELLED');this.remember(this.response(jobId,operation,'succeeded',result.output,undefined,{original:result.original,result:result.result}),controller,owner);}
   catch(error){const errorCode=this.quarantined?'TERMINATION_FAILED':deadline?'TIMEOUT':code(error),status=errorCode==='CANCELLED'?'cancelled':errorCode.startsWith('ENGINE_')?'unavailable':'failed';this.remember(this.response(jobId,operation,status,undefined,errorCode),controller,owner);}
   finally{clearTimeout(timer);if(this.publishing===jobId)this.publishing=null;if(this.active===jobId)this.active=null;}})();
  return accepted;
 }
 async readDocument(value:unknown,owner:Owner=INTERNAL_OWNER){let input:DocumentReadInput;try{input=readInput(value);}catch{return this.remember(this.response(randomUUID(),'read-document','failed',undefined,'INPUT_INVALID'),undefined,owner);}
  return this.start('read-document',async(jobId,signal)=>{const source=await this.snapshot(input.path,jobId,signal,['.hwp','.hwpx'],approval(value)?.input,true);try{const result=await this.run(['hwp','read',source.path,'--full','--json'],[source.dir],signal);const parsed=this.json(result.stdout),text=this.text(parsed);if(!text||Buffer.byteLength(text)>LIMITS.maxTextBytes)throw Error('RESOURCE_LIMIT');await this.unchanged(input.path,source.identity);return {output:{text,file:this.file(input.path,source.bytes,source.sha256)},original:source.sha256};}finally{await this.cleanupDir(source.dir);}},owner);
 }
 async createHwpx(value:unknown,owner:Owner=INTERNAL_OWNER){let input:DocumentCreateHwpxInput;try{input=createInput(value);
   const policy=this.options.internal;
   if(policy&&!localDraft(input.markdown))throw Error('INPUT_INVALID');
   if(policy&&!await policy.approve(basename(input.outputPath),input.markdown))return this.remember(this.response(randomUUID(),'create-hwpx','cancelled',undefined,'CANCELLED'),undefined,owner);
  }catch{return this.remember(this.response(randomUUID(),'create-hwpx','failed',undefined,'INPUT_INVALID'),undefined,owner);}
  return this.start('create-hwpx',async(jobId,signal)=>{const output=await this.policy.output(input.outputPath);if(extname(output).toLowerCase()!=='.hwpx')throw Error('OUTPUT_INVALID');const dir=await this.jobDir(jobId),markdown=join(dir,'input.md'),temporary=join(dir,'result.hwpx');try{await writeFile(markdown,input.markdown,{flag:'wx',mode:0o600});await this.run(['convert',markdown,'--to','hwpx','--out',temporary,'--json'],[dir],signal);const result=await this.verifyHwpx(temporary,dir,signal);await this.options.internal?.record(result.sha256);await this.publish(temporary,output,result.sha256,signal,approval(value)?.parent);return {output:this.file(output,result.bytes,result.sha256),result:result.sha256};}finally{await this.cleanupDir(dir);}},owner);
 }
 async editHwpxCopy(value:unknown,owner:Owner=INTERNAL_OWNER){let input:DocumentEditHwpxInput;try{input=editInput(value);
   const policy=this.options.internal;
   if(policy&&input.operations.some(op=>!localDraft(op.find)||!localDraft(op.replace)))throw Error('INPUT_INVALID');
   if(policy&&!await policy.approve(basename(input.outputPath),input.operations.map(op=>op.find+' → '+op.replace).join('\n')))return this.remember(this.response(randomUUID(),'edit-hwpx-copy','cancelled',undefined,'CANCELLED'),undefined,owner);
  }catch{return this.remember(this.response(randomUUID(),'edit-hwpx-copy','failed',undefined,'INPUT_INVALID'),undefined,owner);}
  return this.start('edit-hwpx-copy',async(jobId,signal)=>{const output=await this.policy.output(input.outputPath);if(extname(output).toLowerCase()!=='.hwpx'||resolve(output)===resolve(input.inputPath))throw Error('OUTPUT_INVALID');const source=await this.snapshot(input.inputPath,jobId,signal,['.hwpx'],approval(value)?.input);const temporary=join(source.dir,'result.hwpx'),ops=join(source.dir,'ops.json');try{await writeFile(ops,JSON.stringify(input.operations),{flag:'wx',mode:0o600});await this.run(['hwp','apply',source.path,'--ops',ops,'--out',temporary,'--json'],[source.dir],signal);const result=await this.verifyHwpx(temporary,source.dir,signal);await this.unchanged(input.inputPath,source.identity);await this.options.internal?.record(result.sha256);await this.publish(temporary,output,result.sha256,signal,approval(value)?.parent);return {output:this.file(output,result.bytes,result.sha256),original:source.sha256,result:result.sha256};}finally{await this.cleanupDir(source.dir);}},owner);
 }
 cancelJob(value:unknown,owner:Owner=INTERNAL_OWNER):DocumentJobResponse{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).join(',')!=='jobId'||typeof (value as {jobId?:unknown}).jobId!=='string')return this.response(randomUUID(),'capabilities','failed',undefined,'INPUT_INVALID');const jobId=(value as {jobId:string}).jobId,entry=this.jobs.get(jobId);if(!entry)return this.response(jobId,'capabilities','failed',undefined,'JOB_NOT_FOUND');if(entry.owner!==owner)return this.response(jobId,entry.response.operation,'failed',undefined,'JOB_FORBIDDEN');if(this.publishing===jobId||entry.response.status!=='running')return this.response(jobId,entry.response.operation,'failed',undefined,'JOB_COMPLETED');entry.controller?.abort();const cancelled=this.response(jobId,entry.response.operation,'cancelled',undefined,'CANCELLED');return this.remember(cancelled,entry.controller,owner);}
 getJobStatus(value:unknown,owner:Owner=INTERNAL_OWNER):DocumentJobResponse{this.prune();if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).join(',')!=='jobId'||typeof (value as {jobId?:unknown}).jobId!=='string')return this.response(randomUUID(),'capabilities','failed',undefined,'INPUT_INVALID');const jobId=(value as {jobId:string}).jobId,entry=this.jobs.get(jobId);if(!entry)return this.response(jobId,'capabilities','failed',undefined,'JOB_NOT_FOUND');if(entry.owner!==owner)return this.response(jobId,entry.response.operation,'failed',undefined,'JOB_FORBIDDEN');const result=entry.response;if(result.status==='succeeded'&&result.output!==undefined){const scrubbed=this.response(result.jobId,result.operation,'succeeded',undefined,undefined,{original:result.originalSha256,result:result.resultSha256});this.remember(scrubbed,entry.controller,owner);}return result;}
 cancelJobsForOwner(owner:object){this.revokedOwners.add(owner);for(const [id,entry] of this.jobs)if(entry.owner===owner){entry.controller?.abort();if(entry.expiry)clearTimeout(entry.expiry);this.jobs.delete(id);}}
 async dispose(){this.disposed=true;if(this.active)this.jobs.get(this.active)?.controller?.abort();const deadline=Date.now()+3_000;while(this.active&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,5));if(!this.active)for(const dir of this.tempDirs.keys())await this.cleanupDir(dir);for(const entry of this.jobs.values())if(entry.expiry)clearTimeout(entry.expiry);this.jobs.clear();}
 private async jobDir(jobId:string){
  const root=resolve(this.options.tempRoot);
  // A previous crash may have left a live child. Never sweep a directory by name.
  await rejectLinks(root,parse(root).root,false,true);
  await mkdir(root,{recursive:true,mode:0o700});
  await rejectLinks(root,parse(root).root,false);
  if((await readdir(root)).some(name=>/^document-[0-9a-f-]{36}-/.test(name))){
   this.quarantined=true;
   throw Error('TERMINATION_FAILED');
  }
  const dir=await mkdtemp(join(root,`document-${jobId}-`));
  this.tempDirs.set(dir,await lstat(dir,{bigint:true}));
  return dir;
 }
 private async cleanupDir(dir:string){
  const owned=this.tempDirs.get(dir);
  if(!owned||this.quarantined)return;
  await rejectLinks(dir,parse(dir).root,false);
  const current=await lstat(dir,{bigint:true});
  if(!current.isDirectory()||!sameNode(owned,current))throw Error('PATH_FORBIDDEN');
  await rm(dir,{recursive:true,force:false});
  this.tempDirs.delete(dir);
 }
 private async snapshot(path:string,jobId:string,signal:AbortSignal,extensions:readonly string[],expected?:FileIdentity,readOnly=false){
  const input=await this.policy.input(path),extension=extname(input).toLowerCase();
  if(!extensions.includes(extension))throw Error('OUTPUT_INVALID');
  const {bytes,identity}=await snapshotFile(input,LIMITS.maxInputBytes,expected);
  const policy=this.options.internal;
  if(policy&&!await policy.accepts(extension,identity.sha256)){
   // Only a consumed native picker grant can authorize this exact snapshot.
   if(!readOnly||!expected)throw new DocumentPathError('unapproved input');
   if(signal.aborted||!await policy.approve(basename(input),'',true)||signal.aborted)throw Error('CANCELLED');
   checkExternalDocument(bytes,extension);
  }
  if(extension==='.hwpx')verifySafeHwpxArchive(bytes);
  if(signal.aborted)throw Error('CANCELLED');
  const dir=await this.jobDir(jobId),snapshot=join(dir,`input${extension}`);
  try{
   await writeFile(snapshot,bytes,{flag:'wx',mode:0o600});
   return {path:snapshot,dir,bytes:bytes.length,identity,sha256:identity.sha256};
  }catch(error){await this.cleanupDir(dir);throw error;}
 }
 private async unchanged(path:string,expected:FileIdentity){
  await snapshotFile(await this.policy.input(path),LIMITS.maxInputBytes,expected);
 }
 private async verifyHwpx(path:string,root:string,signal:AbortSignal){
  const {bytes,identity}=await snapshotFile(path,LIMITS.maxOutputBytes);
  verifySafeHwpxArchive(bytes);
  const reopened=await this.run(['hwp','read',path,'--full','--json'],[root],signal);
  if(!this.text(this.json(reopened.stdout)))throw Error('CORRUPT_DOCUMENT');
  await snapshotFile(path,LIMITS.maxOutputBytes,identity);
  return {bytes:bytes.length,sha256:identity.sha256};
 }
 private async publish(source:string,destination:string,expected:string,signal:AbortSignal,parent?:DirectoryIdentity){
  if(signal.aborted)throw Error('CANCELLED');
  const {identity}=await snapshotFile(source,LIMITS.maxOutputBytes);
  if(identity.sha256!==expected)throw Error('OUTPUT_INVALID');
  await this.policy.output(destination);
  const folder=await lstat(dirname(destination),{bigint:true});
  if(!folder.isDirectory()||(parent&&!sameNode(folder,parent)))throw Error('PATH_FORBIDDEN');
  if(signal.aborted||this.quarantined)throw Error('CANCELLED');
  // Atomic no-replace commit from private, same-volume scratch. Never unlink a user pathname.
  this.publishing=this.active;
  await link(source,destination).catch(error=>{
   if(error.code==='EEXIST')throw new DocumentPathError('output exists');
   throw error;
  });
  const final=await snapshotFile(await this.policy.input(destination),LIMITS.maxOutputBytes);
  if(!sameNode(identity,final.identity)||final.identity.sha256!==expected)throw Error('OUTPUT_INVALID');
 }
 private json(stdout:string):Record<string,unknown>{try{const value=JSON.parse(stdout);if(!value||typeof value!=='object'||Array.isArray(value)||(value as {status?:unknown}).status!=='ok')throw Error();return value as Record<string,unknown>;}catch{throw Error('OUTPUT_INVALID');}}
 private text(value:Record<string,unknown>):string{const detail=value.detail as Record<string,unknown>|undefined;for(const candidate of [detail?.text,value.text])if(typeof candidate==='string'&&candidate.trim())return candidate;return '';}
 private file(path:string,bytes:number,sha256:string):DocumentFileInfo{return {path,name:basename(path),bytes,sha256,format:extname(path).toLowerCase()==='.hwp'?'hwp':extname(path).toLowerCase()==='.hwpx'?'hwpx':'markdown'};}
}
