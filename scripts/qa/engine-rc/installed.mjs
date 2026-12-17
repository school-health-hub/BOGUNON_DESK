import { _electron } from 'playwright';
import {join,dirname,normalize} from 'node:path';
import {readFileSync,copyFileSync,existsSync,renameSync} from 'node:fs';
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
 assert.equal(info.onboardingComplete,false);
 const previous=await page.evaluate(()=>window.electronWork.tasks.load());
 assert(previous.ok&&!previous.data.recovered);
 assert.deepEqual(previous.data.document,JSON.parse(readFileSync(join(tmp,"legacy.json"))));
 assert.equal(info.sourceSha,process.env.GITHUB_SHA);
 console.log('PASS beta.24 task identity, settings and source');
 assert.equal(readFileSync(join(profile,'rc-preserve.txt'),'utf8').trim(),'synthetic');
 if(mode!=='initial')return;
 const consumer='official-document';
 // Supply synthetic picker results only. Main still issues and consumes actual grants.
 await app.evaluate(({dialog},root)=>{
  dialog.showOpenDialog=async()=>({canceled:false,filePaths:[root+'/input.'+globalThis.rcExt]});
  dialog.showSaveDialog=async(_w,o)=>({canceled:false,filePath:o.defaultPath});
 },root);
 const finish=async(job,consumer)=>{
  while(job.status==='running'){await wait(250);job=await call('getJobStatus',{consumer,jobId:job.jobId});}
  assert(job.success,job.errorCode);return job;
 };
 const input=async(ext,operation)=>{
  await app.evaluate((_,e)=>{globalThis.rcExt=e;},ext);
  return (await call('selectInput',{consumer,operation})).grantId;
 };
 for(const ext of ['hwp','hwpx']){
  const file=join(root,'input.'+ext);
  copyFileSync(join(tmp,'sample.'+ext),file);
  const result=await finish(await call('readDocument',{consumer,grantId:await input(ext,'read-document')}),consumer);
  assert(result.output.text.includes('가상초등학교'));
  assert.equal(hash(file),pins[ext]);
  console.log('PASS read',ext);
 }
 const operation='edit-hwpx-copy';
 const grant=await call('selectOutput',{consumer,operation});
 const edited=await finish(await call('editHwpxCopy',{consumer,inputGrantId:await input('hwpx',operation),outputGrantId:grant.grantId,operations:[{op:'replace_text',find:'가상초등학교',replace:'예시초등학교'}]}),consumer);
 assert.equal(hash(join(root,grant.name)),edited.resultSha256);
 assert.equal(hash(join(root,'input.hwpx')),pins.hwpx);
 console.log('PASS copy');
 for(const consumer of ['official-document','general-writer','newsletter','sudari']){
  const request={consumer,operation:'create-hwpx'};
  const g=await call('selectOutput',request);
  const file=consumer==='official-document'?'official.md':consumer==='newsletter'?'newsletter.md':'source.md';
  const created=await finish(await call('createHwpx',{consumer,markdown:readFileSync(join(tmp,file),'utf8'),outputGrantId:g.grantId}),consumer);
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
