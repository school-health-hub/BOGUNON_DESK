import {execFile} from 'node:child_process';
import type {ChildProcess} from 'node:child_process';
import {createHash} from 'node:crypto';
import {EventEmitter} from 'node:events';
import {mkdir,mkdtemp,readFile,rm,symlink,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {PassThrough} from 'node:stream';
import {promisify} from 'node:util';
import {afterAll,describe,expect,it} from 'vitest';
import {createInput,editInput,readInput} from './contracts.js';
import {createDocumentProcessingHandlers} from './ipc.js';
import {verifyDocumentEngine} from './manifest.js';
import {DocumentPathPolicy} from './path-policy.js';
import {runDocumentEngine} from './process.js';
import {DocumentProcessingService} from './service.js';

const exec=promisify(execFile);
const repository=resolve(import.meta.dirname,'../../..');
const resources=join(repository,'electron-p0/resources/document-engine');
// Windows hosted runners may expose os.tmpdir() through a junction/reparse
// ancestor. That is correctly rejected by DocumentPathPolicy, so contract
// fixtures must live below the physical checkout rather than weakening the
// production link policy for a test-only environment detail.
const testRoot=join(repository,'.desk22-document-engine-tests');
const created:string[]=[];
afterAll(async()=>{for(const path of created)await rm(path,{recursive:true,force:true});await rm(testRoot,{recursive:true,force:true});});
const temporary=async()=>{await mkdir(testRoot,{recursive:true});const value=await mkdtemp(join(testRoot,'case-'));created.push(value);return value;};
const sha=async(path:string)=>createHash('sha256').update(await readFile(path)).digest('hex');
const completed=async(service:DocumentProcessingService,jobId:string,owner?:object)=>{for(let i=0;i<600;i++){const state=owner?service.getJobStatus({jobId},owner):service.getJobStatus({jobId});if(state.status!=='running'&&state.status!=='queued')return state;await new Promise(resolve=>setTimeout(resolve,25));}throw Error(`job did not finish: ${jobId}`);};

describe('DESK22-B input and IPC contract',()=>{
 it('accepts only the approved operations and exact object shapes',()=>{
  expect(readInput({path:'/safe/a.hwpx'})).toEqual({path:'/safe/a.hwpx'});
  expect(createInput({markdown:'# 한글',outputPath:'/safe/a.hwpx'}).markdown).toBe('# 한글');
  expect(editInput({inputPath:'/safe/a.hwpx',outputPath:'/safe/b.hwpx',operations:[{op:'replace_text',find:'가상초',replace:'샘플초'}]}).operations).toHaveLength(1);
  expect(()=>readInput({path:'/safe/a.hwpx',command:'open'})).toThrow();
  expect(()=>editInput({inputPath:'/safe/a.hwpx',outputPath:'/safe/b.hwpx',operations:[{op:'insert_image',url:'https://example.test'}]})).toThrow();
  expect(()=>editInput({inputPath:'/safe/a.hwpx',outputPath:'/safe/b.hwpx',operations:[null]})).toThrow();
 });
 it('does not expose a generic command, argv, environment or URL IPC',async()=>{
  const calls:string[]=[];
  const service={getCapabilities:async()=>({}),readDocument:async()=>{calls.push('read');return {};},createHwpx:async()=>({}),editHwpxCopy:async()=>({}),cancelJob:()=>({}),getJobStatus:()=>({})} as never;
  const handlers=createDocumentProcessingHandlers(service,()=>{}),event={sender:{},senderFrame:{}};
  expect(Object.keys(handlers).sort()).toEqual(['cancel','capabilities','createHwpx','editHwpxCopy','read','status']);
  expect((await handlers.read(event,{path:'/safe/a.hwpx'},{argv:['--open']})).ok).toBe(false);
  expect(calls).toEqual([]);
 });
 it('fails closed when the sender is not authorized',async()=>{
  const handlers=createDocumentProcessingHandlers({getCapabilities:async()=>({})} as never,()=>{throw Error('forbidden');});
  expect(await handlers.capabilities({sender:{},senderFrame:{}})).toMatchObject({ok:false,error:{code:'FORBIDDEN'}});
 });
 it('binds jobs to one sender and revokes them on renderer lifecycle events',async()=>{
  const ownerA={},ownerB={},root=await temporary(),service=new DocumentProcessingService({runtimePath:process.execPath,resourcesRoot:resources,allowedRoots:[root],tempRoot:join(root,'temp')});
  const failed=await service.readDocument({path:join(root,'missing.hwp')},ownerA);await completed(service,failed.jobId,ownerA);
  expect(service.getJobStatus({jobId:failed.jobId},ownerB)).toMatchObject({errorCode:'JOB_FORBIDDEN'});
  expect(service.cancelJob({jobId:failed.jobId},ownerA)).toMatchObject({errorCode:'JOB_COMPLETED'});
  const sender=Object.assign(new EventEmitter(),{once:EventEmitter.prototype.once,on:EventEmitter.prototype.on}),revoked:object[]=[];
  const mock={getCapabilities:async()=>({}),readDocument:async()=>({}),createHwpx:async()=>({}),editHwpxCopy:async()=>({}),cancelJob:()=>({}),getJobStatus:()=>({}),cancelJobsForOwner:(value:object)=>revoked.push(value)} as never;
  const handlers=createDocumentProcessingHandlers(mock,()=>{});await handlers.capabilities({sender,senderFrame:{}});sender.emit('will-navigate');expect(revoked).toEqual([sender]);await service.dispose();
 });
});

describe('DESK22-B path and engine integrity contract',()=>{
 it('blocks outside roots, existing outputs and symlink traversal',async()=>{
  const root=await temporary(),outside=await temporary();await writeFile(join(root,'input.hwpx'),'x');await writeFile(join(root,'exists.hwpx'),'x');await writeFile(join(outside,'outside.hwpx'),'x');await symlink(outside,join(root,'linked'),'dir');
  const policy=await new DocumentPathPolicy([root]).ready();
  await expect(policy.input(join(outside,'outside.hwpx'))).rejects.toThrow('outside root');
  await expect(policy.output(join(root,'exists.hwpx'))).rejects.toThrow('output exists');
  await expect(policy.input(join(root,'linked','outside.hwpx'))).rejects.toThrow();
  await expect(policy.output(join(root,'new.hwpx'))).resolves.toBe(join(root,'new.hwpx'));
 });
 it('verifies every staged byte and confirms no native addon or duplicate runtime',async()=>{
  const result=await verifyDocumentEngine(resources),manifest=JSON.parse(await readFile(join(resources,'manifest.json'),'utf8'));
  expect(result.fileCount).toBe(1500);expect(result.bytes).toBe(83108165);
  expect(manifest.files.some((x:{path:string})=>x.path.endsWith('.node'))).toBe(false);
  expect(manifest.runtime).toMatchObject({bundledRuntime:false,nativeAddons:false});
 });
 it('detects resource mutation after a successful probe and leaves unrelated files unchanged',async()=>{
  const root=await temporary(),unrelated=join(root,'desk-state.json'),license=join(resources,'licenses/LICENSE-UNICODE.txt'),original=await readFile(license);await writeFile(unrelated,'preserve');
  const service=new DocumentProcessingService({runtimePath:process.execPath,resourcesRoot:resources,allowedRoots:[root],tempRoot:join(root,'temp')});expect((await service.getCapabilities()).success).toBe(true);
  try{await writeFile(license,Buffer.concat([original,Buffer.from('x')]));expect(await service.getCapabilities()).toMatchObject({status:'unavailable',errorCode:'ENGINE_CORRUPT'});expect(await readFile(unrelated,'utf8')).toBe('preserve');}finally{await writeFile(license,original);await service.dispose();}
 });
});

describe('DESK22-B child process isolation',()=>{
 it('uses fixed no-shell hidden process options and a minimal environment',async()=>{
  let captured:Record<string,unknown>|undefined;
  const child=Object.assign(new EventEmitter(),{stdout:new PassThrough(),stderr:new PassThrough(),killed:false,exitCode:null,kill:()=>true}) as unknown as ChildProcess;
  const launch=((file:string,args:readonly string[],options:Record<string,unknown>)=>{captured={file,args,...options};setImmediate(()=>child.emit('close',0));return child;}) as never;
  process.env.DESK22_SECRET_SHOULD_NOT_LEAK='secret';
  await runDocumentEngine({runtime:'/fixed/electron.exe',args:['/fixed/genoffice.cjs','hwp','read'],allowedRoots:['/allowed'],timeoutMs:1000,maxStdoutBytes:1024,maxStderrBytes:1024,signal:new AbortController().signal,resourcesRoot:'/resources'},launch);
  delete process.env.DESK22_SECRET_SHOULD_NOT_LEAK;
  expect(captured).toMatchObject({file:'/fixed/electron.exe',shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});
  const env=captured?.env as NodeJS.ProcessEnv;expect(env.ELECTRON_RUN_AS_NODE).toBe('1');expect(env.GENOFFICE_AUDIT_LOG).toBe('off');expect(env.DESK22_SECRET_SHOULD_NOT_LEAK).toBeUndefined();
  expect(env.TEMP).toBe('/allowed');expect(env.GENOFFICE_USER_DATA).toBe('/allowed/user-data');expect(env.HTTPS_PROXY).toBe('http://127.0.0.1:9');
 });
 it('preserves split UTF-8 stdout and fails boundedly when termination is not confirmed',async()=>{
  const child=Object.assign(new EventEmitter(),{stdout:new PassThrough(),stderr:new PassThrough(),killed:false,exitCode:null,kill:()=>true}) as unknown as ChildProcess;
  const pending=runDocumentEngine({runtime:'fixed',args:[],allowedRoots:['/safe'],timeoutMs:1000,maxStdoutBytes:100,maxStderrBytes:20,signal:new AbortController().signal,resourcesRoot:'/resources'},(()=>{setImmediate(()=>{child.stdout?.emit('data',Buffer.from([0xed,0x95]));child.stdout?.emit('data',Buffer.from([0x9c,0xea,0xb8,0x80]));child.emit('close',0);});return child;}) as never);expect((await pending).stdout).toBe('한글');
  const stuck=Object.assign(new EventEmitter(),{stdout:new PassThrough(),stderr:new PassThrough(),killed:false,exitCode:null,kill:()=>true}) as unknown as ChildProcess;await expect(runDocumentEngine({runtime:'fixed',args:[],allowedRoots:['/safe'],timeoutMs:1,maxStdoutBytes:20,maxStderrBytes:20,signal:new AbortController().signal,resourcesRoot:'/resources'},(()=>stuck) as never,()=>{})).rejects.toThrow('TERMINATION_FAILED');
 },5_000);
 it('terminates on timeout and cancellation with sanitized error codes',async()=>{
  const hanging=()=>Object.assign(new EventEmitter(),{stdout:new PassThrough(),stderr:new PassThrough(),killed:false,exitCode:null,kill:()=>true}) as unknown as ChildProcess;
  const timeoutChild=hanging();
  await expect(runDocumentEngine({runtime:'fixed',args:[],allowedRoots:['/safe'],timeoutMs:5,maxStdoutBytes:20,maxStderrBytes:20,signal:new AbortController().signal,resourcesRoot:'/resources'},(()=>timeoutChild) as never,child=>setImmediate(()=>child.emit('close',null)))).rejects.toThrow('TIMEOUT');
  const cancelChild=hanging(),controller=new AbortController(),pending=runDocumentEngine({runtime:'fixed',args:[],allowedRoots:['/safe'],timeoutMs:1000,maxStdoutBytes:20,maxStderrBytes:20,signal:controller.signal,resourcesRoot:'/resources'},(()=>cancelChild) as never,child=>setImmediate(()=>child.emit('close',null)));controller.abort();await expect(pending).rejects.toThrow('CANCELLED');
 });
 it('does not wait indefinitely after a child launch error',async()=>{
  const child=Object.assign(new EventEmitter(),{stdout:new PassThrough(),stderr:new PassThrough(),killed:false,exitCode:null,kill:()=>true}) as unknown as ChildProcess;
  const pending=runDocumentEngine({runtime:'missing',args:[],allowedRoots:['/safe'],timeoutMs:10_000,maxStdoutBytes:20,maxStderrBytes:20,signal:new AbortController().signal,resourcesRoot:'/resources'},(()=>{setImmediate(()=>child.emit('error',Error('spawn failed')));return child;}) as never,value=>setImmediate(()=>value.emit('close',null)));
  await expect(pending).rejects.toThrow('ENGINE_UNAVAILABLE');
 });
});

describe('DESK22-B actual IeumOffice engine through DocumentProcessingService',()=>{
 it('creates, reopens, reads and edits a Korean HWPX without changing the source',async()=>{
  const root=await temporary(),temp=join(root,'temp');await mkdir(temp);
  const service=new DocumentProcessingService({runtimePath:process.execPath,resourcesRoot:resources,allowedRoots:[root],tempRoot:temp});
  const capability=await service.getCapabilities();expect(capability).toMatchObject({success:true,status:'succeeded',output:{available:true,operations:{readHwp:true,readHwpx:true,createHwpx:true,editHwpxCopy:true}}});
  const original=join(root,'한글 문서.hwpx');
  const generated=await completed(service,(await service.createHwpx({outputPath:original,markdown:'# 보건소식\n\n| 항목 | 값 |\n|---|---|\n| 학교 | 가상초등학교 |'})).jobId);
  expect(generated).toMatchObject({success:true,status:'succeeded',output:{format:'hwpx'}});
  const before=await sha(original),read=await completed(service,(await service.readDocument({path:original})).jobId);
  expect(read).toMatchObject({success:true,originalSha256:before});expect(JSON.stringify(read.output)).toContain('가상초등학교');
  const copy=join(root,'편집 사본.hwpx'),edited=await completed(service,(await service.editHwpxCopy({inputPath:original,outputPath:copy,operations:[{op:'replace_text',find:'가상초등학교',replace:'샘플초등학교'}]})).jobId);
  expect(edited).toMatchObject({success:true,originalSha256:before,output:{format:'hwpx'}});expect(await sha(original)).toBe(before);
  const reopened=await completed(service,(await service.readDocument({path:copy})).jobId);expect(JSON.stringify(reopened.output)).toContain('샘플초등학교');
  expect(service.getJobStatus({jobId:reopened.jobId}).output).toBeUndefined();
  await service.dispose();
 },30_000);
 it('reads an actual HWP generated by the pinned local engine',async()=>{
  const root=await temporary(),temp=join(root,'temp');await mkdir(temp);const markdown=join(root,'입력.md'),hwp=join(root,'가상 문서.hwp');await writeFile(markdown,'# 가상 보건문서\n\n민감정보가 아닌 합성 자료');
  await exec(process.execPath,[join(resources,'cli/genoffice.cjs'),'convert',markdown,'--to','hwp','--out',hwp,'--json'],{env:{ELECTRON_RUN_AS_NODE:'1',GENOFFICE_RHWP_WASM:join(resources,'wasm/rhwp_bg.wasm'),GENOFFICE_HWP5_WASM_PATH:join(resources,'wasm/hwp5_bg.wasm'),GENOFFICE_AUDIT_LOG:'off'}});
  const service=new DocumentProcessingService({runtimePath:process.execPath,resourcesRoot:resources,allowedRoots:[root],tempRoot:temp});const result=await completed(service,(await service.readDocument({path:hwp})).jobId);
  expect(result.success,JSON.stringify(result)).toBe(true);expect(JSON.stringify(result.output)).toContain('가상 보건문서');await service.dispose();
 },30_000);
 it('rejects corruption, overwrite, outside paths and preserves existing files',async()=>{
  const root=await temporary(),outside=await temporary(),temp=join(root,'temp');await mkdir(temp);const corrupt=join(root,'손상.hwpx'),existing=join(root,'기존.hwpx');await writeFile(corrupt,'not a zip');await writeFile(existing,'keep');
  const service=new DocumentProcessingService({runtimePath:process.execPath,resourcesRoot:resources,allowedRoots:[root],tempRoot:temp});
  expect(await completed(service,(await service.readDocument({path:join(outside,'outside.hwp')})).jobId)).toMatchObject({success:false,errorCode:'PATH_FORBIDDEN'});
  expect(await completed(service,(await service.createHwpx({markdown:'# test',outputPath:existing})).jobId)).toMatchObject({success:false,errorCode:'OUTPUT_EXISTS'});
  expect(await readFile(existing,'utf8')).toBe('keep');
  expect((await completed(service,(await service.readDocument({path:corrupt})).jobId)).success).toBe(false);await service.dispose();
 });
 it('refuses an already-cancelled final publish and leaves no destination',async()=>{
  const root=await temporary(),source=join(root,'source.hwpx'),destination=join(root,'result.hwpx'),bytes=Buffer.from('synthetic');await writeFile(source,bytes);const service=new DocumentProcessingService({runtimePath:process.execPath,resourcesRoot:resources,allowedRoots:[root],tempRoot:join(root,'temp')}),controller=new AbortController();controller.abort();
  await expect((service as unknown as {publish:(source:string,destination:string,expected:string,signal:AbortSignal)=>Promise<void>}).publish(source,destination,createHash('sha256').update(bytes).digest('hex'),controller.signal)).rejects.toThrow('CANCELLED');await expect(readFile(destination)).rejects.toMatchObject({code:'ENOENT'});await service.dispose();
 });
 it('enforces one active job and exposes cancellation through status polling',async()=>{
  const root=await temporary(),temp=join(root,'temp');await mkdir(temp);const service=new DocumentProcessingService({runtimePath:process.execPath,resourcesRoot:resources,allowedRoots:[root],tempRoot:temp});
  const first=await service.createHwpx({markdown:'# 취소할 합성 문서',outputPath:join(root,'cancel.hwpx')});expect(first.status).toBe('running');
  expect(await service.createHwpx({markdown:'# 동시 요청',outputPath:join(root,'busy.hwpx')})).toMatchObject({status:'failed',errorCode:'BUSY'});
  expect(service.cancelJob({jobId:first.jobId})).toMatchObject({status:'cancelled',errorCode:'CANCELLED'});expect(service.getJobStatus({jobId:first.jobId}).status).toBe('cancelled');await service.dispose();
 },30_000);
});
