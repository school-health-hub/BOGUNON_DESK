import { _electron, expect } from '@playwright/test';
import { join } from 'node:path';
import { writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
const out=process.env.RC_EVIDENCE,profile=join(process.env.RC_PRIVATE,'tool-profile');
await mkdir(profile,{recursive:true});
const env={};for(const key of ['PATH','WINDIR','SystemRoot','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[key])env[key]=process.env[key];
Object.assign(env,{APPDATA:profile,LOCALAPPDATA:profile,TEMP:profile,TMP:profile,ELECTRON_P0_TEST_RUN:randomUUID(),ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_QA_PROFILE:'1',NODE_ENV:'production'});
const results=[];
let app;
try{
 app=await _electron.launch({executablePath:process.env.FINAL02_INSTALL_EXE,env,chromiumSandbox:true,timeout:45000});
 const page=await app.firstWindow();
 await expect(page.getByRole('navigation',{name:'주요 기능'})).toBeVisible();
 const later=page.getByRole('button',{name:'나중에 설정'});
 if(await later.isVisible())await later.click();
 await page.screenshot({path:join(out,'workspace.png')});
 for(const [name,id] of [['공문작업실','official'],['보건소식지 제작소','newsletter'],['품의 도우미','purchase'],['교육영상 찾기','finder'],['물품관리','inventory'],['MY FINANCE','finance'],['생활기록부 도우미','record-helper']]){
  try{
   await page.getByRole('button',{name:'전체 업무 도구',exact:true}).click({timeout:5000});
   await page.getByRole('dialog',{name:'업무 도구',exact:true}).getByRole('button',{name,exact:true}).click({timeout:5000});
   const surface=page.locator('[data-workspace="'+id+'"]:visible').first();
   await expect(surface).toBeVisible({timeout:15000});
   if(!(await surface.innerText()).trim())throw Error('Empty workspace');
   await page.screenshot({path:join(out,'tool-'+id+'.png')});results.push({name,result:'PASS'});
  }catch{results.push({name,result:'NOT VERIFIED'});}
  await page.reload();
 }
}finally{
 if(app)await app.close();
 await writeFile(join(out,'TOOLS.json'),JSON.stringify(results));
}
if(results.some(x=>x.result!=='PASS'))process.exitCode=1;
