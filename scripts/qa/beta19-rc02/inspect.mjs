import { chromium, expect } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const kind=process.argv[2], root=resolve(process.env.RC_PRIVATE,kind), evidence=process.env.RC_EVIDENCE;
const exe=kind==='portable'?process.env.FINAL02_PORTABLE:process.env.FINAL02_INSTALL_EXE;
const id=randomUUID(), profile=join(root,'profile'), store=join(profile,'test-runs',id,'user-data','poc-settings');
const env={};
for(const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS']) if(process.env[key])env[key]=process.env[key];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,NODE_ENV:'production'});
for(const path of [store,env.APPDATA,env.LOCALAPPDATA,env.TEMP])await mkdir(path,{recursive:true});
for(const [name,value] of Object.entries({'onboarding.json':{version:1,completed:true},'desktop-surface.json':{version:2,mode:'palette',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}},'sudari.json':{preferences:{enabled:true,hidden:false,height:160,position:null,pausedUntil:0},seen:[]}}))await writeFile(join(store,name),JSON.stringify(value));
const result={kind,passes:[],phase:'launch'};
const save=()=>writeFile(join(evidence,'RC02.json'),JSON.stringify(result,null,2));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,timeout=15000){const end=Date.now()+timeout;while(Date.now()<end){const value=await fn();if(value)return value;await sleep(150);}throw Error('Timeout in '+result.phase);}
const memo='RC02 synthetic '+id;
async function run(index){
 const socket=createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const child=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port,'--proxy-server=http://127.0.0.1:9'],{env,stdio:'ignore'});
 const response=await waitFor(async()=>{try{return (await fetch('http://127.0.0.1:'+port+'/json/version')).ok;}catch{return false;}},90000);
 const browser=await chromium.connectOverCDP('http://127.0.0.1:'+port);
 const pages=()=>browser.contexts().flatMap(c=>c.pages());
 const find=async predicate=>waitFor(()=>pages().find(predicate));
 const desk=await find(p=>p.url().includes('/renderer/index.html'));
 const palette=await find(p=>p.url().includes('/palette/index.html'));
 palette.setDefaultTimeout(8000);
 const btn=(name)=>palette.getByRole('button',{name,exact:true});
 const open=async()=>{if(!await btn('수다리 더보기').isVisible())await btn('수다리 메뉴').click();};
 const quit=async()=>{await open();await btn('수다리 더보기').click();await btn('프로그램 종료').click({noWaitAfter:true}).catch(e=>{if(browser.isConnected())throw e;});};
 result.phase='version and isolation';
 const info=await desk.evaluate(()=>window.electronP0.info());
 if(info.sourceSha!==process.env.RC_PRODUCT_SHA||info.version!=='2.0.0-beta.19'||resolve(info.userData).toLowerCase()!==resolve(store,'..').toLowerCase())throw Error('Unexpected installed identity or profile');
 await expect(palette.locator('main.desktop-palette')).toBeVisible();await open();
 result.passes.push('identity, desktop and Sudari '+index);
 if(kind==='portable'&&index===1){if(!(await desk.evaluate(text=>window.electronWork.memo.write({version:1,text}),memo)).ok)throw Error('Memo write');}
 else if(kind==='portable'&&(await desk.evaluate(()=>window.electronWork.memo.read())).data.text!==memo)throw Error('Synthetic memo mismatch');
 if(kind==='portable'&&index===2)result.passes.push('memo restored after actual restart');
 await save();
 if(kind==='display'){
  const {measure}=await import('../auto-qa/display.mjs');
  await measure({palette,desk,pages,waitFor,open,evidence,result,ownerPid:child.pid});
  await save();
 }
 if(index===2&&kind==='installed'){
  const draft=palette.getByRole('textbox',{name:'자연어 업무 찾기'});
  result.phase='multi-window setup';
  await draft.fill('합성 수다리 보존');
  const launchWriter=()=>desk.evaluate(()=>{void window.electronWork.ai.openWriter({kind:'text'});});
  await launchWriter();
  const writer=await waitFor(async()=>{for(const p of pages())if(await p.locator('#brief').isVisible().catch(()=>false))return p;});
  const brief=writer.locator('#brief');await brief.fill('합성 한글 문안');
  await writer.screenshot({path:join(evidence,'low-windows.png')});
  result.phase='request exit with two dirty windows';
  await quit();await sleep(1400);
  const confirm=pages().find(p=>p.url().includes('data:')&&p!==writer);
  if(confirm&&await confirm.getByRole('button',{name:'취소'}).isVisible())await confirm.getByRole('button',{name:'취소'}).click();
  await open();await expect(draft).toHaveValue('합성 수다리 보존');await expect(brief).toHaveValue('합성 한글 문안');
  await draft.fill('수정 후 보존');await brief.fill('재활성화 확인');
  result.passes.push('dirty quit withheld, both inputs retained and editable');await save();
  await draft.fill('');
  await launchWriter();
  const second=await waitFor(async()=>{for(const p of pages())if(p!==writer&&await p.locator('#brief').isVisible().catch(()=>false))return p;});
  await second.locator('#brief').fill('합성 두 번째 초안');
  result.phase='approve first writer then veto second';
  await palette.evaluate(()=>window.electronSudari.action('quit'));
  const decision=async(label)=>{
   const dialog=await waitFor(async()=>{for(const p of pages())if(await p.locator('#approve').isVisible().catch(()=>false))return p;});
   await dialog.locator(label==='닫기'?'#approve':'#cancel').click({noWaitAfter:true}).catch(e=>{if(!dialog.isClosed())throw e;});
   await waitFor(()=>dialog.isClosed());
  };
  await decision('닫기');await decision('취소');
  await expect(brief).toHaveValue('재활성화 확인');await expect(second.locator('#brief')).toHaveValue('합성 두 번째 초안');
  await brief.fill('양쪽 편집 가능');await second.locator('#brief').fill('두 번째 편집 가능');
  result.passes.push('one writer approved, second vetoed, both drafts retained and editable');await save();
  await brief.fill('');await second.locator('#brief').fill('');
 }
 result.phase='user menu quit '+index;
 await quit();await waitFor(()=>child.exitCode!==null,35000);
 if(child.exitCode!==0)throw Error('Non-zero exit');
 await waitFor(()=>!browser.isConnected(),5000);
 const ps=spawnSync('powershell.exe',['-NoProfile','-Command',"$dir=[IO.Path]::GetFullPath($env:QA_OWNED)+'\\'; $exe=$env:QA_EXE; @(Get-CimInstance Win32_Process|Where-Object{$_.ExecutablePath -and ($_.ExecutablePath.StartsWith($dir,[StringComparison]::OrdinalIgnoreCase) -or $_.ExecutablePath -eq $exe)}).Count"],{env:{...env,QA_OWNED:kind==='portable'?env.TEMP:resolve(exe,'..'),QA_EXE:exe},encoding:'utf8'});
 if(ps.status!==0||ps.stdout.trim()!=='0')throw Error('Owned processes remain');
 result.passes.push('user menu quit, disconnect, zero owned executables '+index);await save();
}
try{if(kind==='portable')await run(1);await run(2);result.status=kind==='display'&&result.display?.edgeStatus!=='PASS'?'PARTIAL':'PASS';}catch(e){result.status='INCOMPLETE';result.error=String(e.message).split('\n')[0].slice(0,220);}finally{await save();console.log(JSON.stringify(result));}
process.exit(result.status==='PASS'?0:1);
