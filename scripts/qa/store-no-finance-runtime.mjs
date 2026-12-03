import { _electron as electron } from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const [exe,privateRoot,exportRoot]=process.argv.slice(2);
const runId='7346da22-130c-4879-9ad4-d20f995c40f4';
const qaRoot=join(privateRoot,'profile');
const userData=join(qaRoot,'store-channel','test-runs',runId,'user-data');
await mkdir(join(userData,'work-data'),{recursive:true});
for(const path of [join(qaRoot,'store-channel','app-data'),join(userData,'chromium'),join(privateRoot,'temp'),join(privateRoot,'localappdata'),join(privateRoot,'appdata')])await mkdir(path,{recursive:true});
const result={scope:'WINDOWS ELECTRON UNPACKED STORE BUILD, NOT INSTALLED MSIX',installedMsix:'NOT RUN',liveAuth:'NOT RUN'};
let app;
try{
 const runtimeEnv={};
 for(const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[key])runtimeEnv[key]=process.env[key];
 app=await electron.launch({executablePath:exe,chromiumSandbox:true,env:{...runtimeEnv,RUNNER_TEMP:privateRoot,NODE_ENV:'production',ELECTRON_P0_DEV_URL:'',ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:qaRoot,ELECTRON_P0_TEST_RUN:runId,APPDATA:join(privateRoot,'appdata'),LOCALAPPDATA:join(privateRoot,'localappdata'),TEMP:join(privateRoot,'temp'),TMP:join(privateRoot,'temp')},timeout:60000});
 const page=await app.firstWindow();await page.waitForFunction(()=>Boolean(window.electronWork&&window.electronP0),{timeout:30000});
 const checks=await page.evaluate(async()=>{
  const w=window;
  const info=await w.electronP0.info();
  const update=await w.electronP0.updates.status();
  let blocked=false;try{await w.electronP0.updates.download();}catch{blocked=true;}
  return {financeAbsent:!Object.hasOwn(w.electronWork,'finance'),updateUnavailable:update.phase==='unavailable',downloadBlocked:blocked,
   calendar:!!w.electronGoogleCalendar&&!!w.electronBogunonCalendar,folders:!!w.electronWork.workFolders,documents:!!w.electronWork.officialDocument,
   profileIsolated:info.userData.includes('store-channel'),sourceSha:info.sourceSha};
 });
 if(!checks.financeAbsent||!checks.updateUnavailable||!checks.downloadBlocked||!checks.calendar||!checks.folders||!checks.documents||!checks.profileIsolated||checks.sourceSha!==process.env.GITHUB_SHA)throw Error('Store runtime boundary failure');
 Object.assign(result,checks,{sourceMatches:true});
 result.syntheticDpapi=await app.evaluate(({safeStorage})=>{if(!safeStorage.isEncryptionAvailable())return false;const value='STORE-SYNTHETIC-DPAPI';return safeStorage.decryptString(safeStorage.encryptString(value))===value;});
 if(!result.syntheticDpapi)throw Error('Synthetic Windows DPAPI check failed');
 result.financeHandlersAbsent=await app.evaluate(({ipcMain})=>![...ipcMain._invokeHandlers.keys()].some(k=>k.startsWith('p2:finance:')));
 if(!result.financeHandlersAbsent)throw Error('Finance Main handlers registered');
 await page.setViewportSize({width:900,height:680});
 const toolbox=page.locator('[data-dock-item="toolbox"]').first();
 if(await toolbox.isVisible()){
  await toolbox.click();
  await page.waitForTimeout(300);
  if(await page.getByText('MY FINANCE',{exact:true}).count())throw Error('Finance UI exposed');
  result.toolbox='PASS: actual UI click; Finance absent';
 }else result.toolbox='NOT RUN: toolbox button not visible';
 await page.screenshot({path:join(exportRoot,'store-900x680.png')});
 result.status='PASS';
 const closed=app.waitForEvent('close',{timeout:15000});
 await app.evaluate(({app})=>app.quit()).catch(error=>{if(!/closed|destroyed|Target/i.test(error.message))throw error;});
 await closed;result.normalExit=true;app=null;
}finally{
 if(app){await app.close();result.normalExit=false;}
 await writeFile(join(exportRoot,'STORE-RUNTIME.json'),JSON.stringify(result,null,2));
}
