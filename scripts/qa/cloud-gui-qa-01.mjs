// QA controller only: reuses immutable Portable bytes; no product build or external account.
import { _electron, expect } from '@playwright/test';
import { extractFile } from '@electron/asar';
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const root=resolve(process.env.CLOUD_GUI_ROOT),out=join(root,'evidence');
const source='1d2069bd7d5379e16b2c6305d06d95e5f049dae2';
const report={controllerSha:process.env.GITHUB_SHA,productSourceSha:source,runner:process.platform,
  realElectron:true,packageRebuilt:false,liveGoogleOAuth:'NOT RUN',schoolPcPid39536:'NOT RUN: no school-PC connection',steps:[],fixtures:'Main in-memory synthetic Calendar/Update IPC; original Renderer/Preload, no tokens',cleanup:'NOT RUN'};
const updateOnly=process.env.CLOUD_GUI_FOCUS==='update-card';
let app,workspace,palette;
await mkdir(out,{recursive:true});
const check=(v,m)=>{if(!v)throw Error(m);};
const contained=(base,p)=>{const r=relative(base,p);return r&&!r.startsWith('..')&&!isAbsolute(r);};
async function shot(page,name){await page.screenshot({path:join(out,name+'.png')});}
async function step(name,fn){if(updateOnly&&name!=='update-card'){report.steps.push({name,result:'NOT RUN',reason:'Reused original product GUI PASS from run46782531333'});return;}try{await fn();report.steps.push({name,result:'PASS'});console.log(JSON.stringify({step:name,result:'PASS'}));}catch(e){
 report.steps.push({name,result:'FAIL',detail:String(e.message).slice(0,500)});console.log(JSON.stringify(report.steps.at(-1)));
 if(workspace&&!workspace.isClosed())await shot(workspace,'failure-'+name).catch(()=>{});
}}
const portable=await readFile(process.env.CLOUD_GUI_PORTABLE);
check(createHash('sha256').update(portable).digest('hex').toUpperCase()==='8348A3162D764397165ED45C1AA3D985BF87D02336C21D1B4CCF71EBA0494C92','Portable hash mismatch');
const meta=JSON.parse(extractFile(process.env.CLOUD_GUI_ASAR,'build-meta.json').toString());
check(meta.sourceSha===source&&!meta.dirty,'Immutable ASAR source mismatch');
report.portableSha256='8348A3162D764397165ED45C1AA3D985BF87D02336C21D1B4CCF71EBA0494C92';
const id=randomUUID(),profile=join(root,'profile');
await mkdir(join(root,'synthetic-folder'),{recursive:true});
await mkdir(profile,{recursive:true});
if(updateOnly){const settings=join(profile,'test-runs',id,'user-data','poc-settings');await mkdir(settings,{recursive:true});await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));report.reusedGuiRun=46782531333;}
const env={};
for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),
 RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,ELECTRON_P0_DEV_URL:'',
 PORTABLE_EXECUTABLE_FILE:process.env.CLOUD_GUI_PORTABLE,NODE_ENV:'production'});
await Promise.all(['appdata','localappdata','temp'].map(p=>mkdir(join(root,p),{recursive:true})));
try{
 report.launchMode='original packaged executable extracted byte-for-byte from verified Portable';
 app=await _electron.launch({executablePath:process.env.CLOUD_GUI_EXE,env,chromiumSandbox:true,timeout:60000});
 report.processPid=app.process().pid;
 const paths=await app.evaluate(({app,BrowserWindow})=>({userData:app.getPath('userData'),appData:app.getPath('appData'),sessionData:app.getPath('sessionData'),temp:app.getPath('temp'),
  windows:BrowserWindow.getAllWindows().map(w=>({visible:w.isVisible(),url:w.webContents.getURL().split('/').slice(-3).join('/'),nativeHandle:w.getNativeWindowHandle().toString('hex')}))}));
 check(['userData','appData','sessionData','temp'].every(k=>contained(root,paths[k])),'QA paths escaped root; GUI aborted');
 report.pathsIsolated=true;report.nativeWindows=paths.windows;
 await expect.poll(()=>app.windows().filter(p=>!p.url().includes('/palette/')&&!p.url().includes('/update/')).length,{timeout:30000}).toBeGreaterThan(0);
 workspace=app.windows().find(p=>!p.url().includes('/palette/')&&!p.url().includes('/update/'));
 await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>!w.webContents.getURL().includes('/palette/'));w.setSize(1280,800);w.show();w.focus();});
 await step('onboarding',async()=>{
  const guide=workspace.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'});
  await expect(guide).toBeVisible({timeout:30000});
  await shot(workspace,'01-onboarding-welcome');
  await guide.getByRole('button',{name:'다음',exact:true}).click();
  await guide.getByRole('button',{name:/^Desktop Palette/}).click();
  await shot(workspace,'02-onboarding-mode');
  await guide.getByRole('button',{name:'다음',exact:true}).click();
  await guide.getByRole('button',{name:/^나중에 연결하기/}).click();
  await shot(workspace,'03-onboarding-account-deferred');
  await guide.getByRole('button',{name:'다음',exact:true}).click();
  await shot(workspace,'04-onboarding-complete');
  await guide.getByRole('button',{name:'BOGUNON DESK 시작하기',exact:true}).click();
  await expect(guide).toHaveCount(0);
  const saved=JSON.parse(await readFile(join(paths.userData,'poc-settings','onboarding.json'),'utf8'));
  check(saved.completed===true,'Onboarding was not saved');
 });
 const guide=workspace.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'});
 if(await guide.count()){const skip=guide.getByRole('button',{name:'건너뛰고 업무 창 열기'});if(await skip.count())await skip.click();}
 await step('palette',async()=>{
  await expect.poll(()=>app.windows().filter(p=>p.url().includes('/palette/')).length,{timeout:30000}).toBeGreaterThan(0);
  const pages=app.windows().filter(p=>p.url().includes('/palette/'));
  await expect.poll(async()=> (await Promise.all(pages.map(p=>p.locator('.palette-dock-region').isVisible()))).some(Boolean)).toBe(true);
  for(const p of pages)if(await p.locator('.palette-dock-region').isVisible()){palette=p;break;}
  await expect(palette.getByRole('main',{name:'BOGUNON DESK 바탕화면 위젯'})).toBeVisible();
  await shot(palette,'05-desktop-palette');
 });
 await step('dock',async()=>{
  check(palette,'Palette unavailable');
  const dock=palette.locator('.palette-dock-region');await expect(dock).toBeVisible();
  report.dockButtons=await dock.getByRole('button').evaluateAll(b=>b.map(x=>({id:x.dataset.dockItem,label:x.getAttribute('aria-label')??x.title??x.textContent})));
  await app.evaluate(({shell})=>{globalThis.__cloudExternal=[];shell.openExternal=async url=>{globalThis.__cloudExternal.push(url);};});
  await dock.locator('[data-dock-item="bogunon"]').click();
  await shot(palette,'06-dock-bogunon');
  report.bogunonExternal=await app.evaluate(()=>globalThis.__cloudExternal);
  const folder=dock.locator('[data-dock-item="work-folder"]');await expect(folder).toBeVisible();await folder.click();
  await expect(palette.getByText(/등록된 업무 폴더가 없습니다/)).toBeVisible();
  await shot(palette,'06b-dock-folder-unconfigured');
  await dock.locator('[data-dock-item="settings"]').click();
  const settings=workspace.getByRole('dialog',{name:'설정',exact:true});await expect(settings).toBeVisible();
  check(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.isVisible()&&!w.webContents.getURL().includes('/palette/'))),'Native settings window not visible');
  await shot(workspace,'07-dock-settings');
  await settings.getByRole('button',{name:'설정 닫기'}).click();
  await expect(dock).toBeVisible();
  const memo=dock.locator('[data-dock-item="quick-memo"]');
  if(await memo.count()){
   await memo.click();await shot(palette,'08-dock-memo');
   const textbox=palette.getByRole('textbox');
   if(await textbox.count())await textbox.first().fill('CLOUD-GUI-QA-01 합성 메모');
   await palette.keyboard.press('Escape');
  }
  await dock.locator('[data-dock-item="home"]').click();
  await shot(palette,'09-dock-home');
 });
 await step('calendar',async()=>{
  check(palette,'Palette unavailable');
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const tomorrow=new Date(new Date(today+'T00:00:00Z').getTime()+86400000).toISOString().slice(0,10);
  await app.evaluate(async({ipcMain,BrowserWindow},{today,tomorrow})=>{
   const accountId='cloud-synthetic',calendarId='qa-calendar';
   const event={source:'GOOGLE_CALENDAR',accountId,calendarId,eventId:'qa-day',title:'합성 Google 일정',timeZone:'Asia/Seoul',timing:{allDay:true,start:today,endExclusive:tomorrow}};
   const allowed=e=>{if(e.senderFrame!==e.sender.mainFrame||!e.senderFrame.url.startsWith('file:'))throw Error('QA caller denied');};
   const replace=(channel,fn)=>{ipcMain.removeHandler(channel);ipcMain.handle(channel,(e,...args)=>{allowed(e);return fn(...args);});};
   const status=()=>({phase:'connected',email:'fixture@example.test',reason:null});
   replace('p2:google-calendar:status',status);replace('p2:google-calendar:refreshStatus',status);
   const reply=data=>({accountId,data,loadedAt:new Date().toISOString(),stale:false});
   replace('p2:google-calendar-read:calendars',()=>reply([{id:calendarId,title:'합성 QA 캘린더',timeZone:'Asia/Seoul',accessRole:'reader'}]));
   replace('p2:google-calendar-read:events',()=>reply([event]));replace('p2:google-calendar-read:event',()=>reply(event));
  },{today,tomorrow});
  await palette.reload();await expect(palette.getByRole('main',{name:'BOGUNON DESK 바탕화면 위젯'})).toBeVisible();
  if(!await palette.locator('[data-widget-type="monthly-calendar"]').count()){
   await palette.getByRole('button',{name:'위젯 편집',exact:true}).click();
   await palette.getByRole('button',{name:/위젯 추가/}).click();
   const articles=palette.getByRole('article');
   const labels=await articles.allTextContents();report.widgetLibraryLabels=labels.map(x=>x.slice(0,100));
   const card=articles.filter({hasText:/월간|월별/}).first();await expect(card).toBeVisible();
   await card.getByRole('button',{name:'추가',exact:true}).click();
   await palette.getByRole('button',{name:'위젯 목록 닫기'}).click();
   await palette.getByRole('button',{name:'완료',exact:true}).click();
  }
  const month=palette.locator('[data-widget-type="monthly-calendar"]');await expect(month).toBeVisible();
  await shot(palette,'10-calendar-month');
  let day=month.getByRole('button',{name:new RegExp(today)});
  if(!await day.count()){day=month.locator('button').filter({hasText:new RegExp('^'+Number(today.slice(-2))+'$')});}
  await day.first().click();
  await expect(palette.locator('.rose-overlay.is-nonmodal')).toBeVisible();
  await expect(palette.getByText('합성 Google 일정',{exact:false}).first()).toBeVisible();
  await shot(palette,'11-calendar-day-panel');
  report.calendarFixture={today,liveOAuth:false,transport:'synthetic in-memory Main IPC',ui:'original packaged Electron Renderer and Preload'};
  await palette.keyboard.press('Escape');
 });
 await step('update-card',async()=>{
  const original=await workspace.evaluate(()=>window.electronP0.updates.status());report.originalPortableUpdatePhase=original.phase;check(original.phase==='unavailable','Portable update gate was not disabled');
  await app.evaluate(async({app,BrowserWindow,ipcMain})=>{
   
   const w=new BrowserWindow({width:440,height:650,show:true,title:'CLOUD-GUI-QA-01 update fixture',webPreferences:{preload:app.getAppPath()+'/preload/update-preload.cjs',sandbox:true,contextIsolation:true,nodeIntegration:false}});
   globalThis.__cloudUpdateWindow=w;
   let state={phase:'available',currentVersion:'2.0.0-beta.16',nextVersion:'2.0.0-beta.17',notes:'- 합성 업데이트 카드 검증',installSupported:false};
   const publish=()=>{w.webContents.send('p0:update:state',state);return state;};
   const handle=(key,fn)=>{ipcMain.removeHandler('p0:update:'+key);ipcMain.handle('p0:update:'+key,e=>{if(e.sender!==w.webContents||e.senderFrame!==w.webContents.mainFrame)throw Error('QA caller denied');return fn();});};
   handle('status',()=>state);handle('check',()=>publish());
   handle('download',()=>{state={...state,phase:'downloading',progress:42,receivedBytes:44040192,totalBytes:104857600,bytesPerSecond:512000};return publish();});
   handle('cancel',()=>{state={...state,phase:'available',progress:undefined};return publish();});
   handle('install',()=>{throw Error('Installer forbidden in fixture');});
   ipcMain.on('p0:update:dismiss',e=>{if(e.sender===w.webContents)w.hide();});
   await w.loadFile(app.getAppPath()+'/renderer/update/index.html');
  });
  const update=await app.waitForEvent('window',{predicate:p=>p.url().includes('/update/'),timeout:15000}).catch(()=>app.windows().find(p=>p.url().includes('/update/')));
  check(update,'Update fixture window unavailable');
  await expect(update.getByRole('heading',{name:'새 업데이트가 있어요'})).toBeVisible();
  await shot(update,'12-update-available');
  await update.getByRole('button',{name:'업데이트 받기',exact:true}).click();
  await expect(update.getByRole('progressbar',{name:'다운로드 진행률'})).toHaveAttribute('value','42');
  await shot(update,'13-update-progress');
  await update.getByRole('button',{name:'다운로드 취소'}).click();
  await expect(update.getByRole('button',{name:'업데이트 받기',exact:true})).toBeVisible();
  await shot(update,'14-update-cancelled');
  await update.getByRole('button',{name:'나중에 하기'}).click();
  check(await app.evaluate(()=>globalThis.__cloudUpdateWindow.isVisible())===false,'Update fixture did not hide');
  report.updateFixture={download:'simulated state only; no external download',install:'NOT RUN / blocked',renderer:'original package'};
 });
 // Capture the real runner desktop as distinct evidence from renderer screenshots.
 process.env.CLOUD_DESKTOP_SHOT=join(out,'15-windows-desktop.png');
 const desktop=spawnSync('powershell.exe',['-NoProfile','-Command','Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap($b.Width,$b.Height); $g=[Drawing.Graphics]::FromImage($i); $g.CopyFromScreen($b.Location,[Drawing.Point]::Empty,$b.Size); $i.Save($env:CLOUD_DESKTOP_SHOT); $g.Dispose(); $i.Dispose()'],{env:process.env});
 report.osDesktopCapture=desktop.status===0?'PASS':'NOT RUN: interactive desktop capture unavailable';
 report.nativeWindows=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().map(w=>({visible:w.isVisible(),nativeHandle:w.getNativeWindowHandle().toString('hex'),url:w.webContents.getURL().split('/').slice(-3).join('/')})));
}catch(e){report.environmentOrLaunchError=String(e.message).slice(-6000);console.log(JSON.stringify({environmentOrLaunchError:report.environmentOrLaunchError}));process.exitCode=1;}
finally{
 if(app){try{await app.close();report.cleanup='normal app.close requested';}catch{report.cleanup='FAIL normal close';process.exitCode=1;}}
 if(report.processPid){
  const ps=spawnSync('powershell.exe',['-NoProfile','-Command',"$root=[IO.Path]::GetFullPath($env:CLOUD_GUI_RUNTIME).TrimEnd([char]92)+[char]92; for($i=0;$i -lt 20;$i++){ $p=@(Get-CimInstance Win32_Process | Where-Object {$_.ExecutablePath -and $_.ExecutablePath.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)}); if($p.Count -eq 0){break}; Start-Sleep -Milliseconds 100 }; $p.Count"],{env:process.env});
  report.residualProcesses=Number(ps.stdout?.toString().trim());
  if(report.residualProcesses!==0){report.cleanup='FAIL: QA processes remain; no unrelated processes touched';process.exitCode=1;}
 }
 report.status=report.environmentOrLaunchError?'ENVIRONMENT BLOCKED':report.steps.some(s=>s.result==='FAIL')?'CONDITIONAL':'PASS';
 const files=[];
 for(const name of await readdir(out)){if(name.endsWith('.png')){const b=await readFile(join(out,name));files.push({name,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')});}}
 report.screenshots=files;
 await writeFile(join(out,'RESULT.json'),JSON.stringify(report,null,2));
 await writeFile(join(out,'SHA256SUMS.txt'),files.map(f=>f.sha256+'  '+f.name).join('\n')+'\n');
 if(report.steps.some(s=>s.result==='FAIL'))process.exitCode=1;
 console.log(JSON.stringify({status:report.status,steps:report.steps,screenshots:files.length,cleanup:report.cleanup}));
}
