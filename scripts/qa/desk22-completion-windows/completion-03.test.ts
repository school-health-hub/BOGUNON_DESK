import {createHash,randomUUID} from 'node:crypto';
import {lstat,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {expect,it} from 'vitest';
import {DocumentProcessingService} from '../../../electron-p0/main/document-engine/service.js';
import {runDocumentEngine} from '../../../electron-p0/main/document-engine/process.js';

const root=process.env.ELECTRON_P0_QA_ROOT!;
const alternate=process.env.DESK22_QA_SECOND_VOLUME;
const scratch=join(root,'engine-scratch');
const markdown='# 합성 문서\n\n| 항목 | 값 |\n| --- | --- |\n| 확인 | 합성 본문 |';
const digest=async(path:string)=>createHash('sha256').update(await readFile(path)).digest('hex');

it('checks A2 at the engine boundary, publication, and restart quarantine',async()=>{
 const roots=alternate?[root,alternate]:[root];
 let launches=0;
 const open=()=>new DocumentProcessingService({
  runtimePath:resolve('node_modules/electron/dist/electron.exe'),
  resourcesRoot:resolve('electron-p0/resources/document-engine'),
  allowedRoots:roots,tempRoot:scratch,
  run:options=>{launches++;return runDocumentEngine(options);},
 });
 const complete=async(service:DocumentProcessingService,jobId:string)=>{
  let result=service.getJobStatus({jobId});
  for(let poll=0;result.status==='running'&&poll<350;poll++){
   await new Promise(resolve=>setTimeout(resolve,100));
   result=service.getJobStatus({jobId});
  }
  expect(result.status).not.toBe('running');
  return result;
 };
 const marker=join(root,'synthetic-resource.txt');
 const blocked=join(root,'blocked.hwpx');
 await writeFile(marker,'synthetic marker',{flag:'wx'});
 const service=open();
 const source=join(root,'합성 원본.hwpx');
 let sourceHash='';
 try{
  expect((await service.getCapabilities()).success).toBe(true);
  for(const reference of [
   '![합성](./synthetic-resource.txt)',
   '![합성](https://example.invalid/synthetic.png)',
   '[합성](file:///synthetic-resource.txt)',
  ]){
   expect(await service.createHwpx({markdown:reference,outputPath:blocked})).toMatchObject({success:false,errorCode:'INPUT_INVALID'});
  }
  expect(launches).toBe(0);
  await expect(lstat(blocked)).rejects.toMatchObject({code:'ENOENT'});
  const created=await complete(service,(await service.createHwpx({markdown,outputPath:source})).jobId);
  expect(created.success).toBe(true);
  expect(launches).toBe(2);
  sourceHash=await digest(source);
  expect(sourceHash).toBe(created.resultSha256);
  expect(await readdir(scratch)).toEqual([]);
  console.log('A2 reference rejection before child launch and actual Electron conversion/reopen: PASS');
  if(alternate){
   const a=await lstat(root,{bigint:true}),b=await lstat(alternate,{bigint:true});
   expect(a.dev).not.toBe(b.dev);
   const output=join(alternate,'교차 볼륨 사본.hwpx');
   const before=launches;
   const result=await complete(service,(await service.editHwpxCopy({inputPath:source,outputPath:output,operations:[{op:'replace_text',find:'합성 본문',replace:'검증 원고'}]})).jobId);
   expect(result.success).toBe(false);
   expect(result.errorCode).not.toBe('ENGINE_UNAVAILABLE');
   expect(launches-before).toBe(2);
   await expect(lstat(output)).rejects.toMatchObject({code:'ENOENT'});
   expect(await digest(source)).toBe(sourceHash);
   expect(await readdir(scratch)).toEqual([]);
   console.log('Distinct Windows volumes, no destination, unchanged original, empty scratch: PASS',result.errorCode);
  }else console.log('Cross-volume publication: BLOCKED (no distinct writable volume)');
 }finally{await service.dispose();}

 const orphan=join(scratch,`document-${randomUUID()}-synthetic`);
 await mkdir(orphan);
 const orphanMarker=join(orphan,'synthetic.orphan');
 await writeFile(orphanMarker,'retained',{flag:'wx'});
 const before=launches,restarted=open(),output=join(root,'restart.hwpx');
 try{
  const result=await complete(restarted,(await restarted.createHwpx({markdown,outputPath:output})).jobId);
  expect(result).toMatchObject({success:false,errorCode:'TERMINATION_FAILED'});
  expect((await restarted.getCapabilities()).success).toBe(false);
  expect(launches).toBe(before);
  await expect(lstat(output)).rejects.toMatchObject({code:'ENOENT'});
  expect(await readFile(orphanMarker,'utf8')).toBe('retained');
  expect(await digest(source)).toBe(sourceHash);
  console.log('New service instance preserves pre-existing scratch and refuses work without spawning: PASS');
 }finally{await restarted.dispose();}
},120_000);
