import { _electron, expect } from '@playwright/test';
import { join } from 'node:path';
import { writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
const out=process.env.RC_EVIDENCE,root=join(process.env.RC_PRIVATE,'tools-qa'),profile=join(root,'profile'),id=randomUUID();
for(const p of [profile,join(root,'appdata'),join(root,'localappdata'),join(root,'temp'),join(profile,'test-runs',id,'user-data','poc-settings')])await mkdir(p,{recursive:true});
const settings=join(profile,'test-runs',id,'user-data','poc-settings');
{
 await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
 await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
}
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});
const results=[];
let app;
try{
 app=await _electron.launch({executablePath:process.env.FINAL02_INSTALL_EXE,env,chromiumSandbox:true,timeout:45000});
 const page=await app.firstWindow({timeout:20000});
 page.setDefaultTimeout(8000);
 page.setDefaultNavigationTimeout(15000);
 await expect(page.locator('.app-shell')).toBeVisible({timeout:20000});
 await page.screenshot({path:join(out,'workspace.png')});
 for(const [name,id] of [['공문작업실','official'],['보건소식지 제작소','newsletter'],['품의 도우미','purchase'],['교육영상 찾기','finder'],['물품관리','inventory'],['MY FINANCE','finance'],['생활기록부 도우미','record-helper']]){
  try{
   if(process.env.RC_PURCHASE_ONLY==='1' && id!=='purchase')continue;
   const dismiss=page.getByRole('button',{name:'나중에 설정',exact:true});
   await dismiss.waitFor({state:'visible',timeout:6000}).catch(()=>{});
   if(await dismiss.isVisible())await dismiss.click();
   await page.locator('button[data-dock-item="toolbox"]').click({timeout:6000});
   await page.getByRole('dialog',{name:'업무 도구',exact:true}).getByRole('button',{name,exact:true}).click({timeout:5000});
   const surface=id==='purchase'?page.getByRole('dialog',{name:'품의 도우미',exact:true}):page.locator('[data-workspace="'+id+'"]:visible').first();
   await expect(surface).toBeVisible({timeout:15000});
   if(!(await surface.innerText()).trim())throw Error('Empty workspace');
   await page.screenshot({path:join(out,'tool-'+id+'.png')});results.push({name,result:'PASS'});
  }catch(error){results.push({name,result:'NOT VERIFIED',reason:error.message.split('\n')[0].slice(0,240)});}
  await writeFile(join(out,'TOOLS.json'),JSON.stringify(results));
  console.log(name+': '+results.at(-1).result);
  if(process.env.RC_PURCHASE_ONLY==='1'){await page.getByRole('button',{name:'품의 도우미 닫기'}).click({timeout:5000});break;}
  await page.reload({waitUntil:'domcontentloaded',timeout:10000});
 }
}finally{
 if(app){
  const timer=setTimeout(()=>{const child=app.process();if(child.exitCode===null)child.kill();},15000);
  try{await app.close();}finally{clearTimeout(timer);}
 }
 await writeFile(join(out,'TOOLS.json'),JSON.stringify(results));
}
if(results.some(x=>x.result!=='PASS'))process.exitCode=1;
