// Real Windows packaged Electron, isolated synthetic profile, no hosted credentials.
import {_electron,expect} from '@playwright/test';
import {mkdir,writeFile,readFile,readdir} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import pngjs from 'pngjs';
const {PNG}=pngjs;
const root=resolve(process.env.RC_PRIVATE,'final04-gui'),out=process.env.RC_EVIDENCE,profile=join(root,'profile'),id=randomUUID();
for(const p of [profile,join(root,'appdata'),join(root,'localappdata'),join(root,'temp')])await mkdir(p,{recursive:true});
const env={};for(const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[key])env[key]=process.env[key];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});
const exe=resolve(process.env.RC_GUI_EXE||'release-electron-p0/win-unpacked/BOGUNON DESK.exe');
const report={sourceSha:process.env.RC_PRODUCT_SHA||process.env.GITHUB_SHA,controllerSha:process.env.GITHUB_SHA,platform:process.platform,actualPackagedElectron:!process.env.RC_GUI_APP,syntheticDataOnly:true,steps:[],osDpi125:'NOT RUN',osDpi150:'NOT RUN',multiMonitor:'NOT RUN',hosted:'NOT RUN',googleCalendar:'EXCLUDED'};
let backdropApp;let app,page,palette,mainId,originalPaletteBounds,savedGeometry;
const geometry=surface=>surface.layout.widgets.filter(row=>surface.ownedWidgetIds.includes(row.id)).map(({id,x,y,w,h,visible})=>({id,x,y,w,h,visible})).sort((a,b)=>a.id.localeCompare(b.id));
const shot=(p,name)=>p.screenshot({path:join(out,name+'.png')});
const step=async(name,fn)=>{try{await fn();report.steps.push({name,result:'PASS'});}catch(error){report.steps.push({name,result:'FAIL',detail:String(error.stack||error).slice(0,1600)});if(palette&&!palette.isClosed())await shot(palette,'FAIL-'+name).catch(()=>{});}console.log(JSON.stringify(report.steps.at(-1)));};
const launch=async()=>{app=await _electron.launch({executablePath:exe,args:process.env.RC_GUI_APP?[process.env.RC_GUI_APP]:[],env,chromiumSandbox:true,timeout:60000});page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronP0);mainId=await(await app.browserWindow(page)).evaluate(w=>w.id);};
const mainVisible=()=>app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id)?.isVisible(),mainId);
const findPalette=async()=>{await expect.poll(()=>app.windows().some(p=>p.url().includes('/palette/')),{timeout:20000}).toBe(true);for(const candidate of app.windows().filter(p=>p.url().includes('/palette/'))){if((await candidate.evaluate(()=>window.electronPalette.readSurface())).dockVisible){palette=candidate;break;}}if(!palette)throw Error('Dock surface absent');await expect(palette.locator('.palette-dock-region')).toBeVisible();};
const size=async(p,width,height)=>{const w=await app.browserWindow(p);await w.evaluate(w=>w.unmaximize());await expect.poll(()=>w.evaluate(w=>w.isMaximized())).toBe(false);await w.evaluate((w,b)=>w.setBounds({x:0,y:0,...b}),{width,height});await expect.poll(()=>w.evaluate(w=>({width:w.getBounds().width,height:w.getBounds().height}))).toEqual({width,height});await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));};
const frame=async(name)=>{const raw=await app.evaluate(async({desktopCapturer,screen,BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>w.getTitle().startsWith('BOGUNON DESK Desktop Palette'));const d=screen.getDisplayMatching(w.getBounds()),sources=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:d.bounds.width,height:d.bounds.height}});const source=sources.find(row=>row.display_id===String(d.id))??sources[0];return {png:source.thumbnail.toPNG().toString('base64'),display:d.bounds,window:w.getBounds()};});const bytes=Buffer.from(raw.png,'base64');await writeFile(join(out,name+'.png'),bytes);const png=PNG.sync.read(bytes);const samples=[[8,8],[raw.window.width/2,8],[8,raw.window.height-8]].map(([x,y])=>{const px=Math.max(0,Math.min(png.width-1,Math.round((raw.window.x+x-raw.display.x)*png.width/raw.display.width))),py=Math.max(0,Math.min(png.height-1,Math.round((raw.window.y+y-raw.display.y)*png.height/raw.display.height))),offset=(py*png.width+px)*4;return [...png.data.subarray(offset,offset+3)];});return {samples,window:raw.window,display:raw.display};};

let nativeCapture;let baselinePNG;

const captureBaseline=async(label)=>{
 const raw=await backdropApp.evaluate(async({desktopCapturer,screen})=>{const d=screen.getPrimaryDisplay();const s=(await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:d.bounds.width,height:d.bounds.height}})).find(s=>s.display_id===String(d.id));return {png:s.thumbnail.toPNG().toString('base64'),bounds:d.bounds};});
 const bytes=Buffer.from(raw.png,'base64');await writeFile(join(out,'baseline-'+label+'.png'),bytes);baselinePNG=PNG.sync.read(bytes);report.baselineBounds=raw.bounds;
};

const startNativeCapture=async(label)=>{
 await captureBaseline(label);
 if(nativeCapture)throw Error('Previous capture incomplete');
 const dir=join(out,'native-'+label);
 const child=spawn('pwsh.exe',['-NoProfile','-File','scripts/release/beta16-final04-capture.ps1','-OutputRoot',dir],{stdio:['ignore','pipe','pipe']});
 let error='';child.stderr.on('data',data=>{error+=data.toString();});const done=new Promise(resolve=>child.once('exit',code=>resolve({code,error})));
 await expect.poll(async()=>readFile(join(dir,'ready'),'utf8').catch(()=>''),{timeout:15000}).toContain('ready');
 nativeCapture={dir,child,done,label};
};
const finishNativeCapture=async()=>{
 const cap=nativeCapture;if(!cap)return;nativeCapture=null;
 await writeFile(join(cap.dir,'stop'),'stop');const completed=await cap.done;expect(completed.code).toBe(0);
 const data=JSON.parse(await readFile(join(cap.dir,'capture.json'),'utf8'));
 expect(data.frames.length).toBeGreaterThan(3);
 // All of the top strip is empty Palette canvas; compare actual GDI screen pixels,
 // not renderer alpha, against the pre-transition actual Windows desktop baseline.
 const bound=originalPaletteBounds;const samples=[];
 for(const row of data.frames){
  const png=PNG.sync.read(await readFile(join(cap.dir,row.file)));
  let bad=0,total=0;for(let x=bound.x+4;x<bound.x+bound.width-4;x+=4)for(let y=bound.y+3;y<bound.y+11;y+=3){
   const px=Math.round((x-data.bounds.x)*png.width/data.bounds.width),py=Math.round((y-data.bounds.y)*png.height/data.bounds.height),i=(py*png.width+px)*4;
   const rgb=[...png.data.subarray(i,i+3)];total++;const prior=[...baselinePNG.data.subarray(i,i+3)];if(prior.every(c=>c>245)||prior.every(c=>c<12)||rgb.some((c,k)=>Math.abs(c-prior[k])>8))bad++;
  }
  samples.push({...row,bad,total});
 }
 report.nativeSequences??=[];report.nativeSequences.push({label:cap.label,method:'Windows GDI CopyFromScreen',bounds:data.bounds,frames:samples});
 expect(samples.filter(row=>row.bad>0)).toEqual([]);
};
const assertInitialLayout=async()=>{
 const metrics=await palette.evaluate(()=>{
  const rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
  const widgets=[...document.querySelectorAll('[data-widget-type]')].map(el=>({id:el.getAttribute('data-widget-type'),...rect(el),surface:rect(el.querySelector('.widget-frame'))}));
  const dock=rect(document.querySelector('.palette-dock-region')),controls=rect(document.querySelector('.palette-edit-controls')),cal=document.querySelector('[data-widget-type="monthly-calendar"]');
  return {viewport:{width:innerWidth,height:innerHeight},widgets,dock,controls,calendar:[cal,...cal.querySelectorAll('.widget-frame,.widget-frame__body,.calendar-panel,.calendar-grid')].map(el=>({class:el.className,overflow:el.scrollWidth-el.clientWidth,...rect(el)})),clockDate:rect(document.querySelector('[data-widget-type="clock"] .time-card__date')),surfaceOverflow:[...document.querySelectorAll('[data-widget-type="clock"] .widget-frame__body,[data-widget-type="today-summary"] .widget-frame__body')].map(el=>({type:el.closest('[data-widget-type]').getAttribute('data-widget-type'),overflow:el.scrollHeight-el.clientHeight})),cells:[...cal.querySelectorAll('.calendar-weekday')].map(rect)};
 });
 report.initialLayout=metrics;await shot(palette,'04-workarea-starter-no-overlap');
 const overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
 for(const a of metrics.widgets){
  for(const b of metrics.widgets)if(a.id!==b.id){expect(overlap(a,b)).toBe(false);expect(overlap(a.surface,b.surface)).toBe(false);}
  expect(overlap(a.surface,metrics.dock)).toBe(false);expect(overlap(a.surface,metrics.controls)).toBe(false);
  expect(a.surface.bottom).toBeLessThanOrEqual(metrics.viewport.height+1);expect(a.surface.right).toBeLessThanOrEqual(metrics.viewport.width+1);
 }
 for(const c of metrics.calendar)expect(c.overflow).toBeLessThanOrEqual(1);
 expect(metrics.widgets.find(w=>w.id==='monthly-calendar').surface.height).toBeGreaterThanOrEqual(metrics.widgets.find(w=>w.id==='monthly-calendar').height-2);
 expect(metrics.clockDate.bottom).toBeLessThanOrEqual(metrics.widgets.find(w=>w.id==='clock').surface.bottom-1);for(const s of metrics.surfaceOverflow)expect(s.overflow).toBeLessThanOrEqual(1);
 expect(metrics.cells).toHaveLength(7);
 for(const c of metrics.cells){expect(c.width).toBeGreaterThan(25);expect(c.right).toBeLessThanOrEqual(metrics.calendar[0].right);}
 report.initialLayout=metrics;await shot(palette,'04-workarea-starter-no-overlap');
};

try{
 const fixture=join(root,'desktop-fixture');await mkdir(fixture,{recursive:true});
 await writeFile(join(fixture,'package.json'),JSON.stringify({name:'qa-synthetic-desktop',main:'main.cjs'}));
 await writeFile(join(fixture,'main.cjs'),"const {app,BrowserWindow,screen}=require('electron');app.whenReady().then(async()=>{const w=new BrowserWindow({...screen.getPrimaryDisplay().workArea,show:false,frame:false,focusable:false,skipTaskbar:true,backgroundColor:'#5a8879'});await w.loadURL('data:text/html,<html style=\\\"background:%235a8879\\\"></html>');await w.webContents.capturePage();/* Hidden capture controller; no visual backdrop is substituted. */});app.on('window-all-closed',()=>app.quit());");
 backdropApp=await _electron.launch({executablePath:(await import('electron')).default,args:[fixture],env,chromiumSandbox:true,timeout:60000});
 await (await backdropApp.firstWindow()).waitForLoadState('load');
 await launch();
 await step('transparent-first-presentation',async()=>{
  const guide=page.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'});await expect(guide).toBeVisible({timeout:20000});await shot(page,'01-first-guide');
  await app.evaluate(async({app,BrowserWindow,screen,desktopCapturer},mainId)=>{
   const workspace=BrowserWindow.fromId(mainId),display=screen.getPrimaryDisplay();
   workspace.moveTop();
   globalThis.__final03={backdropId:null,frames:[],shows:[],capture:null,workAreas:screen.getAllDisplays().map(d=>({id:d.id,bounds:d.bounds,workArea:d.workArea,scaleFactor:d.scaleFactor}))};
   app.on('browser-window-created',(_event,w)=>{if(!w.getTitle().startsWith('BOGUNON DESK Desktop Palette'))return;w.once('show',()=>{
    const state=globalThis.__final03;state.shows.push({background:w.getBackgroundColor(),bounds:w.getBounds()});
    state.capture=(async()=>{for(let n=0;n<6;n++){const d=screen.getDisplayMatching(w.getBounds()),sources=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:d.bounds.width,height:d.bounds.height}}),source=sources.find(row=>row.display_id===String(d.id))??sources[0];state.frames.push({png:source.thumbnail.toPNG().toString('base64'),display:d.bounds,window:w.getBounds()});await new Promise(resolve=>setTimeout(resolve,80));}})();
   });});
  },mainId);
  for(let n=0;n<3;n++)await guide.getByRole('button',{name:'다음',exact:true}).click();
  await startNativeCapture('first-start');await guide.getByRole('button',{name:'BOGUNON DESK 시작하기',exact:true}).click();
  await findPalette();originalPaletteBounds=await(await app.browserWindow(palette)).evaluate(w=>w.getBounds());await expect.poll(mainVisible).toBe(false);
  const source=await page.evaluate(()=>window.electronP0.info());expect(source.sourceSha).toBe(report.sourceSha);
  originalPaletteBounds=await(await app.browserWindow(palette)).evaluate(w=>w.getBounds());
  const captured=await app.evaluate(async()=>{const state=globalThis.__final03;await state.capture;return {shows:state.shows,frames:state.frames,workAreas:state.workAreas};});
  report.nativeWorkAreas=captured.workAreas;report.firstShows=captured.shows;expect(captured.shows).toHaveLength(1);// Electron getBackgroundColor returns RGB on Windows; opacity is verified from native composited pixels below.
  report.firstFrameProbes=[];
  for(const [index,row]of captured.frames.entries()){
   const bytes=Buffer.from(row.png,'base64'),png=PNG.sync.read(bytes);await writeFile(join(out,'02-first-visible-'+index+'.png'),bytes);
   const points=[[8,8],[row.window.width/2,8]].map(([x,y])=>{const px=Math.min(png.width-1,Math.max(0,Math.round((row.window.x+x-row.display.x)*png.width/row.display.width))),py=Math.min(png.height-1,Math.max(0,Math.round((row.window.y+y-row.display.y)*png.height/row.display.height))),i=(py*png.width+px)*4;return [...png.data.subarray(i,i+3)];});
   report.firstFrameProbes.push(points);
   for(const [n,[x,y]]of [[8,8],[row.window.width/2,8]].entries()){
    const px=Math.round((row.window.x+x-row.display.x)*png.width/row.display.width),py=Math.round((row.window.y+y-row.display.y)*png.height/row.display.height),i=(py*png.width+px)*4;
    const prior=[...baselinePNG.data.subarray(i,i+3)];expect(points[n].every((channel,k)=>Math.abs(channel-prior[k])<=8)).toBe(true);
   }
  }
  expect(captured.frames).toHaveLength(6);await finishNativeCapture();await assertInitialLayout();
  const monthly=palette.locator('[data-widget-type="monthly-calendar"]');for(let n=0;n<12&&!await monthly.locator('.has-6-weeks').count();n++)await monthly.getByRole('button',{name:'이전 달',exact:true}).click();await expect(monthly.locator('.has-6-weeks')).toBeVisible();
  const sixWeek=await monthly.locator('.calendar-grid').evaluate(el=>({width:el.clientWidth,overflow:el.scrollWidth-el.clientWidth,rows:[...el.querySelectorAll('.calendar-cell')].length}));expect(sixWeek.rows).toBe(42);expect(sixWeek.overflow).toBeLessThanOrEqual(1);report.sixWeek=sixWeek;await frame('04-native-workarea-sixweeks');await monthly.getByRole('button',{name:'오늘',exact:true}).click();
  expect(await palette.evaluate(()=>getComputedStyle(document.body).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  expect(await palette.locator('[data-widget-type]').count()).toBe(4);
  const security=await app.evaluate(({ipcMain,app})=>({google:[...ipcMain._invokeHandlers.keys()].filter(k=>k.includes('google-calendar')),finance:ipcMain._invokeHandlers.has('p2:finance:load'),data:app.getPath('userData')}));
  expect(security.google).toEqual([]);expect(security.finance).toBe(true);const rel=relative(root,security.data);expect(!rel.startsWith('..')&&!isAbsolute(rel)).toBe(true);
  await shot(palette,'03-four-widgets');
 });


 await step('three-all-day-and-timed-overlap-list-flow',async()=>{
  await palette.locator('[data-widget-type="monthly-calendar"] .calendar-cell.is-today .calendar-date-action').click();
  let dialog=palette.getByRole('dialog').last();
  const add=async(title,range)=>{
   await dialog.locator('.lc-header-add').click();await dialog.getByLabel('일정 제목',{exact:true}).fill(title);
   if(range){await dialog.getByLabel('종일 일정',{exact:true}).uncheck();await dialog.getByLabel('시작 시간 KST',{exact:true}).fill(range[0]);await dialog.getByLabel('종료 시간 KST',{exact:true}).fill(range[1]);}
  };
  const save=async()=>{await dialog.getByRole('button',{name:'일정 저장',exact:true}).click();await expect(dialog.getByLabel('일정 제목',{exact:true})).toHaveCount(0);await expect(dialog.locator('.lc-header-add')).toBeVisible();};
  report.listDate=await dialog.locator('.rose-dialog-header h1').innerText();
  for(let n=1;n<=3;n++){await add('FINAL03 종일 '+n);await expect(dialog.getByText(/시간이 겹치는 일정/)).toHaveCount(0);await save();await expect(dialog.locator('.lc-entry').filter({hasText:'FINAL03 종일 '+n})).toHaveCount(1);expect(await dialog.locator('.rose-dialog-header h1').innerText()).toBe(report.listDate);}
  expect(await mainVisible()).toBe(false);await expect.poll(()=>palette.locator('[data-widget-type="monthly-calendar"] .calendar-event').count()).toBeGreaterThan(0);await shot(palette,'04-three-all-day-list');
  await add('FINAL03 시간 기준',['09:00','10:00']);await expect(dialog.getByText(/시간이 겹치는 일정/)).toHaveCount(0);await save();
  await add('FINAL03 시간 겹침',['09:30','10:30']);await expect(dialog.getByText(/시간이 겹치는 일정 1개:/)).toBeVisible();
  const before=await frame('05-before-confirm-desktop');
  await dialog.getByRole('button',{name:'일정 저장',exact:true}).click();
  const consent=palette.locator('.work-confirmation');await expect(consent).toBeVisible();
  expect(await consent.evaluate(el=>({background:getComputedStyle(el).backgroundColor,filter:getComputedStyle(el).backdropFilter}))).toEqual({background:'rgba(0, 0, 0, 0)',filter:'none'});
  const during=await frame('06-confirm-desktop-transparent');report.popupProbe={before:before.samples,during:during.samples};
  expect(during.samples).toEqual(before.samples);expect(await mainVisible()).toBe(false);
  await consent.getByRole('button',{name:'취소',exact:true}).click();
  expect((await palette.evaluate(()=>window.electronPaletteCalendarEvents.load())).data.document.events).toHaveLength(4);
  await expect(dialog.getByLabel('일정 제목',{exact:true})).toHaveValue('FINAL03 시간 겹침');
  await dialog.getByRole('button',{name:'일정 저장',exact:true}).click();await palette.locator('.work-confirmation').getByRole('button',{name:'저장',exact:true}).click();
  await expect(dialog.getByLabel('일정 제목',{exact:true})).toHaveCount(0);
  await add('FINAL03 시간 인접',['10:30','11:00']);await expect(dialog.getByText(/시간이 겹치는 일정/)).toHaveCount(0);await save();
  await dialog.locator('.lc-entry').filter({hasText:'FINAL03 시간 인접'}).click();
  const audit=dialog.locator('.lc-audit');await expect(audit).toBeVisible();expect(await audit.innerText()).not.toMatch(/T\d\d:|\.\d{3}Z/);
  await dialog.getByRole('button',{name:'일정 수정',exact:true}).click();await expect(dialog.getByText(/시간이 겹치는 일정/)).toHaveCount(0);await save();
  expect((await palette.evaluate(()=>window.electronPaletteCalendarEvents.load())).data.document.events).toHaveLength(6);
  await expect(palette.locator('[data-widget-type="today-summary"]').getByText('6 일정 · 0 업무',{exact:true})).toBeVisible();
  await shot(palette,'07-calendar-continuous-list');
  await dialog.locator('.rose-dialog-header button[aria-label$=" 닫기"]').click();
 });
 await step('independent-task-completion-and-immediate-totals',async()=>{
  const tasks=palette.locator('[data-widget-type="today-tasks"]');
  await tasks.getByRole('button',{name:'할 일 추가',exact:true}).click();
  const dialog=palette.getByRole('dialog',{name:'할 일 추가',exact:true});
  await expect(dialog).toBeVisible();expect(await mainVisible()).toBe(false);
  await dialog.getByLabel('업무 제목',{exact:true}).fill('FINAL03 합성 할 일');await shot(palette,'08-task-composer');
  await dialog.getByRole('button',{name:'할 일 저장',exact:true}).click();await expect(dialog).toHaveCount(0);
  const checkbox=tasks.getByRole('checkbox',{name:'FINAL03 합성 할 일 완료 처리',exact:true});await expect(checkbox).toBeVisible();report.taskMetrics=await tasks.evaluate(node=>[node,...node.querySelectorAll('.panel__header,.task-progress,.task-completed-filter,.task-list,.task-check')].map(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {kind:el.className,top:r.top,bottom:r.bottom,height:r.height,clientHeight:el.clientHeight,scrollHeight:el.scrollHeight,minHeight:s.minHeight,overflow:s.overflow};}));console.log(JSON.stringify({taskMetrics:report.taskMetrics}));await checkbox.click();
  await expect(tasks.getByRole('checkbox',{name:'FINAL03 합성 할 일 완료 해제',exact:true})).toHaveAttribute('aria-checked','true');
  await expect(tasks.getByText('1개 중 1개 완료',{exact:true})).toBeVisible();await expect(tasks.getByText('100%',{exact:true})).toBeVisible();
  await expect(palette.locator('[data-widget-type="today-summary"]').getByText('6 일정 · 1 업무',{exact:true})).toBeVisible();
  await expect(tasks.getByText('등록된 할 일이 없습니다.',{exact:true})).toHaveCount(0);
  await tasks.getByRole('checkbox',{name:'완료 항목 숨기기',exact:true}).check();await expect(tasks.getByRole('checkbox',{name:'FINAL03 합성 할 일 완료 해제',exact:true})).toHaveCount(0);
  await tasks.getByRole('checkbox',{name:'완료 항목 숨기기',exact:true}).uncheck();await tasks.getByRole('checkbox',{name:'FINAL03 합성 할 일 완료 해제',exact:true}).click();
  await expect(checkbox).toHaveAttribute('aria-checked','false');await checkbox.click();
  await expect(tasks.getByRole('checkbox',{name:'FINAL03 합성 할 일 완료 해제',exact:true})).toHaveAttribute('aria-checked','true');
  await expect(tasks.getByRole('button',{name:'할 일 추가',exact:true})).toBeVisible();
  expect(await mainVisible()).toBe(false);await shot(palette,'09-completed-task-retained');
 });
 await step('memo-one-title-save-reopen-without-main',async()=>{
  const open=()=>palette.locator('.palette-dock-region').getByRole('button',{name:'빠른 메모',exact:true}).click();
  await open();let dialog=palette.getByRole('dialog',{name:'빠른 메모',exact:true});
  await expect(dialog.locator('h1')).toHaveCount(1);await expect(dialog.locator('.panel__title')).toHaveCount(0);
  await dialog.getByLabel('빠른 메모 입력',{exact:true}).fill('FINAL03 합성 메모 — 저장과 다시 열기');
  await dialog.getByRole('button',{name:'저장',exact:true}).click();await expect(dialog.locator('[data-memo-status]')).toHaveText('메모 저장됨');
  await shot(palette,'10-memo-single-paper');await dialog.getByRole('button',{name:'빠른 메모 닫기',exact:true}).click();
  await open();dialog=palette.getByRole('dialog',{name:'빠른 메모',exact:true});await expect(dialog.getByLabel('빠른 메모 입력',{exact:true})).toHaveValue('FINAL03 합성 메모 — 저장과 다시 열기');
  expect((await palette.evaluate(()=>window.electronPalette.readMemo())).data.text).toBe('FINAL03 합성 메모 — 저장과 다시 열기');
  expect(await mainVisible()).toBe(false);await dialog.getByRole('button',{name:'빠른 메모 닫기',exact:true}).click();
 });
 await step('bento-workspace-and-calendar-notifications',async()=>{
  await palette.locator('.palette-dock-region').getByRole('button',{name:'홈',exact:true}).click();await expect.poll(mainVisible).toBe(true);
  await expect(page.locator('.workspace-start')).toBeVisible();await expect(page.getByRole('button',{name:'화면 꾸미기',exact:true})).toBeVisible();
  await expect(page.locator('.workspace-start__tool')).toHaveCount(6);await expect(page.locator('.workspace-start').getByText('6 일정 · 1 업무',{exact:true})).toBeVisible();
  await expect(page.locator('.workspace-start__tasks').getByRole('checkbox',{name:'FINAL03 합성 할 일 완료 해제',exact:true})).toBeVisible();
  for(const [width,height]of [[1280,800],[900,680]]){
   await size(page,width,height);
   const m=await page.evaluate(()=>({documentOverflow:document.documentElement.scrollWidth-innerWidth,startOverflow:document.querySelector('.workspace-start').scrollWidth-document.querySelector('.workspace-start').clientWidth}));
   expect(m.documentOverflow).toBeLessThanOrEqual(1);expect(m.startOverflow).toBeLessThanOrEqual(1);
   const visual=await page.evaluate(()=>{
    const main=document.querySelector('.workspace-dashboard'),shell=document.querySelector('.app-shell.has-start-home'),primary=document.querySelector('.workspace-start__primary'),r=main.getBoundingClientRect(),d=document.querySelector('.dock-zone').getBoundingClientRect(),s=getComputedStyle(primary);
    return {height:r.height,bottom:r.bottom,dockTop:d.top,windowHeight:innerHeight,background:s.backgroundColor,color:s.color,shellPadding:getComputedStyle(shell).padding,scrollHeight:main.scrollHeight,clientHeight:main.clientHeight};
   });
   expect(visual.background).toBe('rgb(140, 63, 92)');expect(visual.color).toBe('rgb(255, 255, 255)');
   expect(visual.height).toBeGreaterThan(height-200);expect(visual.dockTop-visual.bottom).toBeLessThan(65);
   report.workspaceVisual??=[];report.workspaceVisual.push({width,height,...visual});
   await shot(page,'11-workspace-'+width);
   await page.locator('.workspace-start__tools').scrollIntoViewIfNeeded();
   await expect(page.locator('.workspace-start__tool').filter({hasText:'MY FINANCE'})).toBeInViewport();
   await shot(page,'11-workspace-tools-'+width);
   await page.locator('.workspace-dashboard').evaluate(el=>{el.scrollTop=0;});
  }
  const w=await app.browserWindow(page);await w.evaluate(w=>w.maximize());await expect.poll(()=>w.evaluate(w=>w.isMaximized())).toBe(true);await shot(page,'12-workspace-maximized');await size(page,1280,800);
  await page.locator('.workspace-start__tool').filter({hasText:'MY FINANCE'}).click();
  await expect(page.locator(process.env.RC_GUI_APP?'.electron-finance-host,.electron-finance-blocked':'.electron-finance-host')).toBeVisible({timeout:20000});await shot(page,'13-finance-entry-retained');
  // Close via the existing Finance view rather than replacing its state or storage.
  const closeFinance=page.getByRole('button',{name:'보건 업무로',exact:true});await closeFinance.click();await expect(page.locator('.workspace-start')).toBeVisible();
  await page.locator('.workspace-start__agenda').getByRole('button',{name:'일정 추가',exact:true}).click();
  const dialog=page.getByRole('dialog').last();await dialog.getByRole('button',{name:'일정 추가',exact:true}).click();await dialog.getByLabel('일정 제목',{exact:true}).fill('FINAL03 업무 창에서 추가');
  await dialog.getByRole('button',{name:'일정 저장',exact:true}).click();await expect(dialog.getByLabel('일정 제목',{exact:true})).toHaveCount(0);
  await expect(dialog.getByRole('button',{name:'종일 · FINAL03 업무 창에서 추가',exact:true})).toBeVisible();
  await expect(palette.locator('[data-widget-type="today-summary"]').getByText('7 일정 · 1 업무',{exact:true})).toBeVisible();
  await dialog.locator('.rose-dialog-header button[aria-label$=" 닫기"]').click();
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).hide(),mainId);
 });


 await step('bounded-widget-resize-cancel-save-and-restore',async()=>{
  const windowHandle=await app.browserWindow(palette);
  await windowHandle.evaluate((w,b)=>{w.unmaximize();w.setBounds(b);},originalPaletteBounds);
  await expect.poll(()=>windowHandle.evaluate(w=>w.getBounds())).toEqual(originalPaletteBounds);
  await palette.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const initial=geometry(await palette.evaluate(()=>window.electronPalette.readSurface()));
  const calendar=palette.locator('[data-widget-type="monthly-calendar"]');
  await palette.getByRole('button',{name:'위젯 편집',exact:true}).click();await calendar.locator('.widget-frame__drag').click();
  const menu=palette.getByRole('complementary',{name:'선택한 위젯 메뉴'});
  for(const name of ['너비 −','너비 +','높이 −','높이 +','컴팩트 크기','이 모니터에서 숨기기','화면 안으로 가져오기'])await expect(menu.getByRole('button',{name,exact:true})).toBeVisible();
  await menu.getByRole('button',{name:'높이 +',exact:true}).click();
  const grown=geometry(await palette.evaluate(()=>window.electronPalette.readSurface()));
  report.boundaryExpansion={before:initial.find(row=>row.id==='widget-monthly-calendar'),after:grown.find(row=>row.id==='widget-monthly-calendar')};
  if(grown.find(row=>row.id==='widget-monthly-calendar').h===initial.find(row=>row.id==='widget-monthly-calendar').h)await expect(palette.getByText('화면 경계나 다른 위젯과 겹칩니다. 위치를 옮기거나 크기를 줄여 주세요.',{exact:true})).toBeVisible();
  await menu.getByRole('button',{name:'높이 −',exact:true}).click();
  await expect.poll(async()=>geometry(await palette.evaluate(()=>window.electronPalette.readSurface())).find(row=>row.id==='widget-monthly-calendar').h).toBe(8);
  await palette.getByRole('button',{name:'취소',exact:true}).click();await expect(palette.getByRole('button',{name:'완료',exact:true})).toHaveCount(0);await expect.poll(async()=>geometry(await palette.evaluate(()=>window.electronPalette.readSurface()))).toEqual(initial);
  await palette.getByRole('button',{name:'위젯 편집',exact:true}).click();
  const handle=calendar.locator('.react-resizable-handle-se');await handle.scrollIntoViewIfNeeded();
  const box=await handle.boundingBox();if(!box)throw Error('Bottom resize handle inaccessible');
  expect(box.y+box.height).toBeLessThanOrEqual(originalPaletteBounds.height+1);
  await palette.mouse.move(box.x+box.width/2,box.y+box.height/2);await palette.mouse.down();await palette.mouse.move(box.x+box.width/2,box.y-72,{steps:12});await palette.mouse.up();
  await expect.poll(async()=>geometry(await palette.evaluate(()=>window.electronPalette.readSurface())).find(row=>row.id==='widget-monthly-calendar').h).toBeLessThan(9);
  await palette.getByRole('button',{name:'완료',exact:true}).click();await expect(palette.getByRole('button',{name:'완료',exact:true})).toHaveCount(0);
  savedGeometry=geometry(await palette.evaluate(()=>window.electronPalette.readSurface()));
  const bounds=await palette.locator('[data-widget-type]').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {type:el.getAttribute('data-widget-type'),left:r.left,right:r.right,top:r.top,bottom:r.bottom};}));
  report.widgetBounds={nativeWindow:originalPaletteBounds,widgets:bounds};
  for(const row of bounds){expect(row.left).toBeGreaterThanOrEqual(-1);expect(row.right).toBeLessThanOrEqual(originalPaletteBounds.width+1);expect(row.bottom).toBeLessThanOrEqual(originalPaletteBounds.height+1);}
  await shot(palette,'14-workarea-resize-saved');
 });
 await app.close();app=null;
 await startNativeCapture('restart');await launch();
 await findPalette();await finishNativeCapture();
 await step('restart-retains-data-and-user-geometry',async()=>{
  await expect(page.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'})).toHaveCount(0);
  const surface=await palette.evaluate(()=>window.electronPalette.readSurface());if(savedGeometry)expect(geometry(surface)).toEqual(savedGeometry);else throw Error('No validated saved edit');
  expect((await palette.evaluate(()=>window.electronPalette.readMemo())).data.text).toBe('FINAL03 합성 메모 — 저장과 다시 열기');
  const tasks=await palette.evaluate(()=>window.electronPaletteTasks.load());expect(tasks.data.document.tasks).toHaveLength(1);expect(tasks.data.document.tasks[0].completed).toBe(true);
  expect((await palette.evaluate(()=>window.electronPaletteCalendarEvents.load())).data.document.events).toHaveLength(7);
  await expect(palette.locator('[data-widget-type="today-tasks"]').getByRole('checkbox',{name:'FINAL03 합성 할 일 완료 해제',exact:true})).toBeVisible();
  await shot(palette,'15-restarted-data-layout');
 });
}catch(error){report.launchError=String(error.stack||error).slice(0,1600);process.exitCode=1;}
finally{
 if(nativeCapture){await finishNativeCapture().catch(error=>{report.captureError=String(error);process.exitCode=1;});}
 if(backdropApp){await backdropApp.close().catch(()=>{});}
 if(app){try{await app.close();}catch(error){report.quitError=String(error.message).slice(0,400);process.exitCode=1;}}
 const processes=spawnSync('powershell.exe',['-NoProfile','-Command',"$root=[IO.Path]::GetDirectoryName($env:FINAL03_EXE)+'\\';for($i=0;$i -lt 30;$i++){$p=@(Get-CimInstance Win32_Process|Where-Object{$_.ExecutablePath -and $_.ExecutablePath.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)});if(!$p.Count){break};Start-Sleep -Milliseconds 100};$p.Count"],{env:{...process.env,FINAL03_EXE:exe}});
 report.residualProcesses=Number(processes.stdout?.toString().trim());
 report.status=report.launchError||report.quitError||report.steps.some(step=>step.result==='FAIL')||report.residualProcesses!==0?'HOLD':'PASS';
 const hashes=[];for(const name of await readdir(out,{recursive:true}))if(name.endsWith('.png'))hashes.push(createHash('sha256').update(await readFile(join(out,name))).digest('hex')+'  '+name);
 await writeFile(join(out,'SCREENSHOT-SHA256SUMS.txt'),hashes.join('\n')+'\n');
 for(const name of ['02-first-visible-0.png','02-first-visible-5.png','04-workarea-starter-no-overlap.png','04-native-workarea-sixweeks.png','11-workspace-900.png','11-workspace-1280.png','11-workspace-tools-900.png',...['first-start','restart'].map(label=>'native-'+label+'/'+report.nativeSequences?.find(s=>s.label===label)?.frames.at(-1)?.file)]){try{const bytes=await readFile(join(out,name));console.log('FINAL04_IMAGE='+JSON.stringify({name,base64:bytes.toString('base64'),sha256:createHash('sha256').update(bytes).digest('hex')}));}catch{}}
 await writeFile(join(out,'WINDOWS-GUI.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(report.status!=='PASS')process.exitCode=1;
}
