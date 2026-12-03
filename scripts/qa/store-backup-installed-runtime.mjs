import {_electron,chromium} from '@playwright/test';
import {join} from 'node:path';import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';import {createHash,randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const [exe,root,out,phase,source]=process.argv.slice(2);
const backup=join(root,'external','data.bogbackup'),damaged=join(root,'external','damaged.bogbackup');
const secret=phase==='export'?randomBytes(24).toString('base64url'):await readFile(join(root,'synthetic-password.txt'),'utf8');
if(phase==='export'){await mkdir(join(root,'external'),{recursive:true});await writeFile(join(root,'synthetic-password.txt'),secret,{flag:'wx',mode:0o600});}
const result={phase,status:'FAIL',sourceSha:source,scope:'ACTUAL INSTALLED WINDOWS MSIX UI + ENCRYPTED FILE I/O',nativePicker:'NOT RUN',realAuth:'NOT RUN'};
const id='b927e50e-0823-4d53-9cb5-80e54f674e2f';
const draft={id,title:'SYNTHETIC STORE BACKUP QA',startDate:'2026-12-03',endDate:'2026-12-03',startTime:'09:00',endTime:'10:00',allDay:false,description:'Synthetic private description',location:'QA only',category:'행사'};
let app,browser;
async function picker(title,path){
 const helper=join(root,'picker-'+phase+'-'+Date.now()+'.ps1');await writeFile(helper,'\uFEFF'+await readFile('scripts/qa/store-backup-picker.ps1','utf8'),{flag:'wx'});
 return new Promise((resolve,reject)=>{
  const pickerEnv={};for(const k of ['PATH','SystemRoot','WINDIR','USERPROFILE','TEMP','TMP'])if(process.env[k])pickerEnv[k]=process.env[k];
  const child=spawn('powershell.exe',['-NoProfile','-File',helper,'-Title',title,'-FilePath',path],{env:pickerEnv,windowsHide:true,stdio:['ignore','pipe','pipe']});let output='',errors='';
  child.stdout.on('data',b=>{output+=b});child.stderr.on('data',b=>{errors+=b});child.once('error',reject);child.once('exit',code=>code===0?resolve(output):reject(Error('NATIVE_PICKER_FAILED '+code+' '+errors.replace(/[A-Z]:\\\\[^\\n]+/gi,'[QA_PATH]').slice(0,500))));
 });
}
async function waitFor(action,ms=30000){const until=Date.now()+ms;let last;while(Date.now()<until){try{return await action()}catch(e){last=e;await new Promise(r=>setTimeout(r,250));}}throw last??Error('Timeout');}
async function mainEval(expression){
 const list=await (await fetch('http://127.0.0.1:39001/json/list')).json();const url=list[0].webSocketDebuggerUrl;
 return new Promise((resolve,reject)=>{const socket=new WebSocket(url);const timer=setTimeout(()=>{socket.close();reject(Error('Inspector response timeout'))},10000);
 socket.addEventListener('open',()=>socket.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}})));
 socket.addEventListener('message',event=>{const m=JSON.parse(event.data);if(m.id!==1)return;clearTimeout(timer);socket.close();if(m.result?.exceptionDetails)reject(Error('Inspector evaluation failed'));else resolve(m.result?.result?.value);});
 socket.addEventListener('error',()=>{clearTimeout(timer);reject(Error('Inspector unavailable'))});
 });
}
const electronExpr="process.getBuiltinModule('module').createRequire(process.resourcesPath+'/app.asar/package.json')('electron')";
async function showBackup(page,send){
 await page.waitForSelector('.app-shell',{state:'attached',timeout:30000});
 const skip=page.getByRole('button',{name:'건너뛰고 업무 창 열기',exact:true});if(await skip.isVisible().catch(()=>false))await skip.click();
 await send();
 await page.getByRole('button',{name:'데이터 백업·복원',exact:true}).click({timeout:20000});
 await page.getByRole('heading',{name:'Store 데이터 백업·복원'}).waitFor();
}
try{
 const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS','APPDATA','LOCALAPPDATA'])if(process.env[k])env[k]=process.env[k];
 await mkdir(join(root,'temp'),{recursive:true});
 app=await _electron.launch({executablePath:exe,chromiumSandbox:true,args:['--inspect=127.0.0.1:39001','--remote-debugging-port=39002'],env:{...env,NODE_ENV:'production',ELECTRON_P0_DEV_URL:'',TEMP:join(root,'temp'),TMP:join(root,'temp')},timeout:60000});
 let page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronWork?.storeBackup);
 const identity=await app.evaluate(({app})=>({packageIdentity:process.windowsStore===true,userData:app.getPath('userData')}));
 assert(identity.packageIdentity&&identity.userData.endsWith('-STORE'));Object.assign(result,identity);
 assert.equal((await page.evaluate(()=>window.electronP0.info())).sourceSha,source);
 const original=await page.evaluate(async({draft,phase})=>{
  const r=await window.electronWork.events.load();if(!r.ok)throw Error('load');
  if(phase==='export'){assertEmpty(r.data.document.events);const saved=await window.electronWork.events.save({event:draft,expectedRevision:r.data.document.revision,expectedUpdatedAt:null});if(!saved.ok)throw Error('save');return saved.data.document;}
  assertEmpty(r.data.document.events);return r.data.document;
  function assertEmpty(items){if(items.length)throw Error('Fresh MSIX must have no existing synthetic events');}
 },{draft,phase});
 await showBackup(page,()=>app.evaluate(({BrowserWindow})=>{for(const w of BrowserWindow.getAllWindows()){w.show();w.webContents.send('p0:open-settings',false);}}));
 if(phase==='export'){
  await page.getByLabel('백업 암호',{exact:true}).fill(secret);await page.getByLabel('내보내기 암호 확인',{exact:true}).fill(secret);
  const selection=picker('Store 암호화 백업 내보내기',backup);
  await page.getByRole('button',{name:'암호화 백업 내보내기',exact:true}).click();await selection;result.nativePicker='PASS: actual save dialog';
  await page.getByRole('status').filter({hasText:'암호화 백업 파일을 저장했습니다.'}).waitFor({timeout:30000});
  const encrypted=await readFile(backup);assert(encrypted.subarray(0,6).toString()==='BDSB01');assert(!encrypted.includes(Buffer.from(draft.title)));assert(!encrypted.includes(Buffer.from(secret)));
  result.backupSha256=createHash('sha256').update(encrypted).digest('hex');result.backupBytes=encrypted.length;result.plaintextAbsent=true;
  await writeFile(join(root,'expected-event.json'),JSON.stringify(original.events.find(e=>e.id===id)),{flag:'wx'});
  const bad=Buffer.from(encrypted);bad[bad.length-1]^=1;await writeFile(damaged,bad,{flag:'wx'});
  await page.screenshot({path:join(out,'backup-export.png')});
  const closed=app.waitForEvent('close',{timeout:20000});await app.evaluate(({app})=>app.quit()).catch(()=>{});await closed;app=null;result.normalExit=true;
 }else{
  await page.getByLabel('백업 암호',{exact:true}).fill(secret);
  const selection=picker('Store 암호화 백업 선택',backup);
  await page.getByRole('button',{name:'백업 파일 선택·검사',exact:true}).click();await selection;result.nativePicker='PASS: actual open dialog';
  await page.getByLabel('복원할 모듈').selectOption('events');
  await page.screenshot({path:join(out,'backup-review.png')});
  const confirmation=app.waitForEvent('window',{timeout:15000});
  await page.getByRole('button',{name:'변경 범위 확인 후 복원',exact:true}).click();
  const confirm=await confirmation;await confirm.getByRole('button',{name:'복원하고 재시작',exact:true}).waitFor();await confirm.screenshot({path:join(out,'backup-confirm.png')});
  const closed=app.waitForEvent('close',{timeout:30000});
  await confirm.getByRole('button',{name:'복원하고 재시작',exact:true}).click();await closed;app=null;
  result.approvedRestoreClosedApp=true;
  browser=await waitFor(()=>chromium.connectOverCDP('http://127.0.0.1:39002'),45000);
  page=await waitFor(async()=>{for(const p of browser.contexts().flatMap(c=>c.pages())){if(await p.evaluate(()=>!!window.electronWork?.storeBackup).catch(()=>false))return p;}throw Error('Relaunched workspace unavailable');});
  result.automaticRelaunch=true;
  const restored=await page.evaluate(async()=>{const r=await window.electronWork.events.load();if(!r.ok)throw Error('load');return r.data.document;});
  const expected=JSON.parse(await readFile(join(root,'expected-event.json'),'utf8'));assert.deepEqual(restored.events.find(e=>e.id===id),expected);result.eventValuesMatch=true;
  await showBackup(page,()=>mainEval("(()=>{const e="+electronExpr+";for(const w of e.BrowserWindow.getAllWindows()){w.show();w.webContents.send('p0:open-settings',false);}return true;})()"));
  await page.getByLabel('백업 암호',{exact:true}).fill(secret);
  const badSelection=picker('Store 암호화 백업 선택',damaged);
  await page.getByRole('button',{name:'백업 파일 선택·검사',exact:true}).click();await badSelection;
  await page.getByRole('status').filter({hasText:'기존 데이터는 변경하지 않았습니다.'}).waitFor({timeout:20000});
  const after=await page.evaluate(async()=>{const r=await window.electronWork.events.load();if(!r.ok)throw Error('load');return r.data.document;});assert.deepEqual(after,restored);result.corruptRejectedAndDataUnchanged=true;
  await page.screenshot({path:join(out,'backup-corrupt-rejected.png')});
  await mainEval("(()=>{const a="+electronExpr+".app;setTimeout(()=>a.quit(),100);return true;})()");
  await waitFor(async()=>{try{await fetch('http://127.0.0.1:39002/json/version')}catch{return true}throw Error('App still running')},20000);
  result.normalExit=true;await browser.close().catch(()=>{});browser=null;
 }
 result.status='PASS';
}catch(e){result.reason=String(e.message).slice(0,300);if(app){for(const p of app.windows()){if(await p.evaluate(()=>!!window.electronWork?.storeBackup).catch(()=>false)){await p.screenshot({path:join(out,'failure-'+phase+'.png')}).catch(()=>{});result.visibleCopy=(await p.locator('body').innerText().catch(()=>'' )).slice(0,500);break;}}}}
finally{
 if(app)await app.close().catch(()=>{});
 if(browser){await mainEval("(()=>{const a="+electronExpr+".app;setTimeout(()=>a.quit(),100);return true;})()").catch(()=>{});await browser.close().catch(()=>{});}
 await writeFile(join(out,'BACKUP-'+phase+'.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
if(result.status!=='PASS')process.exitCode=1;
