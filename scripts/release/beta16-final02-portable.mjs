// Launch the actual Portable wrapper, not a replacement unpacked Electron.
import {chromium,expect} from '@playwright/test';
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {randomUUID} from 'node:crypto';
const root=resolve(process.env.RC_PRIVATE,'portable-smoke'),profile=join(root,'profile'),id=randomUUID(),out=process.env.RC_EVIDENCE;
for(const p of [profile,join(root,'appdata'),join(root,'localappdata'),join(root,'temp'),join(profile,'test-runs',id,'user-data','poc-settings')])await mkdir(p,{recursive:true});
const settings=join(profile,'test-runs',id,'user-data','poc-settings');
await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});
const port=async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;};
const rendererPort=await port(),mainPort=await port();
let browser,child,ws;const result={sourceSha:process.env.RC_PRODUCT_SHA||process.env.GITHUB_SHA,actualPortableWrapper:true,status:'FAIL'};
try{
 child=spawn(process.env.FINAL02_PORTABLE,[`--remote-debugging-port=${rendererPort}`,`--inspect=127.0.0.1:${mainPort}`],{env,stdio:['ignore','pipe','pipe']});
 child.stdout.on('data',()=>{});child.stderr.on('data',()=>{});
 let ready=false;
 for(let n=0;n<400;n++){try{const r=await fetch(`http://127.0.0.1:${rendererPort}/json/version`);if(r.ok){ready=true;break;}}catch{}if(child.exitCode!==null)throw Error('Portable exited before GUI');await new Promise(r=>setTimeout(r,200));}
 if(!ready)throw Error('Portable debugging endpoint unavailable');
 browser=await chromium.connectOverCDP(`http://127.0.0.1:${rendererPort}`);
 let page;for(let n=0;n<100;n++){page=browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().includes('/renderer/index.html'));if(page)break;await new Promise(r=>setTimeout(r,100));}
 if(!page)throw Error('Portable renderer unavailable');
 await page.waitForFunction(()=>!!window.electronP0);
 const info=await page.evaluate(()=>window.electronP0.info());
 if(info.sourceSha!==result.sourceSha)throw Error('Portable source mismatch');
 const rel=relative(root,info.userData);if(rel.startsWith('..')||isAbsolute(rel))throw Error('Portable profile escaped QA root');
 await expect(page.getByRole('region',{name:'오늘 업무 시작'})).toBeVisible({timeout:20000});
 expect(await page.evaluate(()=>typeof window.electronWork.finance.load)).toBe('function');
 expect(await page.evaluate(()=>typeof window.electronGoogleCalendar)).toBe('undefined');
 await page.screenshot({path:join(out,'PORTABLE-ACTUAL-WRAPPER.png')});
 result.profileIsolated=true;result.status='PASS';
}catch(e){result.error=String(e.message).slice(0,800);process.exitCode=1;}
finally{
 try{
  const endpoints=await(await fetch(`http://127.0.0.1:${mainPort}/json/list`)).json();
  ws=new WebSocket(endpoints[0].webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
  ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:"process.getBuiltinModule('module').createRequire(process.cwd()+'/package.json')('electron').app.quit();true",returnByValue:true}}));
  result.normalQuitRequested=true;
  // Node inspector waits for its client to detach during normal application exit.
  await new Promise(r=>setTimeout(r,250));ws.close();ws=null;
 }catch{result.normalQuitRequested=false;}
 for(let n=0;n<300&&child&&child.exitCode===null;n++)await new Promise(r=>setTimeout(r,200));
 result.wrapperExited=!!child&&child.exitCode!==null;
 if(ws)ws.close();if(browser)await browser.close().catch(()=>{});
 const ps=spawnSync('powershell.exe',['-NoProfile','-Command',"$p=[IO.Path]::GetFullPath($env:FINAL02_PORTABLE_TEMP)+'\\';@((Get-CimInstance Win32_Process)|Where-Object{$_.ExecutablePath -and $_.ExecutablePath.StartsWith($p,[StringComparison]::OrdinalIgnoreCase)}).Count"],{env:{...process.env,FINAL02_PORTABLE_TEMP:join(root,'temp')}});
 result.residualProcesses=Number(ps.stdout?.toString().trim());
 if(!result.wrapperExited||result.residualProcesses!==0){result.status='FAIL';process.exitCode=1;}
 await writeFile(join(out,'PORTABLE-WRAPPER.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
