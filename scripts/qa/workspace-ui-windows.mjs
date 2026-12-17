import {_electron,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const baseline=process.env.UI_PHASE==='baseline',out=process.env.RC_EVIDENCE,root=join(process.env.RC_PRIVATE,baseline?'baseline-ui':'fixed-ui'),run=randomUUID(),profile=join(root,'profile');
const settings=join(profile,'test-runs',run,'user-data','poc-settings');
for(const p of [settings,join(root,'appdata'),join(root,'local'),join(root,'temp')])await mkdir(p,{recursive:true});
await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null}));
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:process.env.RC_PRIVATE,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:run,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});
const result={phase:baseline?'BASELINE REPRODUCTION':'FIXED REGRESSION',classification:'Actual Windows Electron + real inert/input; synthetic status/login handler, no operating account/DB',productSource:baseline?'330087589eabf020bb702a660353cc54ef61c9ce':process.env.RC_PRODUCT_SHA,controllerSha:process.env.GITHUB_SHA,steps:[],operatingAuth:'NOT RUN',osDpi125:'NOT RUN',osDpi150:'NOT RUN'};
let app,page;
const record=(name)=>result.steps.push({name,status:'PASS'});
const screenshot=async name=>page.screenshot({path:join(out,(baseline?'baseline-':'fixed-')+name+'.png'),timeout:15000});
try{
 app=await _electron.launch(baseline?{executablePath:process.env.RC_APPROVED_EXE,args:[],env,chromiumSandbox:true,timeout:60000}:{executablePath:(await import('electron')).default,args:[resolve('build/electron-p0-app')],env,chromiumSandbox:true,timeout:60000});
 page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronP0);
 expect((await page.evaluate(()=>window.electronP0.info())).sourceSha).toBe(result.productSource);
 await app.evaluate(({BrowserWindow,ipcMain})=>{
  const win=BrowserWindow.getAllWindows().find(w=>!w.webContents.getURL().includes('/palette/'));
  if(!win)throw Error('Main window unavailable');win.show();win.focus();
  globalThis.__workspaceUi={signIn:0};
  const valid=e=>{if(e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('QA sender denied');};
  ipcMain.removeHandler('p2:desktop-workspace:status');
  ipcMain.handle('p2:desktop-workspace:status',(e,...args)=>{valid(e);if(args.length)throw Error('QA status arity');return {transport:'desktop-api',configured:true,mode:'production',connected:false,accountStatus:'signedOut',generation:0,message:'합성 QA: 계정 연결 전'};});
  ipcMain.removeHandler('p2:desktop-workspace:school:signIn');
  ipcMain.handle('p2:desktop-workspace:school:signIn',(e,...args)=>{valid(e);if(args.length!==1)throw Error('QA signIn arity');globalThis.__workspaceUi.signIn++;return {workspace:{phase:'signed_out'},directory:[],self:{memberships:[],space_requests:[]},transfers:[]};});
 });
 const initial=page.getByRole('dialog',{name:'학교 초기 설정',exact:true});
 if(!baseline){await expect(initial).toBeVisible({timeout:15000});await initial.getByRole('button',{name:'나중에 설정',exact:true}).click();await expect(initial).toHaveCount(0);}
 await page.locator('.dock [data-dock-item="toolbox"]').click();
 await page.locator('.ux09-toolbox').getByRole('button',{name:/우리 보건실/}).click();
 if(baseline){
  await expect(page.locator('.s05-overlay')).toBeVisible();await page.waitForFunction(()=>document.querySelector('.s05-overlay')?.closest('[inert]')&&[...document.querySelectorAll('.rose-dialog')].some(el=>el.textContent.includes('학교 초기 설정')));
  const state=await page.evaluate(()=>{const shared=document.querySelector('.s05-overlay'),setup=[...document.querySelectorAll('.rose-dialog')].find(el=>el.textContent.includes('학교 초기 설정'));return {sharedInert:!!shared.closest('[inert]'),setupExists:!!setup,sharedZ:getComputedStyle(shared).zIndex,setupZ:setup?getComputedStyle(setup.parentElement).zIndex:null};});
  expect(state.sharedInert).toBe(true);expect(state.setupExists).toBe(true);
  let blocked=false;try{await page.locator('.s05-overlay').getByText('보건 업무로',{exact:true}).click({timeout:1500});}catch{blocked=true;}
  expect(blocked).toBe(true);result.reproduction={...state,normalClickBlocked:true};record('Original shadow setup makes actual shared screen inert; real mouse click blocked');await screenshot('blocked');
 }else{
  const shared=page.getByRole('dialog',{name:'우리 보건실',exact:true});
  await expect(shared).toBeVisible();await expect(initial).toHaveCount(0);
  expect(await shared.evaluate(el=>!!el.closest('[inert]'))).toBe(false);
  expect(await page.locator('#root').evaluate(el=>el.inert)).toBe(true);
  const back=shared.getByRole('button',{name:'보건 업무로',exact:true});
  await expect(back).toBeFocused();
  const connect=shared.getByRole('button',{name:'기존 BOGUNON 계정 연결',exact:true});await expect(connect).toBeEnabled();
  await connect.click();await expect.poll(()=>app.evaluate(()=>globalThis.__workspaceUi.signIn)).toBe(1);await expect(connect).toBeEnabled();
  await page.keyboard.press('Shift+Tab');
  for(let n=0;n<20&&!await connect.evaluate(el=>el===document.activeElement);n++)await page.keyboard.press('Tab');
  await expect(connect).toBeFocused();await page.keyboard.press('Enter');
  await expect.poll(()=>app.evaluate(()=>globalThis.__workspaceUi.signIn)).toBe(2);await expect(connect).toBeEnabled();record('Mouse and Tab/Enter reach account connection through existing preload/IPC; Auth safely stubbed');
  for(const [width,height]of [[1280,800],[900,680]]){
   const w=await app.browserWindow(page);await w.evaluate((w,b)=>{w.unmaximize();w.setBounds({x:0,y:0,...b});},{width,height});
   await expect(back).toBeVisible();await screenshot(width+'x'+height);
  }
  await back.click();await expect(shared).toHaveCount(0);expect(await page.locator('#root').evaluate(el=>el.inert)).toBe(false);await expect(page.locator('.dock [data-dock-item="toolbox"]')).toBeFocused();record('Back closes modal, releases inert and restores Dock focus');
  await page.locator('.dock [data-dock-item="settings"]').click();const setting=page.getByRole('dialog',{name:'설정',exact:true});await expect(setting).toBeVisible();await page.keyboard.press('Escape');await expect(setting).toHaveCount(0);
  await page.locator('.dock [data-dock-item="toolbox"]').click();await page.locator('.ux09-toolbox').getByRole('button',{name:/우리 보건실/}).click();await expect(shared).toBeVisible();await page.keyboard.press('Escape');await expect(shared).toHaveCount(0);expect(await page.locator('#root').evaluate(el=>el.inert)).toBe(false);record('Settings to shared transition and Escape do not retain inert/focus locks');
  await page.evaluate(()=>window.electronP0.desktopSurface.write('palette'));
  await expect.poll(()=>app.windows().filter(p=>p.url().includes('/palette/')).length).toBeGreaterThan(0);
  const palette=app.windows().find(p=>p.url().includes('/palette/'));await expect(palette.locator('.palette-dock-region [data-dock-item="toolbox"]')).toBeVisible();
  await palette.locator('.palette-dock-region [data-dock-item="toolbox"]').click();
  const tools=palette.getByRole('region',{name:'업무 도구 선택'});await expect(tools).toBeVisible();
  expect(await tools.locator(':scope > button').first().innerText()).toBe('우리 보건실 열기');
  await tools.getByRole('button',{name:'우리 보건실 열기',exact:true}).click();await expect(shared).toBeVisible();
  await expect(shared.getByRole('button',{name:'보건 업무로',exact:true})).toBeFocused();
  await screenshot('palette-direct');
  await shared.getByRole('button',{name:'보건 업무로',exact:true}).click();await expect(shared).toHaveCount(0);
  await expect(palette.locator('.palette-dock-region [data-dock-item="toolbox"]')).toBeVisible();record('Dock first item directly opens internal shared workspace through Main/Preload/IPC and returns to Palette');
 }
 result.status='PASS';
}catch(error){result.status='FAIL';result.error=String(error.stack||error).slice(0,2500);if(page)await screenshot('FAIL').catch(()=>{});process.exitCode=1;}
finally{
 if(app){try{await app.close();result.normalClose=true;}catch{result.normalClose=false;process.exitCode=1;}}
 await writeFile(join(out,baseline?'UI-BASELINE.json':'UI-FIXED.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}
