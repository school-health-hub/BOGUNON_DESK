// Inspect existing approved candidates only. No build, OAuth connect, mock IPC or account data.
import {_electron} from '@playwright/test';
import {extractFile,listPackage} from '@electron/asar';
import {mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const root=resolve(process.env.GOOGLE_RUNTIME_ROOT),out=join(root,'evidence');
const source='1d2069bd7d5379e16b2c6305d06d95e5f049dae2';
const report={controllerSha:process.env.GITHUB_SHA,sourceSha:source,environment:'actual Windows packaged Electron from new verified Portable; wrapper not executed',checks:[],liveGoogleLogin:'NOT RUN: GitHub runner has no user-controlled browser authentication channel',calendarRead:'NOT RUN',calendarCreateUpdateDelete:'NOT RUN',sessionRestoreOffline:'NOT RUN',schoolPcPid39536:'NOT RUN: no school-PC connection'};
const check=(value,name)=>{report.checks.push({name,result:value?'PASS':'FAIL'});if(!value)throw Error(name);};
const digest=b=>createHash('sha256').update(b).digest('hex');
const inside=(base,path)=>{const r=relative(base,path);return r&&!r.startsWith('..')&&!isAbsolute(r);};
let app,pid;
try{
 const paths=[process.env.GOOGLE_RUNTIME_PORTABLE_ASAR,process.env.GOOGLE_RUNTIME_NSIS_ASAR];
 const hashes=[];
 for(let i=0;i<paths.length;i++){
  const entries=listPackage(paths[i]).map(p=>p.replaceAll('\\','/'));
  check(entries.filter(p=>p==='/google-calendar-product-oauth.json').length===1,'Product config in '+(i?'NSIS':'Portable'));
  check(!entries.some(p=>/\/google-calendar-oauth\.json$/.test(p)),'QA config excluded from '+(i?'NSIS':'Portable'));
  const config=JSON.parse(extractFile(paths[i],'google-calendar-product-oauth.json').toString());
  check(Object.keys(config).sort().join(',')==='channel,clientId,clientSecret,version'&&config.version===1&&config.channel==='product'&&typeof config.clientId==='string'&&typeof config.clientSecret==='string','Product schema valid in '+(i?'NSIS':'Portable'));
  const meta=JSON.parse(extractFile(paths[i],'build-meta.json').toString());
  check(meta.sourceSha===source&&meta.dirty===false,'Source/dirty in '+(i?'NSIS':'Portable'));
  hashes.push(digest(await readFile(paths[i])));
 }
 check(hashes[0]===hashes[1],'NSIS and Portable actual embedded ASAR byte equality');
 report.asarSha256=hashes[0];
 const id=randomUUID(),profile=join(root,'profile');
 await mkdir(profile,{recursive:true});
 for(const p of ['appdata','localappdata','temp'])await mkdir(join(root,p),{recursive:true});
 const env={};
 for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
 Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production',PORTABLE_EXECUTABLE_FILE:process.env.GOOGLE_RUNTIME_PORTABLE});
 app=await _electron.launch({executablePath:process.env.GOOGLE_RUNTIME_EXE,env,chromiumSandbox:true,timeout:60000});pid=app.process().pid;
 const actualPaths=await app.evaluate(({app})=>Object.fromEntries(['userData','appData','sessionData','temp'].map(k=>[k,app.getPath(k)])));
 check(Object.values(actualPaths).every(p=>inside(root,p)),'Actual sensitive paths strictly under isolated root');
 report.paths=actualPaths;
 const page=await app.firstWindow();await page.waitForLoadState('domcontentloaded');
 await page.waitForFunction(()=>typeof window.electronGoogleCalendar?.status==='function',null,{timeout:30000});
 const status=await page.evaluate(async()=>{const s=await window.electronGoogleCalendar.status();return {phase:s.phase,reason:s.reason,hasAccount:Boolean(s.email)};});
 report.actualCalendarStatus=status;
 check(status.phase==='disconnected'&&status.reason===null&&!status.hasAccount,'Real Main/Preload product config enabled; no account/session');
 await page.screenshot({path:join(out,'new-package-isolated-start.png')});
 report.realBrowserAuthenticationAvailable=false;
}catch(error){report.error=String(error.message).slice(0,400);process.exitCode=1;}
finally{
 if(app){try{await app.close();report.normalClose='PASS';}catch{report.normalClose='FAIL';process.exitCode=1;}}
 if(pid){
  const ps=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$root=[IO.Path]::GetFullPath($env:GOOGLE_RUNTIME_PORTABLE_ROOT).TrimEnd([char]92)+[char]92;for($i=0;$i -lt 30;$i++){$p=@(Get-CimInstance Win32_Process|Where-Object{$_.ExecutablePath -and $_.ExecutablePath.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)});if($p.Count -eq 0){break};Start-Sleep -Milliseconds 200};$p.Count"],{env:process.env});
  report.residualProcesses=ps.status===0?Number(ps.stdout.toString().trim()):-1;
  if(report.residualProcesses!==0)process.exitCode=1;
 }
 report.status=report.error||report.normalClose==='FAIL'||(pid&&report.residualProcesses!==0)?'BLOCKED':'CONDITIONAL';
 await mkdir(out,{recursive:true});
 await writeFile(join(out,'RUNTIME-RESULT.json'),JSON.stringify(report,null,2));
 const sums=[];for(const name of await readdir(out)){if(name==='RUNTIME-SHA256SUMS.txt')continue;const b=await readFile(join(out,name));sums.push(digest(b)+'  '+name);}
 await writeFile(join(out,'RUNTIME-SHA256SUMS.txt'),sums.join('\n')+'\n');
 console.log(JSON.stringify(report));
}
