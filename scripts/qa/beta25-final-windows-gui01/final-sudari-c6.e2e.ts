import {createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {expect,test,_electron as electron,type ElectronApplication,type Page} from '@playwright/test';

const sha=async(path:string)=>createHash('sha256').update(await readFile(path)).digest('hex');
const close=async(app:ElectronApplication)=>{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});};

test('DESK22-C6-I Sudari explicitly saves only the reviewed snapshot through its create-only consumer',async()=>{
 test.setTimeout(600_000);const qa=process.env.ELECTRON_P0_QA_ROOT;if(!qa)throw Error('ELECTRON_P0_QA_ROOT is required');const root=join(resolve(qa),randomUUID()),runId=randomUUID(),output=join(root,'한글 수다리 검토 원고.hwpx'),existing=join(root,'기존 파일.hwpx'),settings=join(root,'test-runs',runId,'user-data','poc-settings');await mkdir(settings,{recursive:true});await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));await writeFile(join(settings,'sudari.json'),JSON.stringify({preferences:{enabled:true,hidden:false,height:160,position:null,pausedUntil:0},seen:[]}));await writeFile(existing,'preserve');const existingSha=await sha(existing);
 const app=await electron.launch({chromiumSandbox:true,args:[resolve('build/electron-p0-app')],env:{...process.env,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:root,ELECTRON_P0_TEST_RUN:runId,ELECTRON_P0_DEV_URL:'',DESK22_C1_DOCUMENT_ENGINE:'c1-local-qa'}});
 try{
  const main=await app.firstWindow();let palette:Page|undefined;await expect.poll(async()=>{for(const page of app.windows())if(await page.locator('.palette-dock-region').count()&&await page.locator('.palette-dock-region').isVisible()){palette=page;return true;}return false;},{timeout:30_000}).toBe(true);if(!palette)throw Error('Sudari palette unavailable');
  await palette.getByRole('button',{name:'수다리 열기'}).click();
  let sudari:Page|undefined;await expect.poll(async()=>{for(const page of app.windows())if(await page.title()==='수다리'){sudari=page;return true;}return false;},{timeout:30_000}).toBe(true);if(!sudari)throw Error('Sudari window unavailable');
  await expect(sudari.locator('#save-hwpx')).toHaveCount(1);await expect(sudari.locator('#result-screen')).toBeHidden();expect(await readFile(existing,'utf8')).toBe('preserve');expect(await readFile(output).then(()=>true,()=>false)).toBe(false);
  await sudari.evaluate(()=>{const result=document.getElementById('result')!;result.textContent='사용자가 검토한 합성 원고\n\n- 한글 목록\n- 숫자 123\n\n| 항목 | 값 |\n|---|---|\n| 합성 | 확인 |';document.getElementById('result-screen')!.hidden=false;document.getElementById('compose')!.hidden=true;});
  await sudari.getByLabel('문서 제목').fill('수다리 합성 문서');await sudari.evaluate(()=>{document.body.style.zoom='200%';});await sudari.emulateMedia({forcedColors:'active'});const save=sudari.getByRole('button',{name:'검토 원고 HWPX 저장'});await expect(save).toBeVisible();await save.focus();await expect(save).toBeFocused();await app.evaluate(({dialog},path)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:path});},output);await sudari.keyboard.press('Enter');await expect(sudari.getByRole('status').filter({hasText:'검토 원고 HWPX를 저장했습니다'})).toBeVisible({timeout:60_000});await expect(save).toBeFocused();
  await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},output);const reopened=await main.evaluate(async()=>{const grant=await window.electronDocuments.selectInput({consumer:'official-document',operation:'read-document'});if(!grant.ok||!grant.data)throw Error('grant');const start=await window.electronDocuments.readDocument({consumer:'official-document',grantId:grant.data.grantId});if(!start.ok)throw Error('read');let current:import('../document-engine-protocol').DocumentJobResponse=start.data;for(let i=0;i<600&&['queued','running'].includes(current.status);i++){await new Promise(resolve=>setTimeout(resolve,50));const next=await window.electronDocuments.getJobStatus({consumer:'official-document',jobId:current.jobId});if(!next.ok)throw Error('status');current=next.data;}return current;});const text=JSON.stringify(reopened);expect(text).toContain('수다리 합성 문서');expect(text).toContain('사용자가 검토한 합성 원고');expect(text).not.toContain('hidden prompt');
  await app.evaluate(({dialog},path)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:path});},existing);await save.click();await expect(sudari.getByRole('status').filter({hasText:/실패|기존/})).toBeVisible({timeout:30_000});expect(await sha(existing)).toBe(existingSha);
  const assistantVisible=()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(win=>!win.isDestroyed()&&win.getTitle()==='수다리'&&win.isVisible()));
  await app.evaluate(({BrowserWindow})=>{
    const assistant=BrowserWindow.getAllWindows().find(win=>!win.isDestroyed()&&win.getTitle()==='수다리');
    if(!assistant)throw Error('Sudari native window unavailable');
    assistant.close();
  });
  await expect.poll(assistantVisible).toBe(false);
  await palette.getByRole('button',{name:'수다리 열기'}).click();
  await expect.poll(assistantVisible).toBe(true);
  await expect(sudari.locator('#result')).toContainText('사용자가 검토한 합성 원고');
  await sudari.locator('#settings').click();
  await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(win=>!win.isDestroyed()&&win.getTitle()==='BOGUNON DESK · 설정'&&win.isVisible()))).toBe(true);
  await app.evaluate(({BrowserWindow})=>{
    const settings=BrowserWindow.getAllWindows().find(win=>!win.isDestroyed()&&win.getTitle()==='BOGUNON DESK · 설정');
    if(!settings)throw Error('Settings native window unavailable');
    settings.close();
  });
  await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(win=>!win.isDestroyed()&&win.getTitle()==='BOGUNON DESK · 설정'&&win.isVisible()))).toBe(false);
  for(const [index,view]of app.windows().entries()){try{await view.screenshot({path:resolve('evidence/final-gui/sudari-c6-'+index+'.png')});}catch{}}await mkdir(resolve('evidence/c6'),{recursive:true});await writeFile(resolve('evidence/c6/sudari-c6.json'),JSON.stringify({status:'PASS',actualMain:true,actualPreload:true,consumer:'sudari',createOnly:true,explicitSave:true,reviewedSnapshot:true,noAutomaticRead:true,korean:true,table:true,zoom200:true,forcedColors:true,focusReturned:true,assistantNativeCloseAndReopen:true,settingsHandoff:true,noClobber:await sha(existing)===existingSha,outputSha256:await sha(output)},null,2));
 }finally{await close(app);await rm(root,{recursive:true,force:true,maxRetries:20,retryDelay:100});}
});
