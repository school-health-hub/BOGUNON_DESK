import { chromium, expect } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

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
const scenario='WEB-ASSET-04';
const result={scenario,version:'2.0.0-beta.23',captureRun:Number(process.env.GITHUB_RUN_ID),captureSource:process.env.GITHUB_SHA,source:process.env.RC_PRODUCT_SHA,packageRun:Number(process.env.RC_PACKAGE_RUN??process.env.GITHUB_RUN_ID),checks:{},images:[],rendererErrors:[],observed:{}};
const save = () => writeFile(join(out,'CATALOG.json'),JSON.stringify(result,null,2));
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
  if(result.checks[name]?.status==='PASS')return true;
  try { await task(); result.checks[name]={layer,status:'PASS'}; }
  catch(error){ result.checks[name]={layer,status:'BLOCKED',reason:String(error.message).split('\n').slice(0,3).join(' ').slice(0,240)}; }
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
  child=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port,'--proxy-server=http://127.0.0.1:9','--lang=ko-KR'],{env,stdio:'ignore'});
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
  const args=['-NoProfile','-File',resolve('scripts/qa/beta23-rc01/owned-click.ps1'),'-ProcessId',String(pid),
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
  await launch();
  const desk=await desktop();
  await desk.waitForFunction(()=>window.electronP0);
  const info=await desk.evaluate(()=>window.electronP0.info());
  expect(info.sourceSha).toBe(process.env.RC_PRODUCT_SHA);
  expect(info.version).toBe('2.0.0-beta.23');
  expect(resolve(info.userData).toLowerCase()).toBe(join(profile,'test-runs',runId,'user-data').toLowerCase());
  if(!info.onboardingComplete){
    await expect(desk.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'})).toBeVisible({timeout:20000});
    if(!process.env.WEB_ASSET_CAPTURE_GROUP){
      await image('DESK-FIRST-RUN','guide / 시작','격리 프로필 최초 실행',desk.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'}));
      result.checks['DESK-FIRST-RUN']={status:'PASS'};
    }
    await button(desk,'건너뛰고 바탕화면에서 시작').click();
  }
  const pal=await palette();
  await expect(pal.locator('main.desktop-palette')).toBeVisible({timeout:30000});
  return {desk,pal};
}
const userData=join(profile,'test-runs',runId,'user-data');
const settings=join(userData,'poc-settings'),cache=join(userData,'update-downloads');
await mkdir(settings,{recursive:true});
await mkdir(cache,{recursive:true});
await writeFile(join(settings,'sudari.json'),JSON.stringify({preferences:{enabled:true,hidden:false,height:100,position:null,pausedUntil:0},seen:[]}));
const scene = (file,prepare=false)=>{
  const result=spawnSync('powershell.exe',['-NoProfile','-File',resolve('scripts/qa/web-asset-03/desktop.ps1'),'-Output',file,...(prepare?['-Prepare']:[])],{encoding:'utf8',timeout:20000});
  if(result.status!==0)throw Error(result.stderr.slice(0,230)||'Windows desktop capture failed');
};
async function image(name,placement,caption,locator,kind='installed-renderer'){
  const file=name+'.png',path=join(out,file);
  if(locator)await locator.screenshot({path,timeout:10000});
  else scene(path);
  const png=await readFile(path);
  if(png.subarray(1,4).toString()!=='PNG'||png.length<2000)throw Error('Invalid or empty PNG');
  result.images.push({file,placement,caption,kind,captureRun:result.captureRun,captureSource:result.captureSource,sha256:createHash('sha256').update(png).digest('hex'),width:png.readUInt32BE(16),height:png.readUInt32BE(20)});
  await save();
}
async function seed(desk){
  await desk.evaluate(async()=>{
    const work=window.electronWork;
    const ok=result=>{if(!result.ok)throw Error('Synthetic fixture rejected');return result.data;};
    const dateAt=offset=>{
      const date=new Date();
      date.setDate(date.getDate()+offset);
      return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
    };
    for(const [offset,title] of [[0,'보건실 운영 안내'],[2,'감염병 예방교육'],[4,'비상약품 점검'],[7,'보건교육 자료 준비'],[10,'보건실 환경 점검']]){
      const {document}=ok(await work.events.load());
      const date=dateAt(offset);
      ok(await work.events.save({event:{id:crypto.randomUUID(),title,startDate:date,endDate:date,allDay:true,startTime:null,endTime:null,description:'',location:'',category:'보고'},expectedRevision:document.revision,expectedUpdatedAt:null}));
    }
    const {document}=ok(await work.tasks.load());
    const tasks=['보건실 안내문 확인','교육 자료 준비','구급함 물품 확인'].map(title=>({id:crypto.randomUUID(),title,scheduledDate:dateAt(0),dueDate:null,completed:false,priority:'normal',category:'보고',dday:true}));
    ok(await work.tasks.save({...document,tasks},document.revision));
  });
}
const closeDialog=dialog=>dialog.getByRole('button',{name:/ 닫기$/}).first().click();
async function surface(selector) {
  return poll(async()=> {
    for (const page of [...pages()].reverse()) {
      const target=page.locator(selector+':visible').first();
      if(await target.isVisible().catch(()=>false))return {page,target};
    }
  },22000);
}
async function captureDesktopTools(desk,pal) {
  await clickPalette(pal,button(pal,'홈'));
  for(const [id,name,key] of [
    ['TOOL-FINANCE','MY FINANCE','finance'],
    ['TOOL-SCHOOL-ADMIN','학교 행정 도우미','school-admin']
  ]) await check(id,'installed Desktop workspace, offline',async()=>{
    const launcher=desk.locator('.workspace-start__tool').filter({hasText:name});
    if(await launcher.count())await launcher.first().click({timeout:10000});
    else {
      const toolbox=desk.getByRole('searchbox',{name:'업무 도구 검색'});
      if(!await toolbox.isVisible())await desk.getByRole('button',{name:'업무 도구',exact:true}).last().click();
      await expect(toolbox).toBeVisible({timeout:12000});
      await toolbox.fill(name);
      await desk.getByRole('button',{name:new RegExp(name,'i')}).first().click({timeout:10000});
    }
    const {page,target}=await surface(`[data-workspace="${key}"]`);
    await image(id,'homepage + guide / 업무 도구',name+' 실행 화면 · 외부 전송 없음',page);
    if(key==='school-admin'){
      await target.locator('#admin-leave').scrollIntoViewIfNeeded();
      await image('TOOL-SCHOOL-DRAFT','guide / 복무 신청 초안','제출하지 않은 로컬 복무 초안 입력란',page);
      await target.locator('#admin-excel').scrollIntoViewIfNeeded();
      await image('TOOL-SCHOOL-EXCEL','guide / Excel 업무 입력 보조','파일 선택 전 Excel 업무 입력 보조',page);
    }
    const close=target.getByRole('button',{name:/닫기|돌아가기/}).first();
    if(await close.isVisible())await close.click();
    else await desk.keyboard.press('Escape');
  });
}
async function stopOwnedApp() {
  if(child?.exitCode===null){
    spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',timeout:10000});
    await poll(()=>child.exitCode!==null,12000);
  }
}
async function retryIndependently(desk,pal) {
  await check('DESK-EVENT-DETAIL','installed calendar',async()=>{
    await seed(desk);
    await pal.getByRole('button',{name:'업무 도구',exact:true}).last().click();
    await button(pal,'일정 관리 열기').click();
    const panel=pal.getByRole('dialog',{name:'일정 관리',exact:true});
    await panel.locator('.lc-entry').filter({hasText:'보건실 운영 안내'}).first().click();
    await expect(button(panel,'일정 수정')).toBeVisible();
    await image('DESK-EVENT-DETAIL','guide / 일정 상세','기존 합성 일정 상세',panel);
    await button(panel,'일정 수정').click();
    await expect(button(panel,'일정 저장')).toBeVisible();
    await image('DESK-EVENT-EDIT','guide / 일정 수정','기존 합성 일정 수정',panel);
  });
  for(const [id,tool,shell,caption] of [
    ['TOOL-PURCHASE','purchase-helper','purchase','Purchase Helper'],
    ['TOOL-NEWSLETTER','newsletter','newsletter','보건소식지 제작소'],
    ['TOOL-FINDER','education-video','finder','교육영상 Finder'],
    ['TOOL-INVENTORY','inventory-local','inventory','물품관리 Inventory']
  ]) await check(id,'installed tool in separate launch',async()=>{
    await stopOwnedApp();
    const {pal:fresh}=await boot();
    await fresh.evaluate(id=>window.electronPalette.openTool(id),tool);
    const {target}=await surface(`[data-workspace="${shell}"]`);
    if(shell==='purchase')await expect(target.getByText(/품의|구매/).first()).toBeVisible();
    await image(id,'homepage + guide / 업무 도구',caption+' 실제 설치본 · 외부 호출 없음',target);
  });
}
async function captureToolViewports() {
  for(const [id,tool,selector,caption] of [
    ['TOOL-PURCHASE','purchase-helper','.purchase-helper-panel','Purchase Helper'],
    ['TOOL-NEWSLETTER','newsletter','[data-workspace="newsletter"]','보건소식지 제작소'],
    ['TOOL-FINDER','education-video','[data-workspace="finder"]','교육영상 Finder'],
    ['TOOL-INVENTORY','inventory-local','[data-workspace="inventory"]','물품관리 Inventory']
  ]) await check(id,'installed tool viewport, offline',async()=>{
    await stopOwnedApp();
    const {desk,pal}=await boot();
    const later=button(desk,'나중에 설정');
    if(await later.isVisible({timeout:4000}))await later.click();
    await pal.evaluate(tool=>window.electronPalette.openTool(tool),tool);
    const {page}=await surface(selector);
    const skip=button(page,'나중에 설정');
    if(await skip.isVisible())await skip.click();
    await expect(page.getByRole('dialog',{name:'학교 초기 설정'})).toHaveCount(0,{timeout:5000});
    await image(id,'homepage + guide / 업무 도구',caption+' 실행 화면 · 외부 전송 없음',page);
  });
}
try {
  const desktopTools=process.env.WEB_ASSET_CAPTURE_GROUP==='desktop-tools';
  const retry=process.env.WEB_ASSET_CAPTURE_GROUP==='retry-isolated';
  const viewport=process.env.WEB_ASSET_CAPTURE_GROUP==='tool-viewport';
  if(!desktopTools&&!retry&&!viewport)await check('ivory-wallpaper','Windows desktop',()=>scene(join(process.env.RC_PRIVATE,'ivory.bmp'),true));
  const {desk,pal}=await boot();
  if(desktopTools)await captureDesktopTools(desk,pal);
  else if(retry)await retryIndependently(desk,pal);
  else if(viewport)await captureToolViewports();
  else {
  await seed(desk);
  await width(desk,'wide');
  await check('PRODUCT-HERO','native desktop',async()=>{
    await expect(pal.getByText('보건실 안내문 확인').first()).toBeVisible({timeout:15000});
    const display=await pal.evaluate(()=>({width:screen.width,height:screen.height,scale:devicePixelRatio}));
    result.observed.display=display;
    if(display.width!==1920||display.height!==1080||display.scale!==1)throw Error('1920x1080 at 100% required');
    await pal.bringToFront();
    await image('PRODUCT-HERO-beta23','homepage / hero','전체 바탕화면, 합성 업무, 육안 검수 전 후보',null,'native-desktop');
  });
  await check('DESK-MEMO','installed Palette',async()=>{
    await clickPalette(pal,button(pal,'빠른 메모'));
    const memo=pal.getByRole('dialog',{name:/메모/});
    await image('DESK-MEMO','guide / 메모','빠른 메모',memo);
    await pal.keyboard.press('Escape');
  });
  await check('DESK-EVENT-DETAIL','installed calendar',async()=>{
    await pal.getByRole('button',{name:'업무 도구',exact:true}).last().click();
    await button(pal,'일정 관리 열기').click();
    const panel=pal.getByRole('dialog',{name:'일정 관리',exact:true});
    await panel.locator('button').filter({hasText:'보건실 운영 안내'}).first().click();
    await image('DESK-EVENT-DETAIL','guide / 일정 상세','기존 합성 일정 상세',panel);
    await button(panel,'일정 수정').click();
    await image('DESK-EVENT-EDIT','guide / 일정 수정','기존 합성 일정 수정',panel);
    await closeDialog(panel);
  });
  await check('DESK-SETTINGS','installed Settings Center',async()=>{
    await pal.evaluate(()=>window.electronPalette.openSettings());
    await expect(desk.getByRole('button',{name:'Dock',exact:true})).toBeVisible();
    await image('DESK-SETTINGS','guide / 설정','설정 센터 전체',desk);
    await button(desk,'Dock').click();
    await image('DESK-DOCK-SETTINGS','guide / Dock','설정 센터 Dock 탭',desk);
    result.checks['DESK-DOCK-SETTINGS']={status:'PASS'};
    await desk.keyboard.press('Escape');
  });
  for(const [id,tool,shell,caption] of [
    ['TOOL-OFFICIAL','official-document','official','공문 작업실'],
    ['TOOL-PURCHASE','purchase-helper','purchase','Purchase Helper'],
    ['TOOL-NEWSLETTER','newsletter','newsletter','보건소식지 제작소'],
    ['TOOL-FINDER','education-video','finder','교육영상 Finder'],
    ['TOOL-INVENTORY','inventory-local','inventory','물품관리 Inventory'],
    ['TOOL-FINANCE','finance','finance','MY FINANCE'],
    ['TOOL-SCHOOL-ADMIN','school-admin','school-admin','학교 행정 업무 도우미']
  ]) await check(id,'installed desktop tool, offline',async()=>{
    await pal.evaluate(id=>window.electronPalette.openTool(id),tool);
    const {page,target}=await surface(`[data-workspace="${shell}"]`);
    if(shell==='purchase')await expect(target.getByText(/품의|구매/).first()).toBeVisible();
    await image(id,'homepage + guide / 업무 도구',caption+' 실행 화면 · 외부 호출 없음',target);
    if(page!==desk&&page!==pal)await page.keyboard.press('Alt+F4');
    else {
      const close=target.getByRole('button',{name:/닫기|돌아가기/}).first();
      if(await close.isVisible())await close.click();
      else await page.keyboard.press('Escape');
    }
  });
  }
} catch(error) {
  result.checks.run={status:'BLOCKED',reason:String(error.message).split('\n')[0].slice(0,320)};
} finally {
  if(child&&child.exitCode===null)spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',timeout:10000});
  result.status='REVIEW_REQUIRED';
  await save();
}
