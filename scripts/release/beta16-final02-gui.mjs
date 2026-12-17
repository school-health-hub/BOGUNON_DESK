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
const report={sourceSha:process.env.RC_PRODUCT_SHA||process.env.GITHUB_SHA,platform:process.platform,actualPackagedElectron:true,steps:[],osDpi125:'NOT RUN',osDpi150:'NOT RUN',liveBogunon:'NOT RUN; previous evidence retained, no account login',googleOAuth:'EXCLUDED',cleanup:'NOT RUN'};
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
   const windowHandle=await app.browserWindow(palette);
   await windowHandle.evaluate(w=>w.unmaximize());
   await expect.poll(()=>windowHandle.evaluate(w=>w.isMaximized())).toBe(false);
   await windowHandle.evaluate((w,size)=>w.setBounds({x:0,y:0,...size}),{width,height});
   await expect.poll(()=>windowHandle.evaluate(w=>({width:w.getBounds().width,height:w.getBounds().height}))).toEqual({width,height});
   await palette.evaluate(()=>document.fonts.ready);
   await palette.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));

   const more=calendar.getByRole('button',{name:/개 일정 더 있음/});
   await expect(more).toBeVisible();
   await expect(calendar.locator('.calendar-cell:has(.calendar-event-overflow)')).toHaveCount(1);
   const readFit=()=>calendar.locator('.calendar-cell:has(.calendar-event-overflow)').evaluateAll(cells=>cells.map(cell=>{
    const p=cell.getBoundingClientRect();
    const elements=[...cell.querySelectorAll('.calendar-date,.calendar-event,.calendar-event-overflow')].map(el=>{
     const r=el.getBoundingClientRect();return {kind:el.className,top:r.top,bottom:r.bottom,height:r.height,inside:r.top>=p.top-1&&r.bottom<=p.bottom+1&&r.height>=13};
    });
    return {cell:{top:p.top,bottom:p.bottom,height:p.height},elements,fit:elements.length>1&&elements.every(e=>e.inside)};
   }));
   await expect.poll(async()=>{const rows=await readFit();report.lastCalendarMeasurement={width,height,rows};return rows.length===1&&rows.every(r=>r.fit);},{timeout:10000}).toBe(true);
   report.calendarMetrics??=[];report.calendarMetrics.push({width,height,viewport:await palette.evaluate(()=>({width:innerWidth,height:innerHeight,zoomDevicePixelRatio:devicePixelRatio})),rows:await readFit()});
   console.log(JSON.stringify({calendarMetrics:report.calendarMetrics.at(-1)}));
   await shot(palette,'12-six-week-'+width);
   await more.click();
   await expect(palette.getByRole('dialog').last().locator('.lc-agenda-card').first().locator('li .lc-entry')).toHaveCount(9);
   for(let n=0;n<9;n++)await expect(palette.getByRole('dialog').last().locator('.lc-agenda-card').first().locator('strong').filter({hasText:'FINAL02 상세 일정 '+n+' '})).toHaveCount(1);
   await shot(palette,'13-overflow-detail-'+width);
   await palette.getByRole('dialog').last().locator('.rose-dialog-header button[aria-label$=" 닫기"]').click();
  }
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
