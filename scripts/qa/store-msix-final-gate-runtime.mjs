import {pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const [tools,exe,root,out,phase]=process.argv.slice(2);
const {_electron}=await import(pathToFileURL(join(resolve(tools),'node_modules/@playwright/test/index.mjs')).href);
const result={phase,status:'FAIL',scope:'WINDOWS X64 INSTALLED MSIX DEFAULT STORE PROFILE ON DISPOSABLE QA VM',liveAuth:'NOT RUN'};
let app;
try{
 const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS','APPDATA','LOCALAPPDATA'])if(process.env[k])env[k]=process.env[k];
 await mkdir(join(root,'temp'),{recursive:true});
 app=await _electron.launch({executablePath:exe,chromiumSandbox:true,env:{...env,NODE_ENV:'production',ELECTRON_P0_DEV_URL:'',TEMP:join(root,'temp'),TMP:join(root,'temp')},timeout:60000});
 result.pid=app.process().pid;
 const paths=await app.evaluate(({app})=>({windowsStore:process.windowsStore===true,userData:app.getPath('userData'),appData:app.getPath('appData'),sessionData:app.getPath('sessionData')}));
 assert(paths.windowsStore,'Missing installed package identity');
 assert(paths.userData.toUpperCase().endsWith('BOGUNON-DESK-ELECTRON-P0-STORE'),'Unexpected default Store profile');
 assert(!paths.userData.includes('test-runs'),'QA override must not replace default storage experiment');
 Object.assign(result,{packageIdentity:true,paths,profileIsStore:true});
 const page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronWork&&!!window.electronP0,{timeout:30000});
 const checks=await page.evaluate(async()=>({financeAbsent:!Object.hasOwn(window.electronWork,'finance'),sourceSha:(await window.electronP0.info()).sourceSha}));
 assert(checks.financeAbsent);assert.equal(checks.sourceSha,'19816a6f13ff3e0659b0ce8f301ee0f93a5ce522');Object.assign(result,checks);
 result.financeHandlersAbsent=await app.evaluate(({ipcMain})=>![...ipcMain._invokeHandlers.keys()].some(x=>x.startsWith('p2:finance:')));assert(result.financeHandlersAbsent);
 const saved=await page.evaluate(async phase=>{
  const api=window.electronWork.events,r=await api.load();if(!r.ok)throw Error('Event load failed');
  const id='2b603db3-b81d-4946-972c-bddfa24c0227';
  if(phase==='first'){
   if(r.data.document.events.length)throw Error('Default Store profile unexpectedly contains data');
   const s=await api.save({event:{id,title:'SYNTHETIC FINAL GATE QA',startDate:'2026-12-03',endDate:'2026-12-03',startTime:null,endTime:null,allDay:true,description:'Disposable QA only',location:'',category:'행사'},expectedRevision:r.data.document.revision,expectedUpdatedAt:null});
   if(!s.ok)throw Error('Synthetic save failed');
   return {save:true,count:s.data.document.events.length};
  }
  return {present:r.data.document.events.some(x=>x.id===id),count:r.data.document.events.length};
 },phase);
 if(phase==='restart')assert(saved.present,'Normal restart lost synthetic data');
 result.data=saved;
 result.eventFile=join(paths.userData,'work-data','local-events','events.json');
 result.eventSha256=await app.evaluate(({app})=>{
  const fs=process.getBuiltinModule('fs'),path=process.getBuiltinModule('path'),crypto=process.getBuiltinModule('crypto');
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(app.getPath('userData'),'work-data','local-events','events.json'))).digest('hex');
 }).catch(()=>null);
 await page.screenshot({path:join(out,'x64-'+phase+'.png')});
 const closed=app.waitForEvent('close',{timeout:15000});await app.evaluate(({app})=>app.quit()).catch(()=>{});await closed;app=null;
 result.normalExit=true;result.status='PASS';
}catch(e){result.reason=String(e.message).slice(0,400);}
finally{if(app)await app.close().catch(()=>{});await writeFile(join(out,'X64-'+phase+'.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));}
if(result.status!=='PASS')process.exitCode=1;
