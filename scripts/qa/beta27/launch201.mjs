import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,createReadStream,renameSync,existsSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Readable} from 'node:stream';
import {createHash} from 'node:crypto';
import { _electron } from 'playwright';
import assert from 'node:assert/strict';
assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
const [exe,mode]=process.argv.slice(2);
const tmp=join(process.env.RUNNER_TEMP,'engine-rc');
const profile=join(process.env.APPDATA,'BOGUNON-DESK-ELECTRON-P0');
const cacheDir=join(profile,'update-downloads');
const resultPath=join(cacheDir,'last-install-result.txt');

const [version,sha,target]=process.argv.slice(4);
const manifest=target?JSON.parse(readFileSync(join(tmp,target+'.json'))):null;
const expected=manifest?.sha256;
const watchdog=setTimeout(()=>{console.error('QA timeout');process.exit(1)},180000);
const archive=join(dirname(exe),'resources','app.asar');
const asar=createRequire(import.meta.url)('@electron/asar');
const feed=JSON.parse(asar.extractFile(archive,'update-config.json'));
const app=await _electron.launch({executablePath:exe,chromiumSandbox:true,timeout:60000});
try{
 const page=await app.firstWindow({timeout:45000});
 await page.waitForFunction(()=>window.electronWork!==undefined,undefined,{timeout:30000});
 const info=await page.evaluate(()=>window.electronP0.info());

 assert.equal(info.version,version);
 assert.equal(info.sourceSha,sha);
 assert.equal(await app.evaluate(({app})=>app.getVersion()),version);
 assert.equal(JSON.parse(asar.extractFile(archive,'package.json')).version,version);
 assert.equal(feed.channel,version.endsWith('.27')?'beta':'stable');
 console.log('Verified PE-linked running source',version,sha);
 if(mode==='fresh'){
  assert((await page.evaluate(()=>window.electronWork.account.status())).data.configured);
  assert.equal((await page.evaluate(()=>window.electronGoogleCalendar.status())).phase,'disconnected');
  console.log('Before readiness: rendered controls',await page.locator('#root button').count());
  await page.waitForFunction(()=>document.readyState==='complete'&&document.querySelector('.first-run-overlay button')!==null,undefined,{timeout:45000,polling:250});
  console.log('PASS first-run controls',await page.locator('.first-run-overlay button').count());
  await page.waitForTimeout(3000);
  assert((await page.evaluate(()=>window.electronP0.readSettings()))?.dashboard?.appearance);
  console.log('PASS renderer controls mounted and settings readable');
  console.log('PASS fresh install, production configuration, running version and source');
 }else{
 if(mode==='seed'){
 assert.equal((await page.evaluate(()=>window.electronWork.account.status())).data.configured,true);
 console.log('PASS confirmed installed configured');
 let settings;
 for(let i=0;i<40&&!settings;i++){
  await page.waitForTimeout(250);
  settings=await page.evaluate(()=>window.electronP0.readSettings());
 }
 assert(settings?.dashboard?.appearance);
 settings.dashboard.appearance.background='lavender';
 await page.evaluate(x=>window.electronP0.writeSettings(x),settings);
 const tasks=await page.evaluate(x=>window.electronWork.tasks.save(x,0),{version:1,revision:0,tasks:[{id:'6134a2e5-353b-483d-af05-28ebf3d00feb',title:'합성 검수 업무',scheduledDate:'2026-10-08',dueDate:null,priority:'normal',category:'교육',completed:false,dday:false}]});
 assert(tasks.ok);
 const first=await page.evaluate(()=>window.electronWork.finance.load());
 assert(first.ok&&first.data.income.length===0);
 const entry={id:crypto.randomUUID(),sourceName:'예시 교육연구소',incomeKind:'lecture',contractLabel:'보건교육 강의',taxCategory:'unverified',taxCategoryVerified:false,earnedOn:'2026-05-08',paidOn:'2026-05-15',grossKrw:250000,deductions:[{kind:'income_tax',amountKrw:7500}],netKrw:242500,notes:'합성 예시'}
 const created=await page.evaluate(x=>window.electronWork.finance.createIncome(x),{expected:first.data.identity,entry});
 assert(created.ok);
 assert.deepEqual(created.data.income,[entry]);
 const vault=join(profile,'work-data','bogunon-account');
 mkdirSync(vault,{recursive:true});
 const synthetic=JSON.stringify({version:1,items:{'sb-offline-test-auth-token-marker':'migration-only'}});
 const sealed=await app.evaluate(({safeStorage},s)=>safeStorage.encryptString(s).toString('base64'),synthetic);
 writeFileSync(join(vault,'session.bin'),Buffer.from(sealed,'base64'),{flag:'wx'});
 const legacy={sealed,settings,document:tasks.data.document,finance:created.data};
 writeFileSync(join(tmp,'legacy.json'),JSON.stringify(legacy));
 writeFileSync(join(profile,'check.md'),'합성 문서 보존 검수',{flag:'wx'});
 }
 const legacy=JSON.parse(readFileSync(join(tmp,'legacy.json')));
 const preserved=readFileSync(join(profile,'work-data','bogunon-account','session.bin')).toString('base64');
 assert(preserved===legacy.sealed);
 assert(await app.evaluate(({safeStorage},cipher)=>JSON.parse(safeStorage.decryptString(Buffer.from(cipher,'base64'))).items['sb-offline-test-auth-token-marker']==='migration-only',preserved));
 console.log('PASS encrypted synthetic account vault',info.version,mode);
 assert.deepEqual(await page.evaluate(()=>window.electronP0.readSettings()),legacy.settings);
 assert.deepEqual((await page.evaluate(()=>window.electronWork.tasks.load())).data.document,legacy.document);
 assert.deepEqual((await page.evaluate(()=>window.electronWork.finance.load())).data,legacy.finance);
 assert.equal(readFileSync(join(profile,'check.md'),'utf8'),'합성 문서 보존 검수');
 console.log('PASS synthetic task, finance, settings, document',info.version,mode);

 if(mode==='after'||mode==='again'||mode==='manual'){
  await page.waitForTimeout(2200);
  if(mode!=='manual'){
   assert(existsSync(resultPath+'.resolved'));
   assert.equal(JSON.parse(readFileSync(resultPath+'.resolved'))[0],'installed:'+version);
  }
  for(const win of app.windows())assert.equal(await win.locator('.sudari-update-panel,.update-card').count(),0);
  console.log('PASS no repeated update notice');
 }else if(target){
  const modules=join(tmp,'from-asar');
  mkdirSync(modules,{recursive:true});
  writeFileSync(join(modules,'package.json'),'{"type":"module"}');
  for(const name of ['update-service','update-contract','update-installer']){
   writeFileSync(join(modules,name+'.js'),asar.extractFile(archive,join('main',name+'.js')));
  }
  const load=name=>import(pathToFileURL(join(modules,name+'.js')).href);
  const {UpdateService}=await load('update-service');
  const {verifyUpdateManifest}=await load('update-contract');
  const {startVerifiedUpdateInstaller}=await load('update-installer');
  const resources=await app.evaluate(()=>process.resourcesPath);
  assert.equal(resources,dirname(archive));
  process.resourcesPath=resources;
  assert(existsSync(join(resources,'update-helper','bogunon-update-helper.exe')));
  const signed=verifyUpdateManifest(manifest,feed,info.version);
  assert.equal(signed.sha256,expected);
  assert.throws(()=>verifyUpdateManifest({...manifest,notes:manifest.notes+'!'},feed,info.version));
  const file=join(tmp,'BOGUNON-DESK-Setup-'+signed.version+'-x64.exe');
  const base=new URL('.',signed.url).href;
  const assets=['bogunon-update.json','BOGUNON-DESK-Setup-'+signed.version+'-x64.exe'].map(name=>({name,state:'uploaded',browser_download_url:base+name}));
  let handoff=false,corrupt=true;
  const parentPid=await app.evaluate(()=>process.pid);
  const service=new UpdateService({feed,enabled:true,currentVersion:info.version,cacheDir,emit:()=>{},
   fetcher:async url=>{
    if(url===feed.manifestUrl+'?per_page=100')return Response.json([{draft:false,prerelease:signed.channel==='beta',immutable:true,tag_name:'v'+signed.version,assets}]);
    if(url===base+'bogunon-update.json')return Response.json(manifest);
    assert.equal(url,signed.url);
    if(corrupt){
      const damaged=readFileSync(file);
      damaged[damaged.length-1]^=1;
      return new Response(damaged);
    }
    return new Response(Readable.toWeb(createReadStream(file)));
   },
   confirmClose:async()=>true,
   launchInstaller:async(installerPath,m)=>{
    assert.equal(createHash('sha256').update(readFileSync(installerPath)).digest('hex'),expected);
    await startVerifiedUpdateInstaller({installerPath,applicationPath:exe,resultPath,parentPid,currentVersion:info.version,nextVersion:m.version,size:m.size,sha256:m.sha256});
    handoff=true;
   }
  });
  if(mode==='same'){
    assert.equal((await service.check()).phase,'current');
    assert(!handoff);
    console.log('PASS same version remains current');
  }else{
  assert.equal((await service.check()).phase,'available');
  assert.equal((await service.download()).phase,'failed');
  assert(!handoff);
  corrupt=false;
  console.log('PASS damaged download refused, retrying');
  assert.equal((await service.download()).phase,'ready');
  const state=await service.install();
  assert.equal(state.phase,'installing',state.message);
  assert(handoff);
  console.log('PASS installed authenticated handoff',mode); }
 }
 }

} finally {
 const child=app.process();
 assert.equal(child.exitCode,null);
 const exited=new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('normal shutdown timeout')),45000);
   child.once('exit',(code,signal)=>{clearTimeout(timer);resolve([code,signal])});
 });
 await app.evaluate(({app})=>{setTimeout(()=>app.quit(),100)});
 assert.deepEqual(await exited,[0,null]);
 console.log('PASS normal exit',version,mode);
}
clearTimeout(watchdog);
process.exit(0);
