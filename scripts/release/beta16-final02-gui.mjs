// Actual packaged Windows Electron, synthetic isolated profiles; no service/auth fixtures.
import {_electron,expect} from '@playwright/test';
import {mkdir,readFile,writeFile,readdir,cp} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const root=resolve(process.env.RC_PRIVATE,'gui'),out=process.env.RC_EVIDENCE;
await mkdir(root,{recursive:true});
const profile=join(root,'profile');await mkdir(profile);
let id=randomUUID(),app,page,palette,saved;
const report={sourceSha:process.env.GITHUB_SHA,platform:process.platform,actualPackagedElectron:true,steps:[],osDpi125:'NOT RUN',osDpi150:'NOT RUN',liveBogunon:'NOT RUN; previous evidence retained, no account login',googleOAuth:'EXCLUDED',cleanup:'NOT RUN'};
const env={};for(const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[key])env[key]=process.env[key];
for(const name of ['appdata','localappdata','temp'])await mkdir(join(root,name));
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});
const exe=resolve('release-electron-p0/win-unpacked/BOGUNON DESK.exe');
const launch=async(executable=exe)=>{app=await _electron.launch({executablePath:executable,env:{...env,ELECTRON_P0_TEST_RUN:id},chromiumSandbox:true,timeout:60000});page=await app.firstWindow();palette=null;await page.waitForFunction(()=>!!window.electronP0,{},{timeout:20000});};
const close=async()=>{if(app){await app.close();app=null;}};
const shot=async(p,name)=>p.screenshot({path:join(out,name+'.png')});
const step=async(name,fn)=>{try{await fn();report.steps.push({name,result:'PASS'});}catch(e){report.steps.push({name,result:'FAIL',detail:String(e.message).slice(0,600)});if(page&&!page.isClosed())await shot(page,'failure-'+name).catch(()=>{});}console.log(JSON.stringify(report.steps.at(-1)));};
const findPalette=async()=>{await expect.poll(()=>app.windows().some(p=>p.url().includes('/palette/')),{timeout:20000}).toBe(true);for(const p of app.windows().filter(p=>p.url().includes('/palette/'))){if((await p.evaluate(()=>window.electronPalette.readSurface())).dockVisible){palette=p;break;}}if(!palette)throw Error('Dock surface absent');await expect(palette.locator('.palette-dock-region')).toBeVisible();};
const geometry=s=>s.layout?.widgets?.filter(w=>s.ownedWidgetIds.includes(w.id)).map(({id,x,y,w,h,visible})=>({id,x,y,w,h,visible}));
try{
 await launch();
 await step('independent-first-run',async()=>{
  const guide=page.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'});
  await expect(guide).toBeVisible({timeout:20000});
  expect(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().filter(w=>w.isVisible()).length)).toBe(1);
  expect(await page.locator('.app-shell').count()).toBe(0);
  await shot(page,'01-first-run-independent');
  for(let n=0;n<3;n++){await guide.getByRole('button',{name:'다음',exact:true}).click();await shot(page,'02-guide-step-'+(n+2));}
  await guide.getByRole('button',{name:'BOGUNON DESK 시작하기',exact:true}).click();
  await expect(guide).toHaveCount(0,{timeout:20000});
  await findPalette();
 });
 await step('google-closed-finance-bogunon-retained',async()=>{
  const paths=await app.evaluate(({app,ipcMain})=>({userData:app.getPath('userData'),appData:app.getPath('appData'),sessionData:app.getPath('sessionData'),packaged:app.isPackaged,google:[...ipcMain._invokeHandlers.keys()].filter(k=>k.includes('google-calendar')),finance:ipcMain._invokeHandlers.has('p2:finance:load'),bogunon:ipcMain._invokeHandlers.has('p2:bogunon-calendar:write')}));
  expect(paths.packaged).toBe(true);expect(paths.google).toEqual([]);expect(paths.finance).toBe(true);expect(paths.bogunon).toBe(true);
  for(const p of [paths.userData,paths.appData,paths.sessionData]){const r=relative(root,p);expect(!r.startsWith('..')&&!isAbsolute(r)).toBe(true);}
  for(const p of [page,palette])expect(await p.evaluate(()=>[typeof window.electronGoogleCalendar,typeof window.electronGoogleCalendarRead,typeof window.electronGoogleCalendarWrite])).toEqual(['undefined','undefined','undefined']);
  expect(await page.evaluate(()=>typeof window.electronWork.finance.load)).toBe('function');
  expect(await page.evaluate(()=>typeof window.electronBogunonCalendar.write)).toBe('function');
  report.profileIsolation=true;
 });
 await step('four-widgets-and-dock',async()=>{
  const s=await palette.evaluate(()=>window.electronPalette.readSurface());
  expect([...s.ownedWidgetIds].sort()).toEqual(['widget-clock','widget-today-summary','widget-today-tasks','widget-monthly-calendar'].sort());
  expect(await palette.locator('[data-widget-type]').count()).toBe(4);
  expect(await palette.getByRole('button',{name:'Google Calendar 연결 설정'}).count()).toBe(0);
  saved=geometry(s);await shot(palette,'03-four-core-widgets-dock');
 });
 await step('small-normal-maximized',async()=>{
  for(const [width,height]of [[1280,800],[900,680],[1440,900]]){
   await app.evaluate(({BrowserWindow},size)=>{for(const w of BrowserWindow.getAllWindows().filter(w=>w.webContents.getURL().includes('/palette/'))){w.setBounds({x:0,y:0,width:size.width,height:size.height});}}, {width,height});
   await expect(palette.locator('.palette-dock-region')).toBeVisible();
   const metrics=await palette.evaluate(()=>{const d=document.querySelector('.palette-dock-region').getBoundingClientRect();return {dockInside:d.left>=0&&d.right<=innerWidth+1&&d.bottom<=innerHeight+1,overflow:document.documentElement.scrollWidth>innerWidth+1};});
   expect(metrics.dockInside).toBe(true);expect(metrics.overflow).toBe(false);
   await shot(palette,'04-palette-'+width+'x'+height);
  }
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('/palette/'))?.maximize());
  await shot(palette,'05-palette-maximized');
  for(const zoom of [1,1.25,1.5]){
   await app.evaluate(({BrowserWindow},factor)=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('/palette/'))?.webContents.setZoomFactor(factor),zoom);
   const dock=await palette.locator('.palette-dock-region').boundingBox();expect(dock).not.toBeNull();
   await shot(palette,'05-content-zoom-'+zoom);
  }
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('/palette/'))?.webContents.setZoomFactor(1));
 });
 await step('workspace-start-and-live-cross-window-calendar',async()=>{
  await palette.getByRole('navigation',{name:'주요 기능'}).getByRole('button',{name:'홈',exact:true}).click();
  const start=page.getByRole('region',{name:'오늘 업무 시작'});
  await expect(start).toBeVisible();
  await expect(page.getByRole('region',{name:'빠른 업무 시작'}).getByRole('button',{name:'전체 업무 도구'})).toBeVisible();
  await start.getByRole('button',{name:'일정 추가',exact:true}).click();
  await page.getByLabel('일정 제목',{exact:true}).fill('FINAL02 창 간 생성 일정');
  await expect(page.getByRole('button',{name:'Google Calendar 일정',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'일정 저장',exact:true}).click();
  await expect(page.getByRole('button',{name:'일정 수정',exact:true})).toBeEnabled();
  await expect(palette.locator('[data-widget-type="monthly-calendar"]').getByText('FINAL02 창 간 생성 일정',{exact:true})).toBeVisible();
  await expect(palette.locator('[data-widget-type="today-summary"]').getByText('1 일정 · 0 업무',{exact:true})).toBeVisible();
  await shot(palette,'10-cross-window-created');
  await page.getByRole('button',{name:'일정 수정',exact:true}).click();
  await page.getByLabel('일정 제목',{exact:true}).fill('FINAL02 창 간 수정 일정');
  await page.getByRole('button',{name:'일정 저장',exact:true}).click();
  await expect(palette.locator('[data-widget-type="monthly-calendar"]').getByText('FINAL02 창 간 수정 일정',{exact:true})).toBeVisible();
  await expect(palette.getByText('FINAL02 창 간 생성 일정',{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'일정 삭제',exact:true}).click();
  const consent=page.getByRole('alertdialog').or(page.getByRole('dialog',{name:'일정 관리',exact:true}));
  await consent.getByRole('button',{name:'일정 삭제',exact:true}).click();
  await expect(palette.getByText('FINAL02 창 간 수정 일정',{exact:true})).toHaveCount(0);
  await expect(palette.locator('[data-widget-type="today-summary"]').getByText('0 일정 · 0 업무',{exact:true})).toBeVisible();
  await page.getByRole('dialog').last().locator('.rose-dialog-header button[aria-label$=" 닫기"]').click();
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>!w.webContents.getURL().includes('/palette/'))?.hide());
  await shot(palette,'11-cross-window-deleted');
 });
 await step('six-week-month-overflow-and-legible-lines',async()=>{
  const seeded=await page.evaluate(async()=>{
   const api=window.electronWork.events;let current=await api.load();if(!current.ok)throw Error('Local store missing');
   for(let n=0;n<9;n++){
    const draft={id:crypto.randomUUID(),title:'FINAL02 상세 일정 '+n+' 긴 업무 제목의 날짜와 글자 잘림을 확인하는 합성 자료',startDate:'2026-08-31',endDate:'2026-08-31',allDay:true,startTime:null,endTime:null,description:'합성 검수',location:'',category:'보고'};
    current=await api.save({event:draft,expectedRevision:current.data.document.revision,expectedUpdatedAt:null});if(!current.ok)throw Error('Synthetic seed failed');
   }return true;
  });
  expect(seeded).toBe(true);
  const calendar=palette.locator('[data-widget-type="monthly-calendar"]');
  const current=await palette.evaluate(()=>({year:new Date().getFullYear(),month:new Date().getMonth()}));
  let offset=(current.year-2026)*12+current.month-7;
  for(let n=0;n<Math.abs(offset);n++)await calendar.getByRole('button',{name:offset>0?'이전 달':'다음 달',exact:true}).click();
  await expect(calendar.locator('.calendar-grid')).toHaveClass(/has-6-weeks/);
  for(const [width,height]of [[1280,800],[900,680]]){
   await app.evaluate(({BrowserWindow},size)=>{for(const w of BrowserWindow.getAllWindows().filter(w=>w.webContents.getURL().includes('/palette/'))){w.unmaximize();w.setBounds({x:0,y:0,...size});}}, {width,height});
   const more=calendar.getByRole('button',{name:/개 일정 더 있음/});
   await expect(more).toBeVisible();
   await expect(calendar.locator('.calendar-cell:has(.calendar-event-overflow)')).toHaveCount(1);
   const fit=await calendar.locator('.calendar-cell:has(.calendar-event-overflow)').evaluateAll(cells=>cells.every(cell=>{
    const parent=cell.getBoundingClientRect();
    return [...cell.querySelectorAll('.calendar-date,.calendar-event,.calendar-event-overflow')].every(el=>{const r=el.getBoundingClientRect();return r.top>=parent.top-1&&r.bottom<=parent.bottom+1&&r.height>=13;});
   }));
   expect(fit).toBe(true);
   await shot(palette,'12-six-week-'+width);
   await more.click();
   await expect(palette.getByRole('dialog').last().getByText(/FINAL02 상세 일정/)).toHaveCount(9);
   await shot(palette,'13-overflow-detail-'+width);
   await palette.getByRole('dialog').last().locator('.rose-dialog-header button[aria-label$=" 닫기"]').click();
  }
 });

 await step('edit-cancel-save-and-dock',async()=>{
  await palette.getByRole('button',{name:'위젯 편집',exact:true}).click();
  await palette.getByRole('button',{name:'기본 업무 배치',exact:true}).click();
  await palette.getByRole('button',{name:'취소',exact:true}).click();
  expect(geometry(await palette.evaluate(()=>window.electronPalette.readSurface()))).toEqual(saved);
  await palette.getByRole('button',{name:'위젯 편집',exact:true}).click();
  const clock=palette.locator('[data-widget-type="clock"]');
  const handle=clock.getByRole('button',{name:'날짜·시계 이동'});
  const box=await handle.boundingBox();if(!box)throw Error('Drag handle absent');
  await palette.mouse.move(box.x+box.width/2,box.y+box.height/2);await palette.mouse.down();await palette.mouse.move(box.x-120,box.y+75,{steps:10});await palette.mouse.up();
  const resize=await clock.locator('.react-resizable-handle-se').boundingBox();if(!resize)throw Error('Resize handle absent');
  const beforeWidth=(await clock.boundingBox()).width;
  await palette.mouse.move(resize.x+resize.width/2,resize.y+resize.height/2);await palette.mouse.down();await palette.mouse.move(resize.x+100,resize.y+45,{steps:10});await palette.mouse.up();
  await expect.poll(async()=>Math.round((await clock.boundingBox()).width)).not.toBe(Math.round(beforeWidth));
  await palette.getByRole('button',{name:'완료',exact:true}).click();
  const moved=geometry(await palette.evaluate(()=>window.electronPalette.readSurface()));
  expect(moved).not.toEqual(saved);saved=moved;
  await shot(palette,'06-saved-widget-move');
 });



 await step('dock-home-existing-workspace-and-minimized-restore',async()=>{
  const original=await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>!w.webContents.getURL().includes('/palette/'));return {id:w.id,visible:w.isVisible()};});
  const home=palette.getByRole('navigation',{name:'주요 기능'}).getByRole('button',{name:'홈',exact:true});
  await home.click();
  await expect.poll(()=>app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).isVisible(),original.id)).toBe(true);
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).minimize(),original.id);
  await expect.poll(()=>app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).isMinimized(),original.id)).toBe(true);
  await home.click();
  await expect.poll(()=>app.evaluate(({BrowserWindow},id)=>({visible:BrowserWindow.fromId(id).isVisible(),minimized:BrowserWindow.fromId(id).isMinimized()}),original.id)).toEqual({visible:true,minimized:false});
  expect(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().filter(w=>!w.webContents.getURL().includes('/palette/')).length)).toBe(1);
  await shot(page,'07-dock-home-workspace');
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).hide(),original.id);
 });
 await close();
 const data=join(profile,'test-runs',id,'user-data');
 const sentinel=join(data,'work-data','google-calendar','credentials.bin');await mkdir(join(data,'work-data','google-calendar','cache'),{recursive:true});await writeFile(sentinel,'synthetic opaque credential sentinel, never a real token');
 const cached=join(data,'work-data','google-calendar','cache','retained.bin');await writeFile(cached,'synthetic opaque cache sentinel');
 await launch();await findPalette();
 await step('restart-preserves-layout-and-google-files',async()=>{
  await expect(page.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'})).toHaveCount(0);
  expect(geometry(await palette.evaluate(()=>window.electronPalette.readSurface()))).toEqual(saved);
  expect(await readFile(sentinel,'utf8')).toBe('synthetic opaque credential sentinel, never a real token');
  expect(await readFile(cached,'utf8')).toBe('synthetic opaque cache sentinel');
  await shot(palette,'07-restarted-layout');
 });
 await close();

 id=randomUUID();
 const legacy=join(profile,'test-runs',id,'user-data','poc-settings');await mkdir(legacy,{recursive:true});
 await writeFile(join(legacy,'onboarding.json'),JSON.stringify({version:1,completed:true}));
 await step('create-prior-version-synthetic-profile',async()=>{
  await launch(process.env.RC_APPROVED_EXE);
  const info=await page.evaluate(()=>window.electronP0.info());
  expect(info.sourceSha).toBe('0d3082963fa3914cfc605220a832f189cab0fbf4');
  await page.evaluate(()=>window.electronP0.desktopSurface.write('palette'));
  await findPalette();
  const old=await palette.evaluate(()=>window.electronPalette.readSurface());saved=geometry(old);
  expect(saved.length).toBeGreaterThan(0);
  await close();
 });
 const layout=await readFile(join(legacy,'layout.json'));
 await launch();await findPalette();
 await step('existing-profile-upgrade',async()=>{
  await expect(page.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'})).toHaveCount(0);
  expect(await readFile(join(legacy,'layout.json'))).toEqual(layout);
  expect(geometry(await palette.evaluate(()=>window.electronPalette.readSurface()))).toEqual(saved);
  await shot(palette,'08-prior-version-profile-preserved');
 });
}catch(e){report.launchError=String(e.message).slice(0,1000);process.exitCode=1;}
finally{
 await close().catch(()=>{report.cleanup='FAIL normal close';process.exitCode=1;});
 const ps=spawnSync('powershell.exe',['-NoProfile','-Command',"$root=[IO.Path]::GetDirectoryName($env:RC_GUI_EXE)+'\\';for($i=0;$i -lt 30;$i++){$p=@(Get-CimInstance Win32_Process|Where-Object{$_.ExecutablePath -and $_.ExecutablePath.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)});if(!$p.Count){break};Start-Sleep -Milliseconds 100};$p.Count"],{env:{...process.env,RC_GUI_EXE:exe}});
 report.residualProcesses=Number(ps.stdout?.toString().trim());report.cleanup=report.residualProcesses===0?'PASS':'FAIL';
 report.status=report.launchError||report.steps.some(s=>s.result==='FAIL')||report.cleanup!=='PASS'?'CONDITIONAL':'PASS';
 const hashes=[];for(const n of await readdir(out)){if(n.endsWith('.png'))hashes.push(createHash('sha256').update(await readFile(join(out,n))).digest('hex')+'  '+n);}
 await writeFile(join(out,'SCREENSHOT-SHA256SUMS.txt'),hashes.join('\n')+'\n');
 await writeFile(join(out,'WINDOWS-GUI.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));if(report.status!=='PASS')process.exitCode=1;
}
