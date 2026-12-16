import {expect,test,_electron as electron} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SchoolProfileStore} from '../main/school-profile';
import {AdminStore} from '../main/admin-store';
import {emptyAdmin} from '../admin-protocol';

test('BETA25-DIALOG-EL-01: real Electron portal review stays visible, cancellable and bounded',async()=>{
 const root=await mkdtemp(join(tmpdir(),'bogunon-dialog-el-')),runId=randomUUID(),userData=join(root,'test-runs',runId,'user-data');
 await mkdir(join(userData,'poc-settings'),{recursive:true});
 await writeFile(join(userData,'poc-settings','onboarding.json'),JSON.stringify({version:1,completed:true}));
 await new SchoolProfileStore(join(userData,'work-data','school-profile')).save({officeCode:'B10',officeName:'서울특별시교육청',schoolCode:'1000001',schoolName:'합성 경계 검수 초등학교'},0);
 await new AdminStore(join(userData,'work-data','school-admin')).save({...emptyAdmin(),systems:{portal:'https://synthetic.eduptl.kr/',neis:'',edufine:''}},0);
 const evidence=process.env.DIALOG_EL_EVIDENCE??join(process.cwd(),'artifacts','dialog-electron');await mkdir(evidence,{recursive:true});
 const executablePath=process.env.ELECTRON_P0_EXECUTABLE;
 const app=await electron.launch({chromiumSandbox:true,timeout:90000,...(executablePath?{executablePath}:{}),args:executablePath?['--force-device-scale-factor=1.5']:[join(process.cwd(),'build/electron-p0-app'),'--force-device-scale-factor=1.5'],env:{...process.env,RUNNER_TEMP:tmpdir(),ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:root,ELECTRON_P0_TEST_RUN:runId,ELECTRON_P0_DEV_URL:''}});
 try{
  const hasAdmin=(candidate:import('@playwright/test').Page)=>candidate.evaluate(()=>!!window.electronWork?.admin).catch(()=>false);
  await expect.poll(async()=>(await Promise.all(app.windows().map(hasAdmin))).some(Boolean),{timeout:20000}).toBe(true);
  const readiness=await Promise.all(app.windows().map(hasAdmin)),page=app.windows()[readiness.findIndex(Boolean)]!;await expect(page.locator('[data-p0-save]')).toHaveText('설정 준비됨');
  await app.evaluate(({BrowserWindow,screen})=>{const area=screen.getPrimaryDisplay().workArea;BrowserWindow.getAllWindows().find(w=>!w.webContents.getURL().includes('/palette/'))?.setBounds({x:area.x+Math.max(0,area.width-760),y:area.y+Math.max(0,area.height-640),width:740,height:620});});
  const request=page.evaluate(()=>window.electronWork.admin!.openSystem('portal'));
  const dialog=page.getByRole('alertdialog',{name:'학교 업무 시스템 열기'});await expect(dialog).toBeVisible();
  await expect(dialog.getByText('합성 경계 검수 초등학교',{exact:false})).toBeVisible();await expect(dialog.getByText('https://synthetic.eduptl.kr/')).toBeVisible();await expect(dialog.getByText('학교망',{exact:true})).toBeVisible();
  const box=await dialog.boundingBox();const viewport=page.viewportSize()??{width:740,height:620};expect(box).not.toBeNull();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.y).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(viewport.width+1);expect(box!.y+box!.height).toBeLessThanOrEqual(viewport.height+1);
  await page.screenshot({path:join(evidence,'portal-review-150dpi-small-window.png')});
  await page.keyboard.press('Escape');expect(await request).toMatchObject({ok:true,data:{status:'canceled'}});await expect(dialog).toHaveCount(0);
  const second=page.evaluate(()=>window.electronWork.admin!.openSystem('portal'));await expect(dialog).toBeVisible();await page.locator('.admin-review').click({position:{x:2,y:2}});expect(await second).toMatchObject({ok:true,data:{status:'canceled'}});
  expect(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().filter(w=>!w.isDestroyed()).length)).toBeGreaterThanOrEqual(1);
 }finally{await app.close();}
});
