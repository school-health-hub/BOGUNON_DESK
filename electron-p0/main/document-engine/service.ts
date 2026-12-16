import {createHash,randomUUID} from 'node:crypto';
import {constants} from 'node:fs';
import {copyFile,link,lstat,mkdir,mkdtemp,open,readFile,rm,stat,unlink,writeFile} from 'node:fs/promises';
import {basename,extname,join,resolve} from 'node:path';
import type {DocumentCapabilities,DocumentCreateHwpxInput,DocumentEditHwpxInput,DocumentErrorCode,DocumentFileInfo,DocumentJobResponse,DocumentJobStatus,DocumentOperation,DocumentReadInput} from '../../document-engine-protocol.js';
import {DocumentPathError,DocumentPathPolicy} from './path-policy.js';
import {createInput,editInput,readInput} from './contracts.js';
import {DOCUMENT_ENGINE_SOURCE,DOCUMENT_ENGINE_VERSION,verifyDocumentEngine} from './manifest.js';
import {runDocumentEngine,type EngineProcessOptions} from './process.js';
import {verifySafeHwpxArchive} from './zip-policy.js';

const LIMITS=Object.freeze({concurrency:1 as const,timeoutMs:30_000,maxInputBytes:25*1024*1024,maxTextBytes:2*1024*1024,maxOutputBytes:25*1024*1024});
const LIMITATIONS=Object.freeze(['HWP는 읽기 전용입니다.','HWPX만 생성·사본 편집할 수 있습니다.','PDF·DOCX·XLSX·PPTX·AI·네트워크 명령은 지원하지 않습니다.']);
const hash=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
type Run=(options:EngineProcessOptions)=>ReturnType<typeof runDocumentEngine>;
type Entry={response:DocumentJobResponse;controller?:AbortController};
const code=(error:unknown):DocumentErrorCode=>{
 const message=error instanceof Error?error.message:'';
 if(['CANCELLED','TIMEOUT','RESOURCE_LIMIT','ENGINE_MISSING','ENGINE_CORRUPT','ENGINE_UNAVAILABLE'].includes(message))return message as DocumentErrorCode;
 if(error instanceof DocumentPathError)return message==='output exists'?'OUTPUT_EXISTS':'PATH_FORBIDDEN';
 if(message==='FILE_TOO_LARGE'||message==='CORRUPT_DOCUMENT'||message==='OUTPUT_INVALID')return message;
 return 'OUTPUT_INVALID';
};

export class DocumentProcessingService{
 private readonly jobs=new Map<string,Entry>();private active:string|null=null;private disposed=false;private engineReady:Promise<Awaited<ReturnType<typeof verifyDocumentEngine>>>|null=null;
 private readonly policy:DocumentPathPolicy;
 constructor(private readonly options:Readonly<{runtimePath:string;resourcesRoot:string;allowedRoots:readonly string[];tempRoot:string;run?:Run}>){this.policy=new DocumentPathPolicy(options.allowedRoots);}
 private remember<T>(response:DocumentJobResponse<T>,controller?:AbortController):DocumentJobResponse<T>{this.jobs.set(response.jobId,{response,controller});while(this.jobs.size>128)this.jobs.delete(this.jobs.keys().next().value!);return response;}
 private response<T>(jobId:string,operation:DocumentOperation,status:DocumentJobStatus,output?:T,errorCode?:DocumentErrorCode,hashes:Readonly<{original?:string;result?:string}>={}):DocumentJobResponse<T>{return Object.freeze({jobId,operation,success:status==='succeeded',status,...(output===undefined?{}:{output}),...(hashes.original?{originalSha256:hashes.original}:{}),...(hashes.result?{resultSha256:hashes.result}:{}),...(errorCode?{errorCode}:{}),warnings:[],limitations:LIMITATIONS});}
 private async engine(){if(this.disposed)throw Error('ENGINE_UNAVAILABLE');await this.policy.ready();this.engineReady??=verifyDocumentEngine(this.options.resourcesRoot);return this.engineReady;}
 private async run(args:readonly string[],roots:readonly string[],signal:AbortSignal,maxStdoutBytes=LIMITS.maxTextBytes){
  await this.engine();const execute=this.options.run??runDocumentEngine;return execute({runtime:this.options.runtimePath,args:[join(this.options.resourcesRoot,'cli','genoffice.cjs'),...args],allowedRoots:roots,timeoutMs:LIMITS.timeoutMs,maxStdoutBytes,maxStderrBytes:16*1024,signal,resourcesRoot:this.options.resourcesRoot});
 }
 async getCapabilities():Promise<DocumentJobResponse<DocumentCapabilities>>{
  const jobId=randomUUID();try{const verified=await this.engine();return this.remember(this.response(jobId,'capabilities','succeeded',Object.freeze({available:true,engineVersion:verified.manifest.version,sourceSha:verified.manifest.sourceSha,operations:{readHwp:true,readHwpx:true,createHwpx:true,editHwpxCopy:true},limits:LIMITS,limitations:LIMITATIONS})));}
  catch(error){const errorCode=code(error);return this.remember(this.response(jobId,'capabilities','unavailable',Object.freeze({available:false,engineVersion:DOCUMENT_ENGINE_VERSION,sourceSha:DOCUMENT_ENGINE_SOURCE,operations:{readHwp:false,readHwpx:false,createHwpx:false,editHwpxCopy:false},limits:LIMITS,limitations:LIMITATIONS}),errorCode));}
 }
 private start<T>(operation:Exclude<DocumentOperation,'capabilities'>,work:(jobId:string,signal:AbortSignal)=>Promise<{output:T;original?:string;result?:string}>):DocumentJobResponse<T>{
  const jobId=randomUUID();if(this.disposed)return this.remember(this.response(jobId,operation,'unavailable',undefined,'ENGINE_UNAVAILABLE'));
  if(this.active)return this.remember(this.response(jobId,operation,'failed',undefined,'BUSY'));
  const controller=new AbortController();this.active=jobId;const accepted=this.remember<T>(this.response(jobId,operation,'running'),controller);
  void (async()=>{try{await this.engine();const result=await work(jobId,controller.signal);this.remember(this.response(jobId,operation,'succeeded',result.output,undefined,{original:result.original,result:result.result}));}
   catch(error){const errorCode=code(error),status=errorCode==='CANCELLED'?'cancelled':errorCode.startsWith('ENGINE_')?'unavailable':'failed';this.remember(this.response(jobId,operation,status,undefined,errorCode));}
   finally{if(this.active===jobId)this.active=null;}})();
  return accepted;
 }
 async readDocument(value:unknown){let input:DocumentReadInput;try{input=readInput(value);}catch{return this.remember(this.response(randomUUID(),'read-document','failed',undefined,'INPUT_INVALID'));}
  return this.start('read-document',async(jobId,signal)=>{const source=await this.snapshot(input.path,jobId,signal,['.hwp','.hwpx']);try{const result=await this.run(['hwp','read',source.path,'--full','--json'],[source.dir],signal);const parsed=this.json(result.stdout),text=this.text(parsed);if(!text||Buffer.byteLength(text)>LIMITS.maxTextBytes)throw Error('RESOURCE_LIMIT');await this.unchanged(input.path,source.sha256);return {output:{text,file:this.file(input.path,source.bytes,source.sha256)},original:source.sha256};}finally{await rm(source.dir,{recursive:true,force:true});}});
 }
 async createHwpx(value:unknown){let input:DocumentCreateHwpxInput;try{input=createInput(value);}catch{return this.remember(this.response(randomUUID(),'create-hwpx','failed',undefined,'INPUT_INVALID'));}
  return this.start('create-hwpx',async(jobId,signal)=>{const output=await this.policy.output(input.outputPath);if(extname(output).toLowerCase()!=='.hwpx')throw Error('OUTPUT_INVALID');const dir=await this.jobDir(jobId),markdown=join(dir,'input.md'),temporary=join(dir,'result.hwpx');try{await writeFile(markdown,input.markdown,{flag:'wx',mode:0o600});await this.run(['convert',markdown,'--to','hwpx','--out',temporary,'--json'],[dir],signal);const result=await this.verifyHwpx(temporary,dir,signal);await this.publish(temporary,output);return {output:this.file(output,result.bytes,result.sha256),result:result.sha256};}finally{await rm(dir,{recursive:true,force:true});}});
 }
 async editHwpxCopy(value:unknown){let input:DocumentEditHwpxInput;try{input=editInput(value);}catch{return this.remember(this.response(randomUUID(),'edit-hwpx-copy','failed',undefined,'INPUT_INVALID'));}
  return this.start('edit-hwpx-copy',async(jobId,signal)=>{const output=await this.policy.output(input.outputPath);if(extname(output).toLowerCase()!=='.hwpx'||resolve(output)===resolve(input.inputPath))throw Error('OUTPUT_INVALID');const source=await this.snapshot(input.inputPath,jobId,signal,['.hwpx']);const temporary=join(source.dir,'result.hwpx'),ops=join(source.dir,'ops.json');try{await writeFile(ops,JSON.stringify(input.operations),{flag:'wx',mode:0o600});await this.run(['hwp','apply',source.path,'--ops',ops,'--out',temporary,'--json'],[source.dir],signal);const result=await this.verifyHwpx(temporary,source.dir,signal);await this.unchanged(input.inputPath,source.sha256);await this.publish(temporary,output);return {output:this.file(output,result.bytes,result.sha256),original:source.sha256,result:result.sha256};}finally{await rm(source.dir,{recursive:true,force:true});}});
 }
 cancelJob(value:unknown):DocumentJobResponse{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).join(',')!=='jobId'||typeof (value as {jobId?:unknown}).jobId!=='string')return this.response(randomUUID(),'capabilities','failed',undefined,'INPUT_INVALID');const entry=this.jobs.get((value as {jobId:string}).jobId);if(!entry)return this.response((value as {jobId:string}).jobId,'capabilities','failed',undefined,'INPUT_INVALID');entry.controller?.abort();const cancelled=this.response(entry.response.jobId,entry.response.operation,'cancelled',undefined,'CANCELLED');return this.remember(cancelled,entry.controller);}
 getJobStatus(value:unknown):DocumentJobResponse{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).join(',')!=='jobId'||typeof (value as {jobId?:unknown}).jobId!=='string')return this.response(randomUUID(),'capabilities','failed',undefined,'INPUT_INVALID');return this.jobs.get((value as {jobId:string}).jobId)?.response??this.response((value as {jobId:string}).jobId,'capabilities','failed',undefined,'INPUT_INVALID');}
 async dispose(){this.disposed=true;if(this.active)this.jobs.get(this.active)?.controller?.abort();while(this.active)await new Promise(resolve=>setTimeout(resolve,5));}
 private async jobDir(jobId:string){await mkdir(this.options.tempRoot,{recursive:true,mode:0o700});return mkdtemp(join(this.options.tempRoot,`document-${jobId}-`));}
 private async snapshot(path:string,jobId:string,signal:AbortSignal,extensions:readonly string[]){const input=await this.policy.input(path),extension=extname(input).toLowerCase();if(!extensions.includes(extension))throw Error('OUTPUT_INVALID');const info=await stat(input);if(!info.isFile()||info.size>LIMITS.maxInputBytes)throw Error('FILE_TOO_LARGE');const bytes=await readFile(input);if(bytes.length>LIMITS.maxInputBytes)throw Error('FILE_TOO_LARGE');if(extension==='.hwpx')verifySafeHwpxArchive(bytes);if(signal.aborted)throw Error('CANCELLED');const dir=await this.jobDir(jobId),snapshot=join(dir,`input${extension}`);await writeFile(snapshot,bytes,{flag:'wx',mode:0o600});return {path:snapshot,dir,bytes:bytes.length,sha256:hash(bytes)};}
 private async unchanged(path:string,expected:string){const current=await readFile(await this.policy.input(path));if(hash(current)!==expected)throw Error('OUTPUT_INVALID');}
 private async verifyHwpx(path:string,root:string,signal:AbortSignal){const info=await lstat(path);if(!info.isFile()||info.isSymbolicLink()||info.size<=4)throw Error('CORRUPT_DOCUMENT');if(info.size>LIMITS.maxOutputBytes)throw Error('FILE_TOO_LARGE');const bytes=await readFile(path);verifySafeHwpxArchive(bytes);const reopened=await this.run(['hwp','read',path,'--full','--json'],[root],signal);if(!this.text(this.json(reopened.stdout)))throw Error('CORRUPT_DOCUMENT');return {bytes:bytes.length,sha256:hash(bytes)};}
 private async publish(source:string,destination:string){const temporary=join(resolve(destination,'..'),`.document-${randomUUID()}.tmp`);try{await copyFile(source,temporary,constants.COPYFILE_EXCL);const handle=await open(temporary,'r+');try{await handle.sync();}finally{await handle.close();}await this.policy.output(destination);await link(temporary,destination);}finally{await unlink(temporary).catch(()=>{});}}
 private json(stdout:string):Record<string,unknown>{try{const value=JSON.parse(stdout);if(!value||typeof value!=='object'||Array.isArray(value)||(value as {status?:unknown}).status!=='ok')throw Error();return value as Record<string,unknown>;}catch{throw Error('OUTPUT_INVALID');}}
 private text(value:Record<string,unknown>):string{const detail=value.detail as Record<string,unknown>|undefined;for(const candidate of [detail?.text,value.text])if(typeof candidate==='string'&&candidate.trim())return candidate;return '';}
 private file(path:string,bytes:number,sha256:string):DocumentFileInfo{return {path,name:basename(path),bytes,sha256,format:extname(path).toLowerCase()==='.hwp'?'hwp':extname(path).toLowerCase()==='.hwpx'?'hwpx':'markdown'};}
}
