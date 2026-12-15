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
const scenario='WEB-ASSET-03';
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
await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
await writeFile(join(settings,'sudari.json'),JSON.stringify({preferences:{enabled:true,hidden:false,height:100,position:null,pausedUntil:0},seen:[]}));
await writeFile(join(cache,'last-install-result.txt'),'installed:2.0.0-beta.23');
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
try{
  await check('ivory-wallpaper','Windows desktop',async()=>scene(join(process.env.RC_PRIVATE,'ivory.bmp'),true));
  const {desk,pal}=await boot();
  pal.setDefaultTimeout(7500);
  desk.setDefaultTimeout(7500);
  await seed(desk);
  await width(desk,'wide');
  await expect(pal.getByText('보건실 안내문 확인').first()).toBeVisible({timeout:15000});
  result.observed.display=await pal.evaluate(()=>({width:screen.width,height:screen.height,scale:devicePixelRatio,locale:navigator.language}));
  const prior=JSON.parse(await readFile('prior-capture/CATALOG.json','utf8'));
  if(prior.source!==result.source||prior.packageRun!==result.packageRun)throw Error('Prior capture identity mismatch');
  if(JSON.stringify(prior.observed.display)===JSON.stringify(result.observed.display)){
    for(const entry of prior.images){
      if(!/^[a-z0-9-]+\.png$/.test(entry.file))throw Error('Invalid prior capture name');
      const bytes=await readFile(join('prior-capture',entry.file));
      if(createHash('sha256').update(bytes).digest('hex')!==entry.sha256)throw Error('Prior image SHA-256 mismatch');
      await writeFile(join(out,entry.file),bytes,{flag:'wx'});
      result.images.push(entry);
    }
    for(const [name,check] of Object.entries(prior.checks)){
      if(check.status==='PASS'&&!['ivory-wallpaper','update-notice','guarded-quit'].includes(name))result.checks[name]={...check,reusedFrom:49493763788};
    }
  }
  await check('update-notice','installed Palette, synthetic completion receipt',async()=>{
    const card=pal.getByRole('region',{name:'수다리 업데이트'});
    await expect(card.getByText('2.0.0-beta.23 업데이트를 마쳤어요!')).toBeVisible({timeout:7000});
    if(!result.images.some(entry=>entry.file==='12-update-notice.png')){
      await image('12-update-notice','manual / 업데이트','시험 영수증으로 표시한 업데이트 완료 안내',card);
    }
    await clickPalette(pal,button(card,'닫기'));
    await expect(card).toHaveCount(0,{timeout:6000});
  });
  await check('desktop','Windows desktop',async()=>{
    await pal.bringToFront();
    await image('01-windows-desktop','homepage / hero','기본 위젯과 Dock이 배치된 Windows 바탕화면',null,'native-desktop');
  });
  for(const [type,id,label] of [['clock','02-clock','시계'],['monthly-calendar','03-monthly-calendar','월간 달력'],['today-tasks','04-today-tasks','오늘의 업무']]){
    await check(id,'installed Palette',()=>image(id,'homepage / 기능 소개',label+' 위젯',widget(pal,type)));
  }
  await check('palette','installed Palette',()=>image('06-desktop-palette','homepage / Desktop Palette','Desktop Palette 위젯 배치와 Dock',pal));
  await check('character','installed Palette',()=>image('09-sudari-character','homepage / 수다리','바탕화면의 수다리 캐릭터',pal.locator('.sudari-character')));
  await check('assistant','installed Assistant, disconnected provider',async()=>{
    await clickPalette(pal,button(pal,'수다리 열기'));
    const assistant=await poll(async()=>{
      for(const page of pages())if(await page.locator('#provider').isVisible().catch(()=>false))return page;
    },12000);
    await assistant.locator('#provider').selectOption('chatgpt');
    await expect(assistant.locator('#connection')).toHaveText('ChatGPT 계정 · 미연결',{timeout:7000});
    await assistant.evaluate(()=>document.fonts.load('400 27px SudariWordmark','SUDARI'));
    await image('10-sudari-assistant','homepage + manual / 수다리','Sniglet 워드마크와 ChatGPT 미연결 상태의 Compact Assistant',assistant);
    await assistant.keyboard.press('Alt+F4');
  });
  await check('calendar','installed Palette calendar',async()=>{
    const tools=pal.getByRole('button',{name:/^업무 도구$/}).last();
    await tools.click();
    await button(pal,'일정 관리 열기').click();
    const panel=pal.getByRole('dialog',{name:'일정 관리',exact:true});
    await image('05a-schedule-management','manual / 일정','합성 일정이 표시된 일정 관리',panel);
    await button(panel,'일정 추가').click();
    await image('05c-schedule-create','manual / 일정 등록','일정 관리의 새 일정 작성 단계',panel);
    await closeDialog(panel);
    await expect(panel).toHaveCount(0,{timeout:6000});
  });
  await check('edit','installed Palette editor',async()=>{
    await button(pal,'위젯 편집').click();
    await button(pal,'위젯 추가').click();
    const library=pal.getByRole('dialog',{name:'현재 모니터 위젯 선택'});
    await expect(library).toBeVisible({timeout:7000});
    await image('07a-widget-edit','manual / 위젯 편집','위젯 선택창과 편집 중인 배치',pal);
    await button(pal,'위젯 목록 닫기').click();
    await button(pal,'완료').click();
  });
  await check('settings','installed Settings Center',async()=>{
    await pal.evaluate(()=>window.electronPalette.openSettings());
    const setting=desk.getByRole('button',{name:'위젯',exact:true});
    await setting.click();
    await image('07b-widget-settings','manual / 위젯 설정','설정 센터의 위젯 화면',desk);
    await desk.getByRole('button',{name:'AI 연결',exact:true}).click();
    await expect(desk.getByRole('region',{name:'AI 연결 설정'})).toBeVisible({timeout:8000});
    await image('11-ai-provider-settings','manual / 연결 설정','실제 계정 없이 열린 AI 연결 화면',desk);
    await desk.keyboard.press('Escape');
    await expect(desk.getByRole('dialog',{name:'설정',exact:true})).toHaveCount(0,{timeout:6000});
  });
  await check('tasks','installed task tool',async()=>{
    await pal.evaluate(()=>window.electronPalette.openTool('local-tasks'));
    const panel=desk.getByRole('dialog',{name:'할 일 관리'});
    try{
      await expect(panel.getByRole('textbox',{name:'로컬 업무 제목'})).toBeVisible({timeout:18000});
      await button(panel,'새로고침').click();
      const editTask=button(panel,'보건실 안내문 확인 수정');
      try{
        await expect(editTask).toBeVisible({timeout:5000});
      }catch{
        await panel.getByRole('textbox',{name:'로컬 업무 제목'}).fill('보건실 안내문 확인');
        await button(panel,'할 일 저장').click();
      }
      await expect(editTask).toBeEnabled({timeout:9000});
      await image('05b-task-management','manual / 할 일','합성 업무가 표시된 할 일 관리',panel);
      await editTask.click();
      await expect(panel.getByRole('textbox',{name:'로컬 업무 제목'})).toHaveValue('보건실 안내문 확인');
      await image('05d-task-edit','manual / 할 일 수정','합성 업무를 선택한 수정 단계',panel);
    }finally{
      await closeDialog(panel);
      await expect(panel).toHaveCount(0,{timeout:9000});
    }
  });
  await check('workspace','installed School Health Room',async()=>{
    await pal.evaluate(()=>window.electronPalette.openTool('school-health-room'));
    const workspace=desk.getByRole('dialog',{name:'우리 보건실',exact:true});
    await expect(workspace).toBeVisible({timeout:16000});
    const host=workspace.locator('.desk-workspace-web');
    await expect(host).toBeVisible({timeout:16000});
    await image('08-workspace','manual / 우리 보건실 시작','계정 미연결 상태의 우리 보건실 Workspace 진입 화면',desk);
    await desk.keyboard.press('Escape');
    await expect(workspace).toHaveCount(0,{timeout:9000});
  });
  await check('guarded-quit','normal installed app termination',()=>quit(pal));
}catch(error){
  result.checks.run={status:'FAIL',reason:String(error.message).split('\n').slice(0,5).join(' ').slice(0,400)};
}finally{
  if(child&&child.exitCode===null)spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',timeout:10000});
  result.status=Object.values(result.checks).every(entry=>entry.status==='PASS')?'PASS':'PARTIAL';
  await save();
  console.log(JSON.stringify(result));
}
process.exit(result.status==='PASS'?0:1);
