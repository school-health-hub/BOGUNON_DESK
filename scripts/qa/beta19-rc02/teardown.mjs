import {_electron,expect} from '@playwright/test';
import {PDFDocument} from 'pdf-lib';
import {PNG} from 'pngjs';
import {mkdir,writeFile,readFile,readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
const root=join(process.env.RC_PRIVATE,'newsletter-ui'),out=process.env.RC_EVIDENCE,id=randomUUID(),profile=join(root,'profile');
const store=join(profile,'test-runs',id,'user-data','poc-settings');
const env={};
for(const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[key])env[key]=process.env[key];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,NODE_ENV:'production'});
for(const p of [store,env.APPDATA,env.LOCALAPPDATA,env.TEMP])await mkdir(p,{recursive:true});
await writeFile(join(store,'onboarding.json'),'{"version":1,"completed":true}');
await writeFile(join(store,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
const results=[];
const receipt=()=>writeFile(join(out,'TEARDOWN.json'),JSON.stringify(results,null,2));
for(const reload of [true]){
 const r={reload};results.push(r);
 try{
  const app=await _electron.launch({executablePath:process.env.FINAL02_INSTALL_EXE,env,chromiumSandbox:true,timeout:60000});
  const p=await app.firstWindow();p.setDefaultTimeout(8000);
  await p.getByRole('button',{name:'나중에 설정'}).click();await p.locator('button[data-dock-item="toolbox"]').click();
  await p.getByRole('button',{name:'생활기록부 도우미',exact:true}).click();
  await expect(p.locator('[data-workspace="record-helper"]')).toBeVisible();
  r.opened=true;await receipt();
  if(reload){
   r.stage='reload';await receipt();await p.reload({waitUntil:'domcontentloaded',timeout:12000});
   r.reloadReturned=true;
   await expect(p.locator('.app-shell')).toBeVisible({timeout:20000});
   await expect(p.getByRole('button',{name:'나중에 설정'})).toBeVisible({timeout:10000});
   await p.getByRole('button',{name:'나중에 설정'}).click();
   r.workspaceInteractiveAfterReload=true;
  }
  r.stage='automation app.close';await receipt();
  let timer;
  try{
   await Promise.race([app.close(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('teardown timeout 15s')),15000);})]);
   r.stage='closed';
  }finally{clearTimeout(timer);}
 }catch(e){r.error=e.message.split('\n')[0].slice(0,160);await receipt();break;}
 await receipt();
}
console.log(JSON.stringify(results));process.exit(results.some(r=>r.error)?1:0);