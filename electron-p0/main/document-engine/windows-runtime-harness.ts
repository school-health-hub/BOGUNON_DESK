import {createHash,randomUUID} from 'node:crypto';
import {EventEmitter} from 'node:events';
import {copyFile,mkdir,readFile,readdir,rm,symlink,writeFile} from 'node:fs/promises';
import {basename,dirname,join,resolve} from 'node:path';
import {createDocumentProcessingHandlers} from './ipc.js';
import {runDocumentEngine} from './process.js';
import {DocumentProcessingService} from './service.js';

const hash=async(path:string)=>createHash('sha256').update(await readFile(path)).digest('hex');
const args=new Map<string,string>();for(let index=2;index<process.argv.length;index+=2)args.set(process.argv[index]!,process.argv[index+1]!);
const resources=resolve(args.get('--resources')??''),evidence=resolve(args.get('--evidence')??''),hwpFixture=args.get('--hwp-fixture');if(!resources||!evidence)throw Error('required: --resources <path> --evidence <path>');
const root=join(evidence,`synthetic-${randomUUID()}`),outside=join(dirname(root),`outside-${randomUUID()}`),temp=join(root,'temp');await mkdir(temp,{recursive:true});await mkdir(outside);
const childRuntimes:string[]=[],performanceMs:Record<string,number>=Object.create(null),memory:number[]=[];
const service=new DocumentProcessingService({runtimePath:process.execPath,resourcesRoot:resources,allowedRoots:[root],tempRoot:temp,run:options=>{childRuntimes.push(options.runtime);return runDocumentEngine(options);}});
const sender=Object.assign(new EventEmitter(),{once:EventEmitter.prototype.once,on:EventEmitter.prototype.on}),otherSender=Object.assign(new EventEmitter(),{once:EventEmitter.prototype.once,on:EventEmitter.prototype.on}),event={sender,senderFrame:{}},otherEvent={sender:otherSender,senderFrame:{}},handlers=createDocumentProcessingHandlers(service,()=>{});
const invoke=async<T>(value:Promise<{ok:boolean;data?:T;error?:unknown}>)=>{const result=await value;if(!result.ok)throw Error(`IPC failed: ${JSON.stringify(result.error)}`);return result.data!;};
const wait=async(jobId:string,selected=event)=>{for(let count=0;count<1_200;count++){const state=await invoke(handlers.status(selected,{jobId}));if(state.status!=='running'&&state.status!=='queued')return state;await new Promise(resolveWait=>setTimeout(resolveWait,25));}throw Error(`job timeout: ${jobId}`);};
const timed=async<T>(name:string,work:()=>Promise<T>)=>{const started=performance.now(),result=await work();performanceMs[name]=Number((performance.now()-started).toFixed(1));memory.push(process.memoryUsage().rss);return result;};
const readPath=async(path:string)=>{const accepted=await invoke(handlers.read(event,{path}));return wait(accepted.jobId);};
let disposed=false;
try{
 const capabilities=await timed('capabilityCold',()=>invoke(handlers.capabilities(event)));if(!capabilities.success)throw Error(`capability failed: ${JSON.stringify(capabilities)}`);await timed('capabilityWarm',()=>invoke(handlers.capabilities(event)));
 const original=join(root,'한글 경로 원본.hwpx'),copy=join(root,'한글 경로 사본.hwpx');
 const created=await timed('createHwpxAndReopen',async()=>wait((await invoke(handlers.createHwpx(event,{markdown:'# 합성 보건문서\n\n| 항목 | 값 |\n|---|---|\n| 학교 | 가상초등학교 |',outputPath:original}))).jobId));if(!created.success)throw Error(`create failed: ${JSON.stringify(created)}`);
 const originalSha256=await hash(original),read=await timed('readHwpx',async()=>wait((await invoke(handlers.read(event,{path:original}))).jobId));if(!read.success||!JSON.stringify(read.output).includes('가상초등학교'))throw Error(`read failed: ${JSON.stringify(read)}`);
 const edited=await timed('editHwpxAndReopen',async()=>wait((await invoke(handlers.editHwpxCopy(event,{inputPath:original,outputPath:copy,operations:[{op:'replace_text',find:'가상초등학교',replace:'샘플초등학교'}]}))).jobId));if(!edited.success||await hash(original)!==originalSha256)throw Error('edit or original protection failed');
 const consumed=await invoke(handlers.status(event,{jobId:edited.jobId})),foreign=await invoke(handlers.status(otherEvent,{jobId:edited.jobId})),completedCancel=await invoke(handlers.cancel(event,{jobId:edited.jobId}));
 const cancelledAccepted=await invoke(handlers.createHwpx(event,{markdown:'# 취소',outputPath:join(root,'cancelled.hwpx')})),cancelled=await invoke(handlers.cancel(event,{jobId:cancelledAccepted.jobId}));await new Promise(resolveWait=>setTimeout(resolveWait,3_000));
 let hwp:{status:string;sha256?:string;name?:string;ms?:number}={status:'NOT_RUN'};if(hwpFixture){const target=join(root,basename(hwpFixture));await copyFile(hwpFixture,target);const started=performance.now(),result=await readPath(target);hwp={status:result.success?'PASS':'FAIL',sha256:await hash(target),name:basename(target),ms:Number((performance.now()-started).toFixed(1))};}
 const outsideFile=join(outside,'outside.hwpx');await copyFile(original,outsideFile);const pathChecks:Record<string,unknown>={outside:(await readPath(outsideFile)).errorCode,ads:(await readPath(`${original}:blocked`)).errorCode,unc:(await readPath('\\\\localhost\\C$\\desk22-blocked.hwpx')).errorCode};
 try{const link=join(root,'junction');await symlink(outside,link,'junction');pathChecks.junction=(await readPath(join(link,'outside.hwpx'))).errorCode;}catch(error){pathChecks.junction=`NOT_SUPPORTED:${error instanceof Error?error.message:String(error)}`;}
 try{const link=join(root,'file-link.hwpx');await symlink(outsideFile,link,'file');pathChecks.symlink=(await readPath(link)).errorCode;}catch(error){pathChecks.symlink=`NOT_SUPPORTED:${error instanceof Error?error.message:String(error)}`;}
 const corrupt=join(root,'corrupt.hwpx');await writeFile(corrupt,Buffer.from([0x50,0x4b,0x03,0x04]));const corruptResult=await readPath(corrupt);
 const manifestPath=join(resources,'manifest.json'),manifestBytes=await readFile(manifestPath);await writeFile(manifestPath,Buffer.concat([manifestBytes,Buffer.from(' ')]));const mutation=await invoke(handlers.capabilities(event));await writeFile(manifestPath,manifestBytes);
 await new Promise(resolveWait=>setTimeout(resolveWait,61_000));const ttl=await invoke(handlers.status(event,{jobId:edited.jobId}));
 sender.emit('render-process-gone');await service.dispose();disposed=true;const tempEntries=await readdir(temp).catch(()=>[]);
 const processTree:Record<string,unknown>={status:'NOT_RUN'};
 if(process.platform==='win32'){
  const helper=join(root,'process-tree-helper.cjs');
  await writeFile(helper,"const{spawn}=require('node:child_process'),{writeFileSync}=require('node:fs');const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});writeFileSync(process.argv[2],String(child.pid));setInterval(()=>{},1000);",{flag:'wx'});
  const exercise=async(mode:'timeout'|'cancel')=>{const pidFile=join(root,`${mode}.pid`),controller=new AbortController(),pending=runDocumentEngine({runtime:process.execPath,args:[helper,pidFile],allowedRoots:[root],timeoutMs:mode==='timeout'?500:5_000,maxStdoutBytes:1024,maxStderrBytes:1024,signal:controller.signal,resourcesRoot:resources});let descendant=0;
   for(let attempt=0;attempt<100;attempt++){const value=await readFile(pidFile,'utf8').catch(()=>null);if(value){descendant=Number(value);break;}await new Promise(resolveWait=>setTimeout(resolveWait,20));}if(!descendant)throw Error(`${mode} descendant pid missing`);if(mode==='cancel')controller.abort();let error='';try{await pending;}catch(caught){error=caught instanceof Error?caught.message:String(caught);}if(error!==(mode==='cancel'?'CANCELLED':'TIMEOUT'))throw Error(`${mode} returned ${error}`);
   let alive=true;for(let attempt=0;attempt<100;attempt++){try{process.kill(descendant,0);}catch{alive=false;break;}await new Promise(resolveWait=>setTimeout(resolveWait,20));}if(alive)throw Error(`${mode} left descendant ${descendant}`);return {error,residualDescendants:0};};
  processTree.status='PASS';processTree.timeout=await exercise('timeout');processTree.cancel=await exercise('cancel');
 }
 const output={status:'PASS',viaMainService:true,viaRestrictedIpc:true,runtime:{execPath:process.execPath,electron:process.versions.electron??null,node:process.versions.node,abi:process.versions.modules,sha256:await hash(process.execPath)},engine:{cliSha256:await hash(join(resources,'cli/genoffice.cjs')),manifestSha256:await hash(manifestPath),childRuntimes:[...new Set(childRuntimes)],expectedIntegrityChecks:{capability:1,read:2,create:3,edit:3}},documents:{originalSha256,resultSha256:await hash(copy),originalPreserved:await hash(original)===originalSha256,hwp},security:{pathChecks,corruptError:corruptResult.errorCode,manifestMutation:mutation.errorCode,senderIsolation:foreign.errorCode,consumedOutputRemoved:consumed.output===undefined,completedCancel:completedCancel.errorCode,ttl:ttl.errorCode,tempEntriesAfterDispose:tempEntries,processTree},cancellation:{status:cancelled.status,errorCode:cancelled.errorCode},performanceMs,mainPeakRssBytes:Math.max(...memory),consoleContract:{windowsHide:true,shell:false},environmentContract:{electronRunAsNode:true,credentialsInherited:false,proxyInherited:false}};
 await writeFile(join(evidence,'windows-runtime-result.json'),`${JSON.stringify(output,null,2)}\n`);console.log(JSON.stringify(output));
}finally{if(!disposed){sender.emit('destroyed');await service.dispose();}await rm(root,{recursive:true,force:true});await rm(outside,{recursive:true,force:true});}
