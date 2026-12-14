import { chromium, expect } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const kind='portable', root=resolve(process.env.RC_PRIVATE,kind), evidence=process.env.RC_EVIDENCE;
const exe=kind==='portable'?process.env.FINAL02_PORTABLE:process.env.FINAL02_INSTALL_EXE;
const id=randomUUID(), profile=join(root,'profile'), store=join(profile,'test-runs',id,'user-data','poc-settings');
const env={};
for(const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS']) if(process.env[key])env[key]=process.env[key];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,NODE_ENV:'production',NODE_USE_ENV_PROXY:'1',HTTP_PROXY:'http://127.0.0.1:9',HTTPS_PROXY:'http://127.0.0.1:9',NO_PROXY:'127.0.0.1,localhost'});
for(const path of [store,env.APPDATA,env.LOCALAPPDATA,env.TEMP])await mkdir(path,{recursive:true});
for(const [name,value] of Object.entries({'onboarding.json':{version:1,completed:true},'desktop-surface.json':{version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}},'sudari.json':{preferences:{enabled:true,hidden:false,height:160,position:null,pausedUntil:0},seen:[]}}))await writeFile(join(store,name),JSON.stringify(value));
const result={kind,passes:[],widths:[],phase:'launch'};
const save=()=>writeFile(join(evidence,'NATIVE.json'),JSON.stringify(result,null,2));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,timeout=15000){const end=Date.now()+timeout;while(Date.now()<end){const value=await fn();if(value)return value;await sleep(150);}throw Error('Timeout in '+result.phase);}
async function run(index){
 const socket=createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const child=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port,'--proxy-server=http://127.0.0.1:9'],{env,stdio:'ignore'});
 const response=await waitFor(async()=>{try{return (await fetch('http://127.0.0.1:'+port+'/json/version')).ok;}catch{return false;}},90000);
 const browser=await chromium.connectOverCDP('http://127.0.0.1:'+port);
 const session=await browser.newBrowserCDPSession();
 const processInfo=await session.send('SystemInfo.getProcessInfo');
 const pid=processInfo.processInfo.find(process=>process.type==='browser')?.id;
 if(!pid)throw Error('Native browser PID unavailable');
 const native=(closeTitle)=>{
  const ps=spawnSync('powershell.exe',['-NoProfile','-File',resolve('scripts/qa/beta22-public-rc/window-state.ps1'),'-ProcessId',String(pid),...(closeTitle?['-CloseTitle',closeTitle]:[])],{encoding:'utf8',timeout:10000});
  if(ps.status!==0)throw Error('Native window automation failed: '+(ps.error?.message??ps.stderr.trim().split('\n').slice(0,2).join(' ')));
  return closeTitle?undefined:JSON.parse(ps.stdout);
 };
 const hidden=()=>native().some(window=>window.Title==='BOGUNON DESK'&&!window.Visible);
 const pages=()=>browser.contexts().flatMap(c=>c.pages());
 const find=async predicate=>waitFor(()=>pages().find(predicate));
 const desk=await find(p=>p.url().includes('/renderer/index.html'));
 const palette=await find(p=>p.url().includes('/palette/index.html'));
 palette.setDefaultTimeout(8000);
 const quit=()=>palette.evaluate(()=>window.electronSudari.action('quit')).catch(e=>{if(browser.isConnected())throw e;});
 result.phase='version and isolation';
 const info=await desk.evaluate(()=>window.electronP0.info());
 if(info.sourceSha!==process.env.RC_PRODUCT_SHA||info.version!=='2.0.0-beta.22'||resolve(info.userData).toLowerCase()!==resolve(store,'..').toLowerCase())throw Error('Unexpected product identity or profile');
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
 const sync=await desk.evaluate(()=>window.electronWorkItems.status());
 if(!sync.ok||sync.data.enabled!==false)throw Error('Default work sync must be disabled');
 result.passes.push('DESK17 remains disabled');
 await save();
 result.phase='user menu quit '+index;
 await quit();await waitFor(()=>child.exitCode!==null,35000);
 if(child.exitCode!==0)throw Error('Non-zero exit');
 await waitFor(()=>!browser.isConnected(),5000);
 const ps=spawnSync('powershell.exe',['-NoProfile','-Command',"$dir=[IO.Path]::GetFullPath($env:QA_OWNED)+'\\'; $exe=$env:QA_EXE; @(Get-CimInstance Win32_Process|Where-Object{$_.ExecutablePath -and ($_.ExecutablePath.StartsWith($dir,[StringComparison]::OrdinalIgnoreCase) -or $_.ExecutablePath -eq $exe)}).Count"],{env:{...env,QA_OWNED:kind==='portable'?env.TEMP:resolve(exe,'..'),QA_EXE:exe},encoding:'utf8'});
 if(ps.status!==0||ps.stdout.trim()!=='0')throw Error('Owned processes remain');
 result.passes.push('user menu quit, disconnect, zero owned executables '+index);await save();
}
try{await run(1);result.status='PASS';}catch(e){result.status='INCOMPLETE';result.error=String(e.message).split('\n')[0].slice(0,510);}finally{await save();console.log(JSON.stringify(result));}
process.exit(result.status==='PASS'?0:1);
