import assert from 'node:assert/strict';
import {_electron,expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import * as asar from '@electron/asar';

import {startChannel} from '../b22/update-channel.mjs';

const {RUNNER_ENVIRONMENT,RUNNER_TEMP,RC_EVIDENCE,B22_INSTALLED_EXE,B22_TARGET_NSIS,B22_TARGET_HASH,B22_TARGET_VERSION,B22_RUNNER_PROFILE,B22_OPENSSL,B22_BASE_VERSION='2.0.0-beta.20'}=process.env;
assert.equal(process.platform,'win32');
assert.equal(RUNNER_ENVIRONMENT,'github-hosted');
assert.ok(RUNNER_TEMP&&RC_EVIDENCE&&B22_INSTALLED_EXE&&B22_TARGET_NSIS&&B22_TARGET_HASH&&B22_TARGET_VERSION&&B22_RUNNER_PROFILE&&B22_OPENSSL);
const root=join(RUNNER_TEMP,'verified-install-'+process.env.GITHUB_RUN_ID,'native-channel');
const profile=resolve(B22_RUNNER_PROFILE,'BOGUNON-DESK-ELECTRON-P0');
const packagePath=join(dirname(B22_INSTALLED_EXE),'resources','app.asar');
const channel=await startChannel({root,installer:B22_TARGET_NSIS,version:B22_TARGET_VERSION,expectedHash:B22_TARGET_HASH,openssl:B22_OPENSSL});
const receipt=join(profile,'update-downloads','last-install-result.txt');
const evidence={status:'FAIL',scope:'disposable previous installed app with QA ASAR overlay to genuine target NSIS via HTTPS', previousVersion:B22_BASE_VERSION,
  targetVersion:B22_TARGET_VERSION,targetHash:B22_TARGET_HASH,trustKeySha256:channel.keyFingerprint,steps:{}};
const record=async()=>writeFile(join(RC_EVIDENCE,'NATIVE-UPDATE-E2E.json'),JSON.stringify(evidence,null,2));
const settings=join(profile,'poc-settings');
let app;
let handoff=false;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function powershell(command){
  return execFileSync(join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),
    ['-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,encoding:'utf8',
      env:{...process.env,B22_EXE:B22_INSTALLED_EXE},timeout:15000}).trim();
}
function getVersion(){
  return powershell('[Console]::Write([Diagnostics.FileVersionInfo]::GetVersionInfo($env:B22_EXE).FileVersion)');
}
function appProcess(){
  return powershell(String.raw`$hit=@(Get-CimInstance Win32_Process|Where-Object {$_.ExecutablePath -eq $env:B22_EXE -and $_.CommandLine -notmatch '--type='}); ($hit.ProcessId -join ',')`);
}
const snapshot=async()=>{
  const candidates=[
    'work-data/local-events/events.json','work-data/local-tasks/tasks.json',
    'work-data/quick-memo/memo.json','poc-settings/desktop-surface.json',
    'poc-settings/layout.json','poc-settings/sudari.json','synthetic-dpapi.bin',
  ];
  const hashes={};
  for(const file of candidates)hashes[file]=createHash('sha256').update(await readFile(join(profile,file))).digest('hex');
  return hashes;
};
try{
  // Staging lives only on this runner. Neither the supplied NSIS nor the
  // production trust configuration in the branch is changed.
  const staging=join(root,'previous-app-test-only');
  assert.equal(JSON.parse(asar.extractFile(packagePath,'package.json')).version,B22_BASE_VERSION);
  asar.extractAll(packagePath,staging);
  await writeFile(join(staging,'update-config.json'),JSON.stringify(channel.feed));
  const mainPath=join(staging,'main','main.mjs');
  const trustCode=`import * as b22QA from 'node:tls';\nb22QA.setDefaultCACertificates([${JSON.stringify(channel.ca)}]);\n// BOGUNON_B22_TEST_CHANNEL\n`;
  await writeFile(mainPath,trustCode+await readFile(mainPath,'utf8'));
  const repack=join(root,'sandbox-previous-version.asar');
  await asar.createPackage(staging,repack);
  await rename(repack,packagePath);

  await mkdir(settings,{recursive:true});
  await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
  await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
  await writeFile(join(settings,'sudari.json'),JSON.stringify({preferences:{enabled:true,hidden:false,height:100,position:null,pausedUntil:0},seen:[]}));
  const env={};
  for(const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS','APPDATA','LOCALAPPDATA','TEMP','TMP','SystemDrive','ProgramFiles','ProgramFiles(x86)'])if(process.env[key])env[key]=process.env[key];
  app=await _electron.launch({executablePath:B22_INSTALLED_EXE,env,chromiumSandbox:true,timeout:60000});
  assert.equal(await app.evaluate(({app})=>app.getVersion()),B22_BASE_VERSION);
  assert.equal(resolve(await app.evaluate(({app})=>app.getPath('userData'))).toLowerCase(),profile.toLowerCase());
  const main=await app.firstWindow();
  main.context().setDefaultTimeout(20000);
  await main.waitForFunction(()=>!!window.electronWork&&!!window.electronP0);
  await expect.poll(()=>app.windows().some(win=>win.url().includes('/palette/index.html')),{timeout:20000}).toBe(true);
  const palette=app.windows().find(win=>win.url().includes('/palette/index.html'));
  await expect(palette.locator('main.desktop-palette')).toBeVisible();
  await main.evaluate(async()=>{
    const ok=result=>{if(!result.ok)throw Error('Synthetic fixture rejected');return result.data;};
    const work=window.electronWork,date='2026-12-07';
    const events=ok(await work.events.load());
    ok(await work.events.save({event:{id:crypto.randomUUID(),title:'합성 업데이트 일정',startDate:date,endDate:date,allDay:true,startTime:null,endTime:null,description:'QA',location:'',category:'보고'},expectedRevision:events.document.revision,expectedUpdatedAt:null}));
    const tasks=ok(await work.tasks.load());
    ok(await work.tasks.save({...tasks.document,tasks:[{id:crypto.randomUUID(),title:'합성 업데이트 할 일',scheduledDate:date,dueDate:null,completed:false,priority:'normal',category:'보고',dday:true}]},tasks.document.revision));
    ok(await work.memo.write({version:1,text:'합성 업데이트 메모'}));
    await window.electronP0.writeSettings(await window.electronP0.readSettings());
  });
  const dpapi=await app.evaluate(({safeStorage})=>safeStorage.encryptString('B22 synthetic storage').toString('base64'));
  await writeFile(join(profile,'synthetic-dpapi.bin'),Buffer.from(dpapi,'base64'));
  const before=await snapshot();
  const previousPid=app.process().pid;
  evidence.steps.syntheticProfile='PASS'; await record();

  channel.mode('signature');
  const invalid=await main.evaluate(()=>window.electronP0.updates.check());
  evidence.steps.invalidManifest={phase:invalid.phase,message:invalid.message,requests:channel.calls.manifest};
  assert.equal(invalid.phase,'failed');
  assert.match(invalid.message??'', /서명을 확인하지 못했습니다/);
  assert.equal(channel.calls.download,0);
  evidence.steps.badSignature='PASS'; await record();
  channel.mode('good');
  const valid=await main.evaluate(()=>window.electronP0.updates.check());
  evidence.steps.validManifest={phase:valid.phase,message:valid.message,requests:channel.calls.manifest};
  assert.equal(valid.phase,'available',valid.message);
  const update=palette;
  const capture=async key=>{
    await update.screenshot({path:join(RC_EVIDENCE,key+'.png')});
    await writeFile(join(RC_EVIDENCE,'capture.txt'),key);
    await expect.poll(()=>readFile(join(RC_EVIDENCE,'captured.txt'),'utf8').catch(()=>'' )).toBe(key);
  };
  evidence.palette=await palette.evaluate(async()=>({hidden:document.hidden,buttons:Array.from(document.querySelectorAll('button'),b=>b.getAttribute('aria-label')||b.textContent).slice(-10),suppressed:(await window.electronSudari.update.status()).suppressed}));
  await expect(update.getByRole('button',{name:'지금 업데이트'})).toBeVisible({timeout:20000});
  await capture('b22-update-offer');
  evidence.steps.detectionAndNotice='PASS'; await record();

  for(const [mode,key] of [['disconnect','interruptedTransfer'],['tampered','tamperedInstaller']]){
    channel.mode(mode);
    await update.getByRole('button',{name:'지금 업데이트'}).click();
    await expect(update.getByRole('button',{name:'다시 확인'})).toBeVisible({timeout:90000});
    if(mode==='tampered')await expect(update.getByText('다운로드 파일의 무결성을 확인하지 못했습니다.')).toBeVisible();
    assert.equal(await readFile(receipt,'utf8').catch(()=>null),null);
    assert.equal(getVersion(),B22_BASE_VERSION);
    evidence.steps[key]='PASS'; await record();
    channel.mode('good');
    await update.getByRole('button',{name:'다시 확인'}).click();
    await expect(update.getByRole('button',{name:'지금 업데이트'})).toBeVisible();
  }

  await update.getByRole('button',{name:'지금 업데이트'}).click();
  const progress=update.getByRole('progressbar',{name:'다운로드 진행률'});
  await expect.poll(async()=>Number(await progress.getAttribute('value'))).toBeGreaterThan(0);
  const transfer=(await update.evaluate(()=>window.electronSudari.update.status())).state;
  assert.equal(transfer.progress,Math.floor(100*transfer.receivedBytes/transfer.totalBytes));
  assert.ok(transfer.progress>0&&transfer.progress<100);
  evidence.transfer={progress:transfer.progress,received:transfer.receivedBytes,total:transfer.totalBytes};
  await capture('download');
  await expect(update.getByRole('button',{name:'설치 및 다시 열기'})).toBeVisible({timeout:90000});
  evidence.steps.signedDownloadAndProgress='PASS'; await record();
  await capture('b22-update-ready');
  await update.getByRole('button',{name:'설치 및 다시 열기'}).click();
  const confirmation=update.getByRole('alertdialog');
  await expect(confirmation).toBeVisible();
  await capture('b22-update-consent');
  evidence.steps.installConsent='PASS'; await record();
  await record();
  const oldExit=new Promise(resolve=>app.process().once('exit',resolve));
  handoff=true;
  await confirmation.getByRole('button',{name:'저장 완료, 설치'}).click().catch(error=>{
    if(!/Target.*closed/.test(String(error)))throw error;
  });
  await Promise.race([oldExit,pause(20000).then(()=>{if(app.process().exitCode===null)throw Error('Previous product did not exit');})]);
  evidence.steps.previousProcessExit='PASS'; await record();
  const deadline=Date.now()+240000;
  let state='',diagnostic='';
  do {
    state=await readFile(receipt,'utf8').catch(()=>'');
    diagnostic=await readFile(receipt+'.diagnostics.txt','utf8').catch(()=>'');
    if(state!==evidence.handoff?.state){evidence.handoff={state,diagnostic};await record();}
    if(state.startsWith('installed:')&&diagnostic.includes('restart=started'))break;
    if(/failed$|timeout$|rejected-hash/.test(state))break;
    await pause(1000);
  }while(Date.now()<deadline);
  evidence.handoff={state,diagnostic,actualVersion:getVersion()};
  assert.equal(state,'installed:'+B22_TARGET_VERSION);
  assert.match(diagnostic,/installerExitCode=0\b/);
  assert.match(diagnostic,/restart=started\b/);
  evidence.steps.installerVerifiedExit='PASS'; await record();
  await expect.poll(()=>appProcess().split(',').some(pid=>pid&&Number(pid)!==previousPid),{timeout:20000}).toBe(true);
  assert.equal(getVersion(),B22_TARGET_VERSION);
  evidence.steps.automaticRestartAndVersion='PASS'; await record();
  assert.deepEqual(await snapshot(),before);
  evidence.steps.syntheticFilesUnchanged='PASS'; await record();
  evidence.snapshot=before;
  await pause(4500);
  assert.ok(appProcess());
  assert.deepEqual(await snapshot(),before);
  evidence.status='PASS';
}catch(error){
  evidence.reason=String(error.message).split('\n').slice(0,7).join(' ').slice(0,550);
  process.exitCode=1;
}finally{
  await record();
  if(app&&!handoff)await Promise.race([app.close().catch(()=>{}),pause(8000)]);
  await channel.close();
  if(handoff||process.exitCode)process.exit(process.exitCode||0);
  await record();
}
