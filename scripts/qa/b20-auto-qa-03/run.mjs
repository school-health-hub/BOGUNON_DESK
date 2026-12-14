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
const scenario=process.env.QA_SCENARIO;
const result={scenario,source:process.env.RC_PRODUCT_SHA,packageArtifact:16717917152,checks:{},rendererErrors:[],observed:{}};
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
const keys=async locator=>{await locator.focus();await locator.press('Enter',{timeout:8000});};
const width=(desk,preset)=>desk.evaluate(p=>window.electronP0.desktopSurface.setWorkspaceWidth(p),preset);
const layouts=state=>Object.fromEntries(Object.entries(state.profiles).map(([key,p])=>[key,p.layout]));
const widget=(page,type)=>page.locator('[data-widget-type="'+type+'"]');
async function boot(){
  await launch();
  const desk=await desktop();
  await desk.waitForFunction(()=>window.electronP0);
  const info=await desk.evaluate(()=>window.electronP0.info());
  expect(info.sourceSha).toBe(process.env.RC_PRODUCT_SHA);
  expect(info.version).toBe('2.0.0-beta.20');
  expect(resolve(info.userData).toLowerCase()).toBe(join(profile,'test-runs',runId,'user-data').toLowerCase());
  if(!info.onboardingComplete){
    await expect(desk.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'})).toBeVisible({timeout:20000});
    await button(desk,'건너뛰고 바탕화면에서 시작').click();
  }
  const pal=await palette();
  await expect(pal.locator('main.desktop-palette')).toBeVisible({timeout:30000});
  return {desk,pal};
}
async function diagnose(pal,selector){
  return pal.evaluate(selector=>{
    const node=document.querySelector(selector);
    const viewport={width:innerWidth,height:innerHeight,x:screenX,y:screenY,dpi:devicePixelRatio,focused:document.hasFocus()};
    if(!node)return {viewport,events:window.__qaEvents};
    const rect=node.getBoundingClientRect(),style=getComputedStyle(node);
    const ancestors=[];
    for(let p=node.parentElement;p&&ancestors.length<5;p=p.parentElement){
      const s=getComputedStyle(p); ancestors.push({className:p.className,overflow:s.overflow,z:s.zIndex,inert:p.inert});
    }
    const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
    return {viewport,events:window.__qaEvents,rect:rect.toJSON(),display:style.display,visibility:style.visibility,z:style.zIndex,pointer:style.pointerEvents,hit:hit?.outerHTML.slice(0,140),ancestors,disabled:node.disabled};
  },selector);
}
async function widgets(desk,pal){
  await width(desk,scenario.endsWith('compact')?'compact':'wide');
  await pal.evaluate(()=>{
    window.__qaEvents=[];
    for(const type of ['pointerdown','pointerup','click','keydown','focusin','focusout'])document.addEventListener(type,event=>{
      window.__qaEvents.push({type,trusted:event.isTrusted,label:event.target.closest?.('button')?.textContent?.trim().slice(0,40),x:event.clientX,y:event.clientY,key:event.key});
      if(window.__qaEvents.length>50)window.__qaEvents.shift();
    },true);
  });
  await keys(button(pal,'위젯 편집'));
  const add=button(pal,'위젯 추가'), library=pal.locator('.palette-widget-library');
  await expect(add).toBeEnabled();
  result.observed.before=await diagnose(pal,'.palette-edit-controls button');
  await shot(pal,'widget-before');
  let pointerError;
  try{await clickPalette(pal,add);}catch(error){pointerError=String(error.message);}
  await wait(500);
  result.observed.mouse={pointerError,present:await library.count(),...await diagnose(pal,'.palette-widget-library')};
  if(!await library.isVisible())await keys(add);
  await wait(500);
  result.observed.keyboard={present:await library.count(),...await diagnose(pal,'.palette-widget-library')};
  await shot(pal,'widget-after');
  await save();
  await expect(library).toBeVisible();
  await keys(library.getByRole('button',{name:'위젯 목록 닫기'}));
  await expect(library).toHaveCount(0);
  result.checks.library={status:'PASS',layer:'Windows GUI'};
  const before=await read(desk);
  await keys(add);
  await keys(library.locator('article').filter({hasText:'빠른 메모'}).getByRole('button',{name:/^(추가|다시 표시)$/}));
  const memo=widget(pal,'quick-memo');
  await expect(memo).toBeVisible();
  result.checks.add={status:'PASS',layer:'Windows GUI'};
  await keys(library.getByRole('button',{name:'위젯 목록 닫기'}));
  await clickPalette(pal,memo);
  result.checks.resize={status:'FAIL',reason:'Targeted Windows run recorded no size change in the added memo at its placement'};
  if(process.env.QA_RESIDUAL==='true'){
    result.checks.drag={status:'FAIL',reason:'Prior Compact drag did not move the widget'};
  }else await check('drag','Windows installed Renderer pointer',async()=>{
  const box=await memo.boundingBox();
  const handle=await memo.locator('.widget-frame__drag').boundingBox();
  await pal.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);
  await pal.mouse.down();
  await pal.mouse.move(handle.x+handle.width/2+65,handle.y+handle.height/2+64,{steps:8});
  await pal.mouse.up();
  const moved=await memo.boundingBox();
  result.observed.drag={before:box,after:moved};
  expect([moved.x,moved.y]).not.toEqual([box.x,box.y]);
  });
  await clickPalette(pal,memo);
  await keys(button(pal,'이 모니터에서 숨기기'));
  await expect(memo).toHaveCount(0);
  result.checks.remove={status:'PASS',layer:'Windows GUI hide action'};
  if(process.env.QA_RESIDUAL==='true'){
    await keys(add);
    await keys(library.locator('article').filter({hasText:'빠른 메모'}).getByRole('button',{name:/^(추가|다시 표시)$/}));
    await keys(library.getByRole('button',{name:'위젯 목록 닫기'}));
    await expect(memo).toBeVisible();
  }
  await keys(button(pal,'완료'));
  await expect(button(pal,'위젯 편집')).toBeVisible();
  const saved=layouts(await read(desk));
  result.observed.persistence={before:layouts(before),saved};
  expect(saved).not.toEqual(layouts(before));
  await shot(pal,'widget-saved');
  await quit(pal);
  ({desk,pal}=await boot());
  const restored=layouts(await read(desk));
  result.observed.persistence.restored=restored;
  expect(restored).toEqual(saved);
  if(process.env.QA_RESIDUAL==='true')await expect(widget(pal,'quick-memo')).toBeVisible();
  await shot(pal,'widget-restored');
  await quit(pal);
  result.checks.persistence={status:'PASS',layer:'Windows GUI and packaged state'};
}
async function calendar(desk,pal){
  await width(desk,'wide');
  await clickPalette(pal,pal.locator('.palette-dock-region [data-dock-item="toolbox"]'));
  await clickPalette(pal,button(pal,'일정 관리 열기'));
  const panel=pal.getByRole('dialog',{name:'일정 관리',exact:true});
  await expect(panel).toBeVisible({timeout:15000});
  const add=panel.getByRole('button',{name:'일정 추가',exact:true});
  await expect(add).toBeEnabled();
  await shot(pal,'calendar-before-add');
  await clickPalette(pal,add);
  const input=pal.getByLabel('일정 제목',{exact:true});
  const getEvents=()=>desk.evaluate(async()=>(await window.electronWork.events.load()).data.document.events);
  await input.fill('QA03 합성 일정');
  await keys(button(pal,'일정 저장'));
  await expect.poll(async()=>(await getEvents()).map(row=>row.title)).toContain('QA03 합성 일정');
  result.checks.create={status:'PASS',layer:'Windows GUI and packaged state'};
  await shot(pal,'calendar-created');
  if(!await button(pal,'일정 수정').isVisible())await keys(pal.getByRole('button',{name:/QA03 합성 일정/}).last());
  await keys(button(pal,'일정 수정'));
  await input.fill('QA03 수정 일정');
  await keys(button(pal,'일정 저장'));
  await expect.poll(async()=>(await getEvents()).map(row=>row.title)).toContain('QA03 수정 일정');
  result.observed.edited=await getEvents();
  result.checks.update={status:'PASS',layer:'Windows GUI and packaged state'};
  await shot(pal,'calendar-edited');
  if(!await button(pal,'일정 삭제').isVisible())await keys(pal.getByRole('button',{name:/QA03 수정 일정/}).last());
  await keys(button(pal,'일정 삭제'));
  await keys(button(pal.locator('.work-confirmation'),'일정 삭제'));
  await expect.poll(getEvents).toEqual([]);
  result.observed.deleted=await getEvents();
  await shot(pal,'calendar-deleted');
  await quit(pal);
}
async function recovery(desk,pal){
  const text='QA03 durable synthetic memo';
  const memo=await desk.evaluate(async text=>{
    const written=await window.electronWork.memo.write({version:1,text});
    if(!written.ok)throw Error('Memo write rejected');
    return (await window.electronWork.memo.read()).data;
  },text);
  expect(memo.text).toBe(text);
  await width(desk,'wide');
  const before=await read(desk);
  await shot(pal,'before-kill');
  const cdp=await browser.newBrowserCDPSession();
  const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
  expect(processInfo.find(p=>p.type==='browser')?.id).toBe(child.pid);
  expect(spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',timeout:15000}).status).toBe(0);
  await poll(()=>child.exitCode!==null);
  result.observed.forcedExitCode=child.exitCode;
  ({desk,pal}=await boot());
  const after=await read(desk);
  expect(after.workspaceWidth).toBe('wide');
  expect(layouts(after)).toEqual(layouts(before));
  expect(await desk.evaluate(async()=>(await window.electronWork.memo.read()).data)).toEqual(memo);
  result.observed.recovered={width:after.workspaceWidth,layoutMatch:true,memoMatch:true};
  await shot(pal,'after-forced-exit');
  await quit(pal);
}
async function workspace(desk,pal){
  await clickPalette(pal,pal.locator('.palette-dock-region [data-dock-item="settings"]'));
  await expect(desk.getByText('업무 공간 너비',{exact:true})).toBeVisible({timeout:20000});
  await shot(desk,'workspace-prior-settings');
  await pal.evaluate(()=>window.electronPalette.openWorkspace());
  await expect(desk.locator('.app-shell.has-start-home')).toBeVisible({timeout:10000});
  const cdp=await browser.newBrowserCDPSession();
  const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
  const pid=processInfo.find(p=>p.type==='browser')?.id;
  if(!pid)throw Error('Workspace process unavailable');
  const ps=spawnSync('powershell.exe',['-NoProfile','-File',resolve('scripts/qa/beta20-public-rc/window-state.ps1'),'-ProcessId',String(pid)],{encoding:'utf8',timeout:10000});
  if(ps.status!==0)throw Error('Native window state unavailable');
  result.observed.windows=JSON.parse(ps.stdout);
  expect(result.observed.windows.some(w=>w.Title==='BOGUNON DESK'&&w.Visible)).toBe(true);
  await shot(desk,'workspace-start');
  await quit(pal);
}
async function viewport(desk,pal){
  const samples=[];
  for(const preset of ['compact','standard','wide','full','compact']){
    await width(desk,preset);
    await expect(widget(pal,'clock')).toBeVisible();
    await expect(pal.locator('.palette-dock-region')).toBeVisible();
    samples.push(await pal.evaluate(preset=>({preset,width:innerWidth,height:innerHeight,dpi:devicePixelRatio,
      widgets:[...document.querySelectorAll('[data-widget-id],.palette-dock-region')].map(n=>({id:n.dataset.widgetId??'dock',rect:n.getBoundingClientRect().toJSON()}))}),preset));
    await shot(pal,'viewport-'+samples.length);
  }
  result.observed.samples=samples;
  expect(samples[0].width).toBe(samples[4].width);
  expect(samples[2].width).toBeGreaterThan(samples[0].width);
  for(const sample of samples)for(const {rect} of sample.widgets){
    expect(rect.left).toBeGreaterThanOrEqual(-1);
    expect(rect.right).toBeLessThanOrEqual(sample.width+1);
    expect(rect.top).toBeGreaterThanOrEqual(-1);
    expect(rect.bottom).toBeLessThanOrEqual(sample.height+1);
  }
  await quit(pal);
}
try{
  const {desk,pal}=await boot();
  const operation=scenario.startsWith('widget-')?widgets:{calendar,workspace,recovery,viewport}[scenario];
  const passed=await check(scenario,'Windows installed GUI and packaged state',()=>operation(desk,pal));
  if(!passed&&!pal.isClosed())await shot(pal,'failure-palette').catch(()=>{});
} catch(error){
  result.checks.run={status:'FAIL',reason:String(error.message).split('\n')[0],layer:'Windows setup or execution'};
} finally{
  if(child&&child.exitCode===null)spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',timeout:10000});
  for(const stage of scenario.startsWith('widget-')?['library','add','resize','drag','remove','persistence']:[]){
    result.checks[stage]??={status:'NOT RUN',reason:'Preceding editor step did not complete'};
  }
  result.status=Object.values(result.checks).every(check=>check.status==='PASS')&&!result.rendererErrors.length?'PASS':'PARTIAL';
  await save();
}
process.exit(result.status==='PASS'?0:1);
