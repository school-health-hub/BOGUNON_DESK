import {_electron,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const baseline=false,out=process.env.RC_EVIDENCE,root=join(process.env.RC_PRIVATE,baseline?'baseline-ui':'health-package-smoke'),run=randomUUID(),profile=join(root,'profile');
const settings=join(profile,'test-runs',run,'user-data','poc-settings');
for(const p of [settings,join(root,'appdata'),join(root,'local'),join(root,'temp')])await mkdir(p,{recursive:true});
await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null}));
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:process.env.RC_PRIVATE,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:run,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});


const result={source:process.env.RC_PRODUCT_SHA,classification:'Packaged Portable extracted payload startup, no operating login',status:'FAIL'};let app,child;
try{
 const {dirname}=await import('node:path');const exe=join(dirname(dirname(process.env.LINK_PORTABLE_ASAR)),'BOGUNON DESK.exe');
 app=await _electron.launch({executablePath:exe,args:[],env,chromiumSandbox:true,timeout:60000});
 child=app.process();const page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronWorkspaceDesktop?.health);
 expect((await page.evaluate(()=>window.electronP0.info())).sourceSha).toBe(process.env.RC_PRODUCT_SHA);
 const denied=await page.evaluate(()=>window.electronWorkspaceDesktop.health.status({school:'10000000-0000-4000-8000-000000000001'}));
 expect(denied.ok).toBe(false);expect(denied.error.code).toBe('UNAUTHENTICATED');
 await page.screenshot({path:join(out,'HEALTH-PACKAGE-BOOT.png')});
 result.status='PASS';result.preloadHealth=true;result.unauthenticatedDenied=true;
}catch(e){result.error=String(e.stack||e).slice(0,1800);process.exitCode=1;}
finally{if(app){try{await app.close();result.normalClose=true;result.mainProcessExited=child?.exitCode!==null;result.mainExitCode=child?.exitCode;if(child?.exitCode!==0){result.status='FAIL';process.exitCode=1;}}catch(e){result.normalClose=false;result.status='FAIL';result.closeError=String(e.stack||e).slice(0,1200);process.exitCode=1;}}await writeFile(join(out,'HEALTH-PACKAGE-BOOT.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));}
