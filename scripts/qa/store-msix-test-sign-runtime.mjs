import {pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const [tools,exe,root,out,phase]=process.argv.slice(2);
const {_electron}=await import(pathToFileURL(join(resolve(tools),'node_modules/@playwright/test/index.mjs')).href);
const runId='7346da22-130c-4879-9ad4-d20f995c40f4',qaRoot=join(root,'profile');
const userData=join(qaRoot,'store-channel','test-runs',runId,'user-data');
for(const p of [join(qaRoot,'store-channel','app-data'),join(userData,'chromium'),join(userData,'work-data'),join(root,'temp'),join(root,'localappdata'),join(root,'appdata')])await mkdir(p,{recursive:true});
const result={phase,sourceSha:'19816a6f13ff3e0659b0ce8f301ee0f93a5ce522',scope:'INSTALLED MSIX EXECUTABLE: PACKAGE IDENTITY REQUIRED',status:'FAIL',liveAuth:'NOT RUN'};
let app;
try {
 const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
 app=await _electron.launch({executablePath:exe,chromiumSandbox:true,env:{...env,RUNNER_TEMP:root,NODE_ENV:'production',ELECTRON_P0_DEV_URL:'',ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:qaRoot,ELECTRON_P0_TEST_RUN:runId,APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp')},timeout:60000});
 result.pid=app.process().pid;
 const paths=await app.evaluate(({app})=>({windowsStore:process.windowsStore===true,userData:app.getPath('userData'),appData:app.getPath('appData'),sessionData:app.getPath('sessionData')}));
 result.packageIdentity=paths.windowsStore;
 assert(paths.windowsStore,'Installed path launch did not acquire package identity');
 for(const key of ['userData','appData','sessionData'])assert(resolve(paths[key]).toLowerCase().startsWith(resolve(root).toLowerCase()+'\\'),'Sensitive path escaped QA root');
 result.pathsIsolated=true;
 const page=await app.firstWindow();await page.waitForFunction(()=>Boolean(window.electronWork&&window.electronP0),{timeout:30000});
 const checks=await page.evaluate(async()=>{
  const info=await window.electronP0.info();let updateBlocked=false;try{await window.electronP0.updates.download();}catch{updateBlocked=true;}
  return {sourceSha:info.sourceSha,financeAbsent:!Object.hasOwn(window.electronWork,'finance'),googleBridge:!!window.electronGoogleCalendar,bogunonBridge:!!window.electronBogunonCalendar,updateBlocked};
 });
 assert.equal(checks.sourceSha,result.sourceSha);assert(checks.financeAbsent&&checks.googleBridge&&checks.bogunonBridge&&checks.updateBlocked);Object.assign(result,checks);
 result.financeHandlersAbsent=await app.evaluate(({ipcMain})=>![...ipcMain._invokeHandlers.keys()].some(k=>k.startsWith('p2:finance:')));
 assert(result.financeHandlersAbsent);
 result.dpapi=await app.evaluate(({safeStorage})=>safeStorage.isEncryptionAvailable()&&safeStorage.decryptString(safeStorage.encryptString('SYNTHETIC-MSIX'))==='SYNTHETIC-MSIX');assert(result.dpapi);
 const persisted=await page.evaluate(async(phase)=>{
  const api=window.electronWork.events;const loaded=await api.load();if(!loaded.ok)return {ok:false};
  const id='7bb36341-76cc-4ae6-bc28-79ba73c08f65';
  if(phase==='first'){
   const saved=await api.save({event:{id,title:'SYNTHETIC MSIX QA',startDate:'2026-12-03',endDate:'2026-12-03',startTime:null,endTime:null,allDay:true,description:'QA only',location:'',category:'행사'},expectedRevision:loaded.data.document.revision,expectedUpdatedAt:null});
   return {ok:saved.ok};
  }
  return {ok:loaded.data.document.events.some(e=>e.id===id)};
 },phase);
 assert(persisted.ok,'Synthetic persistence failed');result.syntheticSaveOrRestore=true;
 await page.screenshot({path:join(out,'installed-'+phase+'.png')});
 const closed=app.waitForEvent('close',{timeout:15000});await app.evaluate(({app})=>app.quit()).catch(()=>{});await closed;app=null;result.normalExit=true;result.status='PASS';
} catch(error){result.reason=String(error.message).replace(/[A-Z]:\\[^\n]+/gi,'[private path]').slice(0,350);}
finally {if(app)await app.close().catch(()=>{});await writeFile(join(out,'RUNTIME-'+phase+'.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));}

if(result.status!=='PASS')process.exitCode=1;
