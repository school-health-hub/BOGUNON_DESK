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
  NODE_USE_ENV_PROXY:'1', HTTP_PROXY:'http://127.0.0.1:9', HTTPS_PROXY:'http://127.0.0.1:9', NO_PROXY:'127.0.0.1,localhost',
  RUNNER_TEMP: root, ELECTRON_P0_QA_PROFILE: '1', ELECTRON_P0_QA_ROOT: profile,
  ELECTRON_P0_TEST_RUN: runId, NODE_ENV: 'production',
});
for (const path of [profile, env.APPDATA, env.LOCALAPPDATA, env.TEMP]) await mkdir(path, {recursive:true});
const scenario='sudari-and-update';
const result={scenario,source:process.env.RC_PRODUCT_SHA,packageRun:Number(process.env.RC_PACKAGE_RUN??process.env.GITHUB_RUN_ID),checks:{},rendererErrors:[],observed:{},stage:'launch'};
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
  throw Error('Timed out waiting for application state: '+result.stage);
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
async function clickPalette(page, locator, position='center', deltaX=0, deltaY=0) {
  await expect(locator).toBeVisible({timeout:10000});
  await locator.scrollIntoViewIfNeeded();
  const box=await locator.boundingBox();
  const display=await page.evaluate(()=>({x:screenX,y:screenY,scale:devicePixelRatio}));
  if(!box||display.scale!==1)throw Error('Native pointer QA requires the observed 100% runner display');
  const cdp=await browser.newBrowserCDPSession();
  const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
  const pid=processInfo.find(process=>process.type==='browser')?.id;
  if(!pid)throw Error('Native pointer owner is unavailable');
  const x=Math.round(display.x+box.x+(position==='left'?6:position==='right'?box.width-6:box.width/2));
  const y=Math.round(display.y+box.y+box.height/2);
  const args=['-NoProfile','-File',resolve('scripts/qa/beta24-rc01/owned-click.ps1'),'-ProcessId',String(pid),
    '-X',String(x),'-Y',String(y)];
  if(deltaX||deltaY)args.push('-Drag','-ToX',String(x+deltaX),'-ToY',String(y+deltaY));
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
  result.stage='CDP startup';
  await launch();
  result.stage='desktop renderer';
  const desk=await desktop();
  await desk.waitForFunction(()=>window.electronP0);
  const info=await desk.evaluate(()=>window.electronP0.info());
  expect(info.sourceSha).toBe(process.env.RC_PRODUCT_SHA);
  expect(info.version).toBe('2.0.0-beta.24');
  expect(resolve(info.userData).toLowerCase()).toBe(join(profile,'test-runs',runId,'user-data').toLowerCase());
  if(!info.onboardingComplete){
    await expect(desk.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'})).toBeVisible({timeout:20000});
    await button(desk,'건너뛰고 바탕화면에서 시작').click();
  }
  result.stage='Palette startup';
  const pal=await palette();
  await expect(pal.locator('main.desktop-palette')).toBeVisible({timeout:30000});
  return {desk,pal};
}
const userData=join(profile,'test-runs',runId,'user-data');
const settings=join(userData,'poc-settings'),cache=join(userData,'update-downloads');
await mkdir(settings,{recursive:true});
await mkdir(cache,{recursive:true});
await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
await writeFile(join(settings,'sudari.json'),JSON.stringify({preferences:{enabled:true,hidden:false,height:100,position:null,pausedUntil:0},seen:[]}));
await writeFile(join(cache,'last-install-result.txt'),'installed:2.0.0-beta.24');
try{
  const {desk,pal}=await boot();
  result.checks['installed-version-and-isolation']={layer:'packaged IPC',status:'PASS'};
  await check('native-module-loaded','Win32 process module list',async()=>{
    const cdp=await browser.newBrowserCDPSession();
    const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
    const pid=processInfo.find(p=>p.type==='browser')?.id;
    expect(pid).toBeTruthy();
    const modules=spawnSync('powershell.exe',['-NoProfile','-Command',`(Get-Process -Id ${Number(pid)} -ErrorAction Stop).Modules | Where-Object ModuleName -EQ 'chatgpt_main.node' | Select-Object -ExpandProperty FileName`],{encoding:'utf8',timeout:10000});
    expect(modules.status).toBe(0);
    expect(modules.stdout.trim().toLowerCase()).toContain('chatgpt-main\\chatgpt_main.node');
  });
  await check('sudari-update-notice','actual installed Palette',async()=>{
    const card=pal.getByRole('region',{name:'수다리 업데이트'});
    await expect(card.getByText('2.0.0-beta.24 업데이트를 마쳤어요!')).toBeVisible();
    await shot(pal,'sudari-update-receipt');
    await clickPalette(pal,button(card,'닫기'));
    await expect(card).toHaveCount(0);
  });
  await check('sudari-wordmark-provider-and-notices','actual installed Windows assistant',async()=>{
    await desk.evaluate(async()=>{
      const work=window.electronWork;
      const tasks=await work.tasks.load();
      if(!tasks.ok)throw Error('Synthetic task fixture unavailable');
      const time=new Date();
      const date=[time.getFullYear(),String(time.getMonth()+1).padStart(2,'0'),String(time.getDate()).padStart(2,'0')].join('-');
      const task={id:crypto.randomUUID(),title:'합성 수다리 알림',scheduledDate:date,dueDate:null,completed:false,priority:'normal',category:'보고',dday:true};
      const saved=await work.tasks.save({...tasks.data.document,tasks:[...tasks.data.document.tasks,task]},tasks.data.document.revision);
      if(!saved.ok)throw Error('Synthetic task fixture rejected');
    });
    await clickPalette(pal,button(pal,'수다리 열기'));
    const assistant=await poll(async()=>{
      for(const page of pages())if(await page.getByRole('textbox',{name:'수다리에게 요청하기'}).isVisible().catch(()=>false))return page;
    });
    await expect(assistant.locator('#provider')).toBeVisible();
    await assistant.locator('#provider').selectOption('chatgpt');
    await expect(assistant.locator('#connection')).toHaveText('ChatGPT 계정 · 미연결');
    await expect(assistant.locator('#brief')).toHaveJSProperty('readOnly',true);
    await expect(assistant.locator('#generate')).toBeDisabled();
    await expect(assistant.locator('#notification-text')).toContainText('1건');
    const font=await assistant.evaluate(async()=>{
      await document.fonts.load('400 27px SudariWordmark','SUDARI');
      const heading=document.querySelector('header strong');
      const box=heading.getBoundingClientRect(),style=getComputedStyle(heading);
      return {loaded:[...document.fonts].some(f=>f.family==='SudariWordmark'&&f.status==='loaded'),spacing:style.letterSpacing,size:style.fontSize,fits:box.right<=innerWidth-140};
    });
    expect(font).toEqual({loaded:true,spacing:'1.1px',size:'27px',fits:true});
    await shot(assistant,'sudari-sniglet-windows');
    await assistant.keyboard.press('Alt+F4');
  });
  await check('guarded-quit','normal installed app termination',()=>quit(pal));
}catch(error){
  result.checks.run={status:'FAIL',reason:String(error.message).split('\n')[0]};
}finally{
  if(child&&child.exitCode===null)spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',timeout:10000});
  result.status=Object.values(result.checks).every(entry=>entry.status==='PASS')&&!result.rendererErrors.length?'PASS':'PARTIAL';
  await save();
}
process.exit(result.status==='PASS'?0:1);
