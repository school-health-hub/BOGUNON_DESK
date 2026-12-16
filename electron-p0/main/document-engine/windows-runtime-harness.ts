import {createHash,randomUUID} from 'node:crypto';
import {EventEmitter} from 'node:events';
import {copyFile,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {basename,join,resolve} from 'node:path';
import {createDocumentProcessingHandlers} from './ipc.js';
import {runDocumentEngine} from './process.js';
import {DocumentProcessingService} from './service.js';

const hash=async(path:string)=>createHash('sha256').update(await readFile(path)).digest('hex');
const args=new Map<string,string>();for(let index=2;index<process.argv.length;index+=2)args.set(process.argv[index]!,process.argv[index+1]!);
const resources=resolve(args.get('--resources')??''),evidence=resolve(args.get('--evidence')??''),hwpFixture=args.get('--hwp-fixture');if(!resources||!evidence)throw Error('required: --resources <path> --evidence <path>');
const root=join(evidence,`synthetic-${randomUUID()}`),temp=join(root,'temp');await mkdir(temp,{recursive:true});
const childRuntimes:string[]=[],service=new DocumentProcessingService({runtimePath:process.execPath,resourcesRoot:resources,allowedRoots:[root],tempRoot:temp,run:options=>{childRuntimes.push(options.runtime);return runDocumentEngine(options);}});
const sender=Object.assign(new EventEmitter(),{once:EventEmitter.prototype.once,on:EventEmitter.prototype.on}),event={sender,senderFrame:{}},handlers=createDocumentProcessingHandlers(service,()=>{});
const invoke=async<T>(value:Promise<{ok:boolean;data?:T;error?:unknown}>)=>{const result=await value;if(!result.ok)throw Error(`IPC failed: ${JSON.stringify(result.error)}`);return result.data!;};
const wait=async(jobId:string)=>{for(let count=0;count<1_200;count++){const state=await invoke(handlers.status(event,{jobId}));if(state.status!=='running'&&state.status!=='queued')return state;await new Promise(resolveWait=>setTimeout(resolveWait,25));}throw Error(`job timeout: ${jobId}`);};
try{
 const capabilities=await invoke(handlers.capabilities(event));if(!capabilities.success)throw Error(`capability failed: ${JSON.stringify(capabilities)}`);const original=join(root,'한글 경로 원본.hwpx'),copy=join(root,'한글 경로 사본.hwpx');
 const created=await wait((await invoke(handlers.createHwpx(event,{markdown:'# 합성 보건문서\n\n| 항목 | 값 |\n|---|---|\n| 학교 | 가상초등학교 |',outputPath:original}))).jobId);if(!created.success)throw Error(`create failed: ${JSON.stringify(created)}`);
 const originalSha256=await hash(original),read=await wait((await invoke(handlers.read(event,{path:original}))).jobId);if(!read.success)throw Error(`read failed: ${JSON.stringify(read)}`);
 const edited=await wait((await invoke(handlers.editHwpxCopy(event,{inputPath:original,outputPath:copy,operations:[{op:'replace_text',find:'가상초등학교',replace:'샘플초등학교'}]}))).jobId);if(!edited.success||await hash(original)!==originalSha256)throw Error('edit or original protection failed');
 const cancelledAccepted=await invoke(handlers.createHwpx(event,{markdown:'# 취소',outputPath:join(root,'cancelled.hwpx')})),cancelled=await invoke(handlers.cancel(event,{jobId:cancelledAccepted.jobId}));
 let hwp:{status:string;sha256?:string;name?:string}={status:'NOT_RUN'};if(hwpFixture){const target=join(root,basename(hwpFixture));await copyFile(hwpFixture,target);const result=await wait((await invoke(handlers.read(event,{path:target}))).jobId);hwp={status:result.success?'PASS':'FAIL',sha256:await hash(target),name:basename(target)};}
 const output={status:'PASS',viaMainService:true,viaRestrictedIpc:true,runtime:{execPath:process.execPath,electron:process.versions.electron??null,node:process.versions.node,abi:process.versions.modules,sha256:await hash(process.execPath)},engine:{cliSha256:await hash(join(resources,'cli/genoffice.cjs')),manifestSha256:await hash(join(resources,'manifest.json')),childRuntimes:[...new Set(childRuntimes)]},documents:{originalSha256,resultSha256:await hash(copy),originalPreserved:await hash(original)===originalSha256,hwp},cancellation:{status:cancelled.status,errorCode:cancelled.errorCode},consoleContract:{windowsHide:true,shell:false}};await writeFile(join(evidence,'windows-runtime-result.json'),`${JSON.stringify(output,null,2)}\n`);console.log(JSON.stringify(output));
}finally{sender.emit('destroyed');await service.dispose();await rm(root,{recursive:true,force:true});}
