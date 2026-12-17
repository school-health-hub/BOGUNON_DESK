import { _electron } from 'playwright';
import {join,dirname,normalize} from 'node:path';
import {readFileSync,writeFileSync,readdirSync,statSync,copyFileSync,existsSync,renameSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {verifyDocumentEngine} from '../../../build/electron-p0-app/main/document-engine/manifest.js';
const exe=process.argv[2],base=dirname(exe),resources=join(base,'resources'),engine=join(resources,'document-engine');
const tmp=join(process.env.RUNNER_TEMP,'engine-rc');
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const lines=f=>readFileSync('electron-p0/packaging/'+f,'utf8').trim().split(/\r?\n/);
const asar=createRequire(import.meta.url)('@electron/asar');
const archive=join(resources,'app.asar');
const notices=lines('install-notices.tsv').slice(1);
assert.equal(notices.length,76);
for(const line of notices){
 const [,,sha,path]=line.split('\t');
 const prefix='resources/app.asar/';
 const bytes=path.startsWith(prefix)?asar.extractFile(archive,normalize(path.slice(prefix.length))):readFileSync(join(base,path));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,path);
}
const entries=asar.listPackage(join(resources,'app.asar')).map(x=>x.replaceAll('\\','/').replace(/^\//,''));
assert(entries.includes('main/document-engine/installed.js'));
const excluded=lines('exclude.txt');
assert.equal(excluded.length,7);
for(const path of excluded)assert(!entries.includes(path.replace('resources/app.asar/',''))&&!existsSync(join(base,path.replace('app.asar','app.asar.unpacked'))));
assert.equal((await verifyDocumentEngine(engine)).fileCount,1500);
console.log('PASS installed notices 76 exclusions 7 engine 1500');
const pins=JSON.parse(readFileSync(join(tmp,'internal.json'))).extraMetadata.internalDocumentDigests;
assert.deepEqual(JSON.parse(asar.extractFile(archive,'package.json')).internalDocumentDigests,pins);
const legacy=JSON.parse(readFileSync(join(tmp,'legacy.json')));
if(process.argv[3]==='initial'){
 const actual=readdirSync(base,{recursive:true}).filter(f=>statSync(join(base,f)).isFile());
 writeFileSync(join(tmp,'inventory.json'),JSON.stringify({source:process.env.GITHUB_SHA,actual,entries,excluded,notices},null,2));
}
const profile=join(process.env.APPDATA,'BOGUNON-DESK-ELECTRON-P0');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function check(mode){
 const app=await _electron.launch({executablePath:exe,chromiumSandbox:true,args:[],timeout:60000});
 try{
 console.log('PASS launch',mode);
 const page=await app.firstWindow({timeout:45000});
 const docs=await app.evaluate(({app})=>app.getPath('documents'));
 const root=join(docs,'BOGUNON DESK RC');
 await page.waitForFunction(()=>window.electronDocuments!==undefined,undefined,{timeout:30000});
 const invoke=(name,arg)=>page.evaluate(([n,v])=>window.electronDocuments[n](v),[name,arg]);
 const call=async(n,v)=>{const r=await invoke(n,v);assert(r.ok,n+' '+r.error?.code);return r.data;};
 const capabilities=await call('getCapabilities');
 assert.equal(capabilities.output?.available,!['missing','tampered'].includes(mode),JSON.stringify(capabilities));
 console.log('PASS capabilities',mode);
 const info=await page.evaluate(()=>window.electronP0.info());
 assert.deepEqual(await page.evaluate(()=>window.electronP0.readSettings()),legacy.settings);
 const finance=await page.evaluate(()=>window.electronWork.finance.load());
 assert(finance.ok);
 assert.deepEqual(finance.data,legacy.finance);
 const previous=await page.evaluate(()=>window.electronWork.tasks.load());
 assert(previous.ok&&!previous.data.recovered);
 assert.deepEqual(previous.data.document,legacy.document);
 assert.equal(info.sourceSha,process.env.GITHUB_SHA);
 console.log('PASS beta.24 tasks, finance, settings, source');

 assert.equal(hash(join(profile,'rc-preserve.txt')),hash(join(tmp,'source.md')));
 if(mode==='missing'||mode==='tampered')return;
 const consumer='official-document';
 // Supply synthetic picker results only. Main still issues and consumes actual grants.
 await app.evaluate(({dialog},root)=>{
  dialog.showOpenDialog=async()=>({canceled:false,filePaths:[globalThis.rcPath||root+'/input.'+globalThis.rcExt]});
  const native=dialog.showMessageBox;
  dialog.showMessageBox=async(w,o)=>['로컬 문서 저장 승인','외부 문서 읽기 승인'].includes(o?.title)?{response:globalThis.rcDeny?0:1}:native(w,o);
  dialog.showSaveDialog=async(_w,o)=>({canceled:false,filePath:globalThis.rcSave||o.defaultPath});
 },root);
 const finish=async(job,consumer)=>{
  while(job.status==='running'){await wait(250);job=await call('getJobStatus',{consumer,jobId:job.jobId});}
  assert(job.success,job.errorCode);return job;
 };
 const input=async(ext,operation)=>{
  await app.evaluate((_,e)=>{globalThis.rcExt=e;},ext);
  return (await call('selectInput',{consumer,operation})).grantId;
 };
 const custom=join(root,'직접 검토한 일반 원고.hwpx');
 const set=opts=>app.evaluate((_,data)=>Object.assign(globalThis,data)&&true,opts);
 const request={consumer,operation:'create-hwpx'};
 const create=async markdown=>call('createHwpx',{consumer,markdown,outputGrantId:(await call('selectOutput',request)).grantId});
 const read=async path=>{
  await set({rcPath:path});
  return call('readDocument',{consumer,grantId:await input('hwpx','read-document')});
 };
 if(mode!=='initial'){
  const result=await finish(await read(custom),consumer);
  assert(result.output.text.includes(process.env.GITHUB_RUN_ID));
  console.log('PASS persistent provenance',mode);
  return;
 }
 await set({rcSave:join(tmp,'outside.hwpx')});
 assert.equal((await invoke('selectOutput',request)).ok,false);
 await set({rcSave:custom,rcDeny:true});
 const fresh='# 공개 원고\n\n안전한 예시 '+process.env.GITHUB_RUN_ID;
 assert.equal((await create(fresh)).errorCode,'CANCELLED');
 assert(!existsSync(custom));
 await set({rcDeny:false});
 assert.equal((await create('학생명: 예시')).errorCode,'INPUT_INVALID');
 const blocked=await invoke('createHwpx',{consumer,markdown:'![x](file:///outside)',outputGrantId:(await call('selectOutput',request)).grantId});
 assert.equal(blocked.ok,false);
 assert.equal(blocked.error.code,'INVALID_INPUT');
 assert(!existsSync(custom));
 const made=await finish(await create(fresh),consumer);
 assert.equal(hash(custom),made.resultSha256);
 assert.equal((await invoke('selectOutput',request)).ok,false);
 const unknown=join(root,'unapproved.hwpx');
 writeFileSync(unknown,Buffer.concat([readFileSync(custom),Buffer.from('changed')]));
 let bad=await read(unknown);
 while(bad.status==='running'){await wait(250);bad=await call('getJobStatus',{consumer,jobId:bad.jobId});}
 assert.equal(bad.errorCode,'CORRUPT_DOCUMENT');
 assert((await finish(await read(custom),consumer)).output.text.includes(process.env.GITHUB_RUN_ID));
 await set({rcPath:null,rcSave:null});
 console.log('PASS unregistered draft, custom name, cancellation, sensitive, reference, untrusted, collision and boundary');
 for(const ext of ['hwp','hwpx']){
  const file=join(docs,'외부 공문.'+ext);
  copyFileSync(join(tmp,'external.'+ext),file);
  const before=hash(file);
  assert.notEqual(before,pins[ext]);
  await set({rcDeny:true});
  let cancelled=await read(file);
  while(cancelled.status==='running'){await wait(200);cancelled=await call('getJobStatus',{consumer,jobId:cancelled.jobId});}
  assert.equal(cancelled.errorCode,'CANCELLED');
  await set({rcDeny:false});
  const result=await finish(await read(file),consumer);
  assert(result.output.text.includes('신뢰된 외부 공문 예시'));
  assert.equal(hash(file),before);
  console.log('PASS external approved read, decline and original',ext);
 }
 const outer=join(docs,'[안내] 공문 사본.hwpx');
 await set({rcSave:outer});
 const copy=await finish(await create('# [안내] 생활 수칙!\n\n신뢰된 외부 공문 예시'),consumer);
 assert.equal(hash(outer),copy.resultSha256);
 assert.equal((await invoke('selectOutput',request)).ok,false);
 await set({rcSave:null,rcPath:null});
 console.log('PASS bracketed title and custom save in Documents');
 const operation='edit-hwpx-copy';
 const grant=await call('selectOutput',{consumer,operation});
 await set({rcPath:custom});
 const edited=await finish(await call('editHwpxCopy',{consumer,inputGrantId:await input('hwpx',operation),outputGrantId:grant.grantId,operations:[{op:'replace_text',find:'안전한 예시',replace:'수정한 예시'}]}),consumer);
 assert.equal(hash(join(root,grant.name)),edited.resultSha256);
 assert.equal(hash(custom),made.resultSha256);
 console.log('PASS copy');
 for(const consumer of ['official-document','general-writer','newsletter','sudari']){
  const request={consumer,operation:'create-hwpx'};
  const g=await call('selectOutput',request);
  const file=consumer==='official-document'?'official.md':consumer==='newsletter'?'newsletter.md':'source.md';
  const created=await finish(await call('createHwpx',{consumer,markdown:readFileSync(join(tmp,file),'utf8')+'\n'+process.env.GITHUB_RUN_ID,outputGrantId:g.grantId}),consumer);
  assert.equal(hash(join(root,g.name)),created.resultSha256);
  assert.equal((await invoke('selectOutput',request)).ok,false);
  console.log('PASS create and collision',consumer);
 }
 }finally{await app.close();}
}
async function inspect(mode){
 try{await check(mode);}catch(error){console.error('FAIL',mode,error);process.exitCode=1;}
}
await inspect(process.argv[3]);
if(process.argv[3]==='initial'){
 const manifest=join(engine,'manifest.json');
 renameSync(manifest,manifest+'.hold');
 try{await inspect('missing');}finally{renameSync(manifest+'.hold',manifest);}
 const notice=join(engine,'licenses','NOTICE.txt');
 copyFileSync(notice,join(tmp,'original.txt'));
 copyFileSync(join(tmp,'source.md'),notice);
 try{await inspect('tampered');}finally{copyFileSync(join(tmp,'original.txt'),notice);}
 await inspect('restart');
}
