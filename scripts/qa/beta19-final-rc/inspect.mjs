import { chromium, expect } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const kind=process.argv[2], onlyEntry=process.env.RC_ENTRY_ONLY==='true', root=resolve(process.env.RC_PRIVATE,kind), evidence=process.env.RC_EVIDENCE;
const exe=kind==='portable'?process.env.FINAL02_PORTABLE:process.env.FINAL02_INSTALL_EXE;
const id=randomUUID(), profile=join(root,'profile'), store=join(profile,'test-runs',id,'user-data','poc-settings');
const env={};
for(const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS']) if(process.env[key])env[key]=process.env[key];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,NODE_ENV:'production'});
for(const path of [store,env.APPDATA,env.LOCALAPPDATA,env.TEMP])await mkdir(path,{recursive:true});
if(kind!=='fresh')for(const [name,value] of Object.entries({'onboarding.json':{version:1,completed:true},'desktop-surface.json':{version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}},'sudari.json':{preferences:{enabled:true,hidden:false,height:160,position:null,pausedUntil:0},seen:[]}}))await writeFile(join(store,name),JSON.stringify(value));
const result={kind,passes:[],widths:[],phase:'launch'};
let preserved;
const layoutProfile=profiles=>Object.fromEntries(Object.entries(profiles).map(([key,value])=>[key,{layout:value.layout,visible:value.visible,ownedWidgetIds:value.ownedWidgetIds}]));
const save=()=>writeFile(join(evidence,'NATIVE.json'),JSON.stringify(result,null,2));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,timeout=15000){const end=Date.now()+timeout;while(Date.now()<end){const value=await fn();if(value)return value;await sleep(150);}throw Error('Timeout in '+result.phase);}
const memo='Final RC synthetic '+id;
async function run(index){
 const socket=createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const launchEnv=kind==='failure'?{...env,ELECTRON_P0_QA_FAIL_PALETTE:'once'}:env;
 const child=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port,'--proxy-server=http://127.0.0.1:9'],{env:launchEnv,stdio:'ignore'});
 if(kind==='failure'){
  result.phase='owned Palette recovery dialog';
  const choice=index===1?'다시 시도':'종료';
  const invoked=spawnSync('powershell.exe',['-NoProfile','-File',resolve('scripts/qa/beta19-final-rc/palette-dialog.ps1'),'-ProcessId',String(child.pid),'-Choice',choice],{env:{...env,RC_EVIDENCE:evidence},encoding:'utf8',timeout:42000});
  if(invoked.status!==0)throw Error('Palette Native dialog automation failed: '+(invoked.error?.message??invoked.stderr.trim().replace(/\s+/g,' ').slice(-550)));
  if(index===2){await waitFor(()=>child.exitCode!==null,35000);if(child.exitCode!==0)throw Error('Protected exit failed');result.passes.push('Palette failure dialog exited normally');return;}
  result.passes.push('Palette failure dialog retry selected');
 }
 const response=await waitFor(async()=>{try{return (await fetch('http://127.0.0.1:'+port+'/json/version')).ok;}catch{return false;}},90000);
 const browser=await chromium.connectOverCDP('http://127.0.0.1:'+port);
 const session=await browser.newBrowserCDPSession();
 const processInfo=await session.send('SystemInfo.getProcessInfo');
 const pid=processInfo.processInfo.find(process=>process.type==='browser')?.id;
 if(!pid)throw Error('Native browser PID unavailable');
 const native=(closeTitle)=>{
  const ps=spawnSync('powershell.exe',['-NoProfile','-File',resolve('scripts/qa/beta19-final-rc/window-state.ps1'),'-ProcessId',String(pid),...(closeTitle?['-CloseTitle',closeTitle]:[])],{encoding:'utf8',timeout:10000});
  if(ps.status!==0)throw Error('Native window automation failed: '+(ps.error?.message??ps.stderr.trim().split('\n').slice(0,2).join(' ')));
  return closeTitle?undefined:JSON.parse(ps.stdout);
 };
 const hidden=()=>native().some(window=>window.Title==='BOGUNON DESK'&&!window.Visible);
 const pages=()=>browser.contexts().flatMap(c=>c.pages());
 const find=async predicate=>waitFor(()=>pages().find(predicate));
 const desk=await find(p=>p.url().includes('/renderer/index.html'));
 if(kind==='fresh'){
   const wizard=desk.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'});
   await expect(wizard).toBeVisible({timeout:20000});
   await desk.screenshot({path:join(evidence,'first-run.png')});
   for(let step=0;step<3;step++)await wizard.getByRole('button',{name:'다음',exact:true}).click();
   await wizard.getByRole('button',{name:'BOGUNON DESK 시작하기'}).click();
   result.passes.push('first-run onboarding completed');
 }
 const palette=await find(p=>p.url().includes('/palette/index.html'));
 palette.setDefaultTimeout(8000);
 const quit=()=>palette.evaluate(()=>window.electronSudari.action('quit')).catch(e=>{if(browser.isConnected())throw e;});
 result.phase='version and isolation';
 const info=await desk.evaluate(()=>window.electronP0.info());
 if(info.sourceSha!==process.env.RC_PRODUCT_SHA||info.version!=='2.0.0-beta.19'||resolve(info.userData).toLowerCase()!==resolve(store,'..').toLowerCase())throw Error('Unexpected product identity or profile');
 const grid=palette.locator('main.modern-rose-grid');
 await expect(grid).toBeVisible({timeout:30000});
 await palette.screenshot({path:join(evidence,'palette-'+index+'.png')});
 result.passes.push('candidate identity, isolated profile and actual Palette '+index);
 const state=()=>desk.evaluate(()=>window.electronP0.desktopSurface.read());
 const initial=await state();
 if(initial.mode!=='palette')throw Error('Legacy window migration failed');
 await palette.evaluate(()=>window.electronPalette.openWorkspace());
 result.phase='native Dashboard suppression';
 await waitFor(hidden);
 result.passes.push('Palette-only migration and Dashboard suppression');
 if(!onlyEntry&&!['fresh','failure'].includes(kind)&&index===1){
  const area=await palette.evaluate(()=>screen.availWidth);
  for(const [preset,ratio] of [['compact',.4],['standard',.55],['wide',.75],['full',.75]]){
   const updated=await desk.evaluate(value=>window.electronP0.desktopSurface.setWorkspaceWidth(value),preset);
   if(JSON.stringify(updated.profiles)!==JSON.stringify(initial.profiles))throw Error('Widget profile changed during width selection');
   const width=Math.round(area*ratio);
   await expect.poll(()=>palette.evaluate(()=>innerWidth)).toBe(width);
   await expect.poll(()=>grid.evaluate(el=>parseFloat(el.style.getPropertyValue('--mrc-grid-width')))).toBe(width-32);
   const bounds=await waitFor(()=>native().find(window=>window.Visible&&window.Title.startsWith('BOGUNON DESK Desktop Palette')&&window.Width===width));
   result.widths.push({preset,workArea:area,window:bounds.Width,viewport:width,grid:width-32});
   await palette.screenshot({path:join(evidence,'width-'+preset+'.png')});
  }
  const updated=await desk.evaluate(()=>window.electronP0.desktopSurface.setWorkspaceWidth('wide'));
  preserved=layoutProfile(updated.profiles);
  if(!(await desk.evaluate(text=>window.electronWork.memo.write({version:1,text}),memo)).ok)throw Error('Memo write');
  result.passes.push('four preset widths, grid and widget profile protection');
 }
 if(index===2){
  if(initial.workspaceWidth!=='wide'||JSON.stringify(layoutProfile(initial.profiles))!==JSON.stringify(preserved))throw Error('Width or profiles did not survive re-launch');
  if((await desk.evaluate(()=>window.electronWork.memo.read())).data.text!==memo)throw Error('Synthetic memo mismatch');
  result.passes.push('actual restart restores width, profiles and synthetic memo');
 }
 if(kind==='installed'&&index===1){
  result.phase='settings and internal tool';
  await palette.evaluate(()=>window.electronPalette.openSettings());
  await expect(desk.getByText('업무 공간 너비',{exact:true})).toBeVisible();
  await desk.screenshot({path:join(evidence,'native-settings.png')});
  result.phase='native settings close';
  native('BOGUNON DESK · 설정');
  await waitFor(hidden);
  result.phase='internal official document tool';
  await palette.evaluate(()=>window.electronPalette.openTool('official-document'));
  await expect(desk.getByRole('heading',{name:'공문작업실',exact:true})).toBeVisible();
  await desk.screenshot({path:join(evidence,'native-official.png')});
  result.phase='native official document close';
  native('BOGUNON DESK · 업무 도구');
  await waitFor(hidden);
  result.passes.push('settings and official document tool in internal host');
  result.phase='assistant offline';
  await palette.getByRole('button',{name:'수다리 열기',exact:true}).click();
  const assistant=await waitFor(async()=>{for(const p of pages())if(await p.getByRole('textbox',{name:'수다리에게 요청하기'}).isVisible().catch(()=>false))return p;});
  await expect(assistant.locator('#connection')).toHaveText('AI 미연결');
  await expect(assistant.getByRole('textbox',{name:'수다리에게 요청하기'})).toHaveJSProperty('readOnly',true);
  await assistant.screenshot({path:join(evidence,'native-sudari-offline.png')});
  const duplicate=spawn(exe,['--proxy-server=http://127.0.0.1:9'],{env,stdio:'ignore'});
  await waitFor(()=>duplicate.exitCode!==null,30000);
  if(duplicate.exitCode!==0||child.exitCode!==null)throw Error('Single instance return failed');
  result.passes.push('native assistant entry, offline input gate and duplicate launch returned');
  result.phase='two dirty work windows';
  const writers=[];
  for(const draft of ['첫 번째 합성 업무 초안','두 번째 합성 업무 초안']){
   await desk.evaluate(()=>{void window.electronWork.ai.openWriter({kind:'text'});});
   const writer=await waitFor(async()=>{for(const p of pages())if(!writers.includes(p)&&await p.getByRole('textbox',{name:'주제와 요청'}).isVisible().catch(()=>false))return p;});
   writers.push(writer);
   await writer.locator('#brief').fill(draft);
  }
  await quit();
  for(const button of ['#approve','#cancel']){
   const dialog=await waitFor(async()=>{for(const p of pages())if(await p.locator('#approve').isVisible().catch(()=>false))return p;});
   await dialog.locator(button).click({noWaitAfter:true}).catch(e=>{if(!dialog.isClosed())throw e;});
   await waitFor(()=>dialog.isClosed());
  }
  await expect(writers[0].locator('#brief')).toHaveValue('첫 번째 합성 업무 초안');
  await expect(writers[1].locator('#brief')).toHaveValue('두 번째 합성 업무 초안');
  await writers[0].screenshot({path:join(evidence,'native-guarded-draft.png')});
  for(const writer of writers)await writer.locator('#brief').fill('');
  result.passes.push('first draft close approved, second vetoed; both retained');
 }
 await save();
 result.phase='user menu quit '+index;
 await quit();await waitFor(()=>child.exitCode!==null,35000);
 if(child.exitCode!==0)throw Error('Non-zero exit');
 await waitFor(()=>!browser.isConnected(),5000);
 const ps=spawnSync('powershell.exe',['-NoProfile','-Command',"$dir=[IO.Path]::GetFullPath($env:QA_OWNED)+'\\'; $exe=$env:QA_EXE; @(Get-CimInstance Win32_Process|Where-Object{$_.ExecutablePath -and ($_.ExecutablePath.StartsWith($dir,[StringComparison]::OrdinalIgnoreCase) -or $_.ExecutablePath -eq $exe)}).Count"],{env:{...env,QA_OWNED:kind==='portable'?env.TEMP:resolve(exe,'..'),QA_EXE:exe},encoding:'utf8'});
 if(ps.status!==0||ps.stdout.trim()!=='0')throw Error('Owned processes remain');
 result.passes.push('user menu quit, disconnect, zero owned executables '+index);await save();
}
try{await run(1);if(kind!=='fresh'&&!onlyEntry)await run(2);result.status='PASS';}catch(e){result.status='INCOMPLETE';result.error=String(e.message).split('\n')[0].slice(0,510);}finally{await save();console.log(JSON.stringify(result));}
process.exit(result.status==='PASS'?0:1);
