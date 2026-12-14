import { chromium, expect } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const root = resolve(process.env.RC_PRIVATE, 'fresh-qa');
const out = process.env.RC_EVIDENCE;
const exe = process.env.FINAL02_INSTALL_EXE;
const runId = randomUUID();
const profile = join(root, 'profile');
const env = Object.fromEntries(['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH'].map(key => [key, process.env[key]]).filter(([, value]) => value));
Object.assign(env, {
  APPDATA: join(root,'appdata'), LOCALAPPDATA: join(root,'local'), TEMP: join(root,'temp'), TMP: join(root,'temp'),
  RUNNER_TEMP: root, ELECTRON_P0_QA_PROFILE: '1', ELECTRON_P0_QA_ROOT: profile,
  ELECTRON_P0_TEST_RUN: runId, NODE_ENV: 'production',
});
for (const path of [profile, env.APPDATA, env.LOCALAPPDATA, env.TEMP]) await mkdir(path, {recursive:true});
const focus=process.env.QA_FOCUS==='true';
const pointer=process.env.QA_POINTER==='true';
const sudariOnly=process.env.QA_SUDARI_ONLY==='true';
const result = { focus, source:process.env.RC_PRODUCT_SHA, packageArtifact:16717917152, checks:{}, rendererErrors:[], observed:{} };
const save = () => writeFile(join(out,'NATIVE.json'),JSON.stringify(result,null,2));
const shot = (page, name) => page.screenshot({path:join(out,name+'.png'), timeout:10000});
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
async function poll(action, timeout=30000) {
  const deadline = Date.now()+timeout;
  while(Date.now()<deadline){
    const value=await action();
    if(value)return value;
    await wait(200);
  }
  throw Error('Timed out waiting for application state');
}
async function check(name, layer, task) {
  try { await task(); result.checks[name]={layer,status:'PASS'}; }
  catch(error){ result.checks[name]={layer,status:'FAIL',reason:String(error.message).split('\n').slice(0,3).join(' ').slice(0,240)}; }
  await save();
  return result.checks[name].status==='PASS';
}
const button = (page, name) => page.getByRole('button',{name,exact:true});
let child, browser;
async function launch() {
  const socket=createServer();
  await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
  const port=socket.address().port;
  await new Promise(resolve=>socket.close(resolve));
  child=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port,'--proxy-server=http://127.0.0.1:9'],{env,stdio:'ignore'});
  const url='http://127.0.0.1:'+port;
  await poll(async()=>{
    if(child.exitCode!==null)throw Error('Application exited before CDP readiness: '+child.exitCode);
    return fetch(url+'/json/version').then(response=>response.ok).catch(()=>false);
  },90000);
  browser=await chromium.connectOverCDP(url);
  const attach=page=>page.on('pageerror',error=>result.rendererErrors.push(String(error.message).slice(0,180)));
  browser.contexts()[0].on('page',attach);
  browser.contexts()[0].pages().forEach(attach);
}
const pages=()=>browser.contexts().flatMap(context=>context.pages());
const desktop=()=>poll(()=>pages().find(page=>page.url().includes('/renderer/index.html')));
const palette=()=>poll(()=>pages().find(page=>page.url().includes('/palette/index.html')));
const read=desk=>desk.evaluate(()=>window.electronP0.desktopSurface.read());
async function clickPalette(page, locator) {
  if(!pointer)return locator.click({timeout:10000});
  await expect(locator).toBeVisible({timeout:10000});
  const box=await locator.boundingBox();
  const display=await page.evaluate(()=>({x:screenX,y:screenY,scale:devicePixelRatio}));
  if(!box||display.scale!==1)throw Error('Native pointer QA requires the observed 100% runner display');
  const cdp=await browser.newBrowserCDPSession();
  const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
  const pid=processInfo.find(process=>process.type==='browser')?.id;
  if(!pid)throw Error('Native pointer owner is unavailable');
  const args=['-NoProfile','-File',resolve('scripts/qa/b20-auto-qa-02/owned-click.ps1'),'-ProcessId',String(pid),'-X',String(Math.round(display.x+box.x+box.width/2)),'-Y',String(Math.round(display.y+box.y+box.height/2))];
  const result=spawnSync('powershell.exe',args,{encoding:'utf8',timeout:15000});
  if(result.status!==0)throw Error('Native pointer guard did not click: '+String(result.error?.message??result.stderr).slice(0,180));
}
async function quit(pal) {
  await pal.evaluate(()=>window.electronSudari.action('quit')).catch(error=>{if(browser.isConnected())throw error;});
  await poll(()=>child.exitCode!==null);
  expect(child.exitCode).toBe(0);
  await poll(()=>!browser.isConnected());
}
try {
  await launch();
  let desk=await desktop();
  const ready=await check('fresh-onboarding','Windows GUI',async()=>{
    const info=await desk.evaluate(()=>window.electronP0.info());
    expect(info.version).toBe('2.0.0-beta.20');
    expect(info.sourceSha).toBe(process.env.RC_PRODUCT_SHA);
    expect(resolve(info.userData).toLowerCase()).toBe(join(profile,'test-runs',runId,'user-data').toLowerCase());
    expect(info.onboardingComplete).toBe(false);
    await expect(desk.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'})).toBeVisible({timeout:20000});
    await shot(desk,'01-onboarding');
    for(let index=0;index<3;index++)await button(desk,'다음').click({timeout:8000});
    await button(desk,'BOGUNON DESK 시작하기').click({timeout:8000});
  });
  if(!ready)throw Error('Onboarding must succeed before interacting with the Palette');
  let pal=await palette();
  await expect(pal.locator('main.desktop-palette')).toBeVisible({timeout:30000});
  if(sudariOnly)await shot(pal,'08-sudari-before');
  if(!focus) await check('starter-palette-dock','Windows GUI and packaged IPC',async()=>{
    expect((await read(desk)).mode).toBe('palette');
    await expect(pal.locator('main.modern-rose-grid')).toBeVisible();
    for(const type of ['clock','monthly-calendar','today-summary','today-tasks'])
      await expect(pal.locator('[data-widget-type="'+type+'"]')).toBeVisible();
    await expect(pal.locator('.palette-dock-region [data-dock-item="home"]')).toBeVisible();
    result.observed.initialWidgets=await pal.locator('[data-widget-type]').evaluateAll(nodes=>nodes.map(node=>node.dataset.widgetType));
    await shot(pal,'02-starter-palette');
  });
  const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const fixture={date,eventId:randomUUID(),taskId:randomUUID()};
  if(!focus) await check('local-event-task-crud','Windows packaged IPC',async()=>{
    await desk.evaluate(async({date,eventId,taskId})=>{
      const need=r=>{if(!r.ok)throw Error('Product IPC rejected: '+r.code);return r.data.document;};
      const {events,tasks}=window.electronWork;
      let e=need(await events.load());
      const draft={id:eventId,title:'B20 QA 일정',startDate:date,endDate:date,allDay:true,startTime:null,endTime:null,description:'',location:'',category:'보고'};
      e=need(await events.save({event:draft,expectedRevision:e.revision,expectedUpdatedAt:null}));
      const event=e.events.find(row=>row.id===eventId);
      e=need(await events.save({event:{...draft,title:'B20 QA 일정 수정'},expectedRevision:e.revision,expectedUpdatedAt:event.updatedAt}));
      if(!e.events.some(row=>row.id===eventId&&row.title==='B20 QA 일정 수정'))throw Error('Event readback mismatch');
      let t=need(await tasks.load());
      const task={id:taskId,title:'B20 QA 할 일',scheduledDate:date,dueDate:null,completed:false,priority:'normal',category:'보고',dday:true};
      t=need(await tasks.save({...t,tasks:[...t.tasks,task]},t.revision));
      t=need(await tasks.save({...t,tasks:t.tasks.map(row=>row.id===taskId?{...row,title:'B20 QA 할 일 수정'}:row)},t.revision));
      if(!t.tasks.some(row=>row.id===taskId&&row.title==='B20 QA 할 일 수정'))throw Error('Task readback mismatch');
      const removed=need(await tasks.save({...t,tasks:t.tasks.filter(row=>row.id!==taskId)},t.revision));
      if(removed.tasks.some(row=>row.id===taskId))throw Error('Task deletion did not persist');
      const removedEvent=need(await events.remove({id:eventId,expectedRevision:e.revision,expectedUpdatedAt:e.events.find(row=>row.id===eventId).updatedAt,confirmed:true}));
      if(removedEvent.events.some(row=>row.id===eventId))throw Error('Event deletion did not persist');
      need(await events.save({event:{...draft,id:crypto.randomUUID()},expectedRevision:removedEvent.revision,expectedUpdatedAt:null}));
    },fixture);
  });
  if(!focus) await check('calendar-width-display','Windows GUI with IPC fixture',async()=>{
    const widths={};
    for(const preset of ['compact','wide']){
      await desk.evaluate(preset=>window.electronP0.desktopSurface.setWorkspaceWidth(preset),preset);
      const widget=pal.locator('[data-widget-type="monthly-calendar"]');
      await expect(widget.locator('[title*="B20 QA 일정"]').first()).toBeVisible({timeout:12000});
      const bounds=await widget.boundingBox();
      widths[preset]={width:bounds.width,height:bounds.height,viewport:await pal.evaluate(()=>innerWidth)};
      await shot(pal,'03-calendar-'+preset);
    }
    result.observed.calendarWidths=widths;
    expect(widths.wide.width).toBeGreaterThan(widths.compact.width);
  });
  if(!focus) await check('mobile-sync-offline-state','Windows packaged IPC',async()=>{
    const state=await desk.evaluate(()=>window.electronWorkItems.status());
    expect(state).toMatchObject({ok:true,data:{enabled:false}});
  });
  if(focus&&!sudariOnly) await check('widget-edit-library','Windows GUI',async()=>{
    const before=await read(desk);
    await clickPalette(pal,button(pal,'위젯 편집'));
    await clickPalette(pal,button(pal,'위젯 추가'));
    const library=pal.getByRole('dialog',{name:'현재 모니터 위젯 선택'});
    await expect(library).toBeVisible();
    await shot(pal,'06-widget-library');
    await clickPalette(pal,library.getByRole('button',{name:'위젯 목록 닫기'}));
    await clickPalette(pal,button(pal,'취소'));
    await expect(button(pal,'위젯 편집')).toBeVisible();
    expect(Object.values((await read(desk)).profiles).map(profile=>profile.layout)).toEqual(Object.values(before.profiles).map(profile=>profile.layout));
  });
  if(focus&&!pointer) await check('task-gui-and-mobile-off','Windows GUI',async()=>{
    await pal.evaluate(()=>window.electronPalette.openTool('local-tasks'));
    const panel=desk.getByRole('dialog',{name:'할 일 관리',exact:true});
    await expect(panel).toBeVisible({timeout:15000});
    await expect(panel.getByRole('region',{name:/BOGUNON 온라인/})).toHaveCount(0);
    const input=panel.getByRole('textbox',{name:'로컬 업무 제목'});
    await input.fill('B20 GUI 할 일');
    await button(panel,'할 일 저장').click();
    await expect(button(panel,'B20 GUI 할 일 수정')).toBeVisible();
    await button(panel,'B20 GUI 할 일 수정').click();
    await input.fill('B20 GUI 할 일 수정본');
    await button(panel,'할 일 저장').click();
    await expect(button(panel,'B20 GUI 할 일 수정본 삭제')).toBeVisible();
    await shot(desk,'07-task-gui-offline');
    await button(panel,'B20 GUI 할 일 수정본 삭제').click();
    const confirm=await poll(async()=>{
      for(const page of pages())if(await page.getByRole('button',{name:'삭제',exact:true}).isVisible().catch(()=>false))return page;
    });
    await button(confirm,'삭제').click({noWaitAfter:true}).catch(error=>{if(!confirm.isClosed())throw error;});
    await expect(button(panel,'B20 GUI 할 일 수정본 삭제')).toHaveCount(0);
    await pal.evaluate(()=>window.electronPalette.openWorkspace());
    await expect(panel).toHaveCount(0);
  });
  await check('sudari-offline-ui','Windows GUI',async()=>{
    await clickPalette(pal,button(pal,'수다리 설정'));
    const enabled=pal.getByRole('checkbox',{name:'수다리 사용'});
    if(!await enabled.isChecked())await clickPalette(pal,enabled);
    await expect.poll(()=>pal.evaluate(async()=>(await window.electronSudari.read()).enabled)).toBe(true);
    await clickPalette(pal,button(pal,'수다리 환경설정 닫기'));
    await clickPalette(pal,button(pal,'수다리 열기'));
    const assistant=await poll(async()=>{
      for(const page of pages())if(await page.getByRole('textbox',{name:'수다리에게 요청하기'}).isVisible().catch(()=>false))return page;
    });
    await expect(assistant.locator('#connection')).toHaveText('AI 미연결');
    await expect(assistant.getByRole('textbox',{name:'수다리에게 요청하기'})).toHaveJSProperty('readOnly',true);
    await shot(assistant,'04-sudari-offline');
  });
  if(!focus) await check('settings-restart','Windows GUI and packaged IPC',async()=>{
    await desk.evaluate(()=>window.electronP0.desktopSurface.setWorkspaceWidth('wide'));
    const before=await read(desk);
    await quit(pal);
    await launch();
    desk=await desktop();
    pal=await palette();
    await expect(pal.locator('main.desktop-palette')).toBeVisible({timeout:30000});
    const after=await read(desk);
    expect(after.workspaceWidth).toBe('wide');
    expect(after.dockProfileKey).toBe(before.dockProfileKey);
    expect(Object.values(after.profiles).map(profile=>profile.layout)).toEqual(Object.values(before.profiles).map(profile=>profile.layout));
    await shot(pal,'05-restored-palette');
    await quit(pal);
  });
  if(focus)await quit(pal);
  await check('renderer-errors','Windows CDP pageerror and process lifecycle',async()=>{
    expect(result.rendererErrors).toEqual([]);
  });
} catch(error) {
  result.checks.run={layer:'Windows execution boundary',status:'FAIL',reason:String(error.message).split('\n')[0].slice(0,240)};
} finally {
  if(child&&child.exitCode===null)spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',timeout:10000});
  const expected=sudariOnly?['fresh-onboarding','sudari-offline-ui','renderer-errors']:pointer?['fresh-onboarding','widget-edit-library','sudari-offline-ui','renderer-errors']:focus?['fresh-onboarding','widget-edit-library','task-gui-and-mobile-off','sudari-offline-ui','renderer-errors']:['fresh-onboarding','starter-palette-dock','local-event-task-crud','calendar-width-display','mobile-sync-offline-state','sudari-offline-ui','settings-restart','renderer-errors'];
  for(const name of expected)result.checks[name]??={status:'NOT RUN',reason:'Dependent application flow did not complete'};
  result.status=Object.values(result.checks).some(check=>check.status!=='PASS')?'PARTIAL':'PASS';
  await save();
}
process.exit(result.status==='PASS'?0:1);
