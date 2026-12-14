// Real installed Electron + existing validated IPC, synthetic isolated profile only.
import {_electron,expect} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {extractFile} from '@electron/asar';
const root=resolve(process.env.RC_PRIVATE,'upgrade-qa'),profile=join(root,'profile'),id=process.env.FINAL02_TEST_RUN,mode=process.env.FINAL02_PROBE_MODE,phase=process.env.FINAL02_PHASE;
const out=process.env.RC_EVIDENCE,exe=process.env.FINAL02_INSTALL_EXE;
for(const p of [profile,join(root,'appdata'),join(root,'localappdata'),join(root,'temp'),join(profile,'test-runs',id,'user-data','poc-settings')])await mkdir(p,{recursive:true});
const settings=join(profile,'test-runs',id,'user-data','poc-settings');
if(mode==='seed'){
 await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
 await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
}
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
const digest=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
const result={phase,mode,actualInstalledExecutable:true,profileIsolated:false,serverCalls:'NOT RUN',status:'FAIL'};let app;
try{
 const meta=JSON.parse(extractFile(join(resolve(exe,'..'),'resources','app.asar'),'build-meta.json').toString());
 result.sourceSha=meta.sourceSha;result.dirty=meta.dirty;
 if(meta.sourceSha!==process.env.RC_PRODUCT_SHA||meta.dirty)throw Error('Installed final source mismatch');
 app=await _electron.launch({executablePath:exe,env,args:['--proxy-server=http://127.0.0.1:9'],chromiumSandbox:true,timeout:60000});
 const page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronWork&&!!window.electronP0);
 let surface;
 {
  await expect.poll(()=>app.windows().some(win=>win.url().includes('/palette/index.html')),{timeout:20000}).toBe(true);
  surface=app.windows().find(win=>win.url().includes('/palette/index.html'));
  await expect(surface.locator('main.desktop-palette')).toBeVisible({timeout:20000});
  expect((await page.evaluate(()=>window.electronP0.desktopSurface.read())).mode).toBe('palette');
 }
 const info=await page.evaluate(()=>window.electronP0.info());
 const paths=await app.evaluate(({app})=>Object.fromEntries(['userData','appData','sessionData','temp'].map(k=>[k,app.getPath(k)])));
 for(const p of Object.values(paths)){const rel=relative(root,p);if(rel.startsWith('..')||isAbsolute(rel))throw Error('Sensitive path escaped isolated profile');}
 result.profileIsolated=true;result.version=await app.evaluate(({app})=>app.getVersion());
 result.displays=await app.evaluate(({screen})=>screen.getAllDisplays().map(({bounds,workArea,scaleFactor})=>({bounds,workArea,scaleFactor})));
 const dpapiFile=join(root,'synthetic-dpapi.bin');
 if(mode==='seed'){
  const encrypted=await app.evaluate(({safeStorage})=>safeStorage.isEncryptionAvailable()?safeStorage.encryptString('RC01 synthetic storage check').toString('base64'):null);
  if(encrypted)await writeFile(dpapiFile,Buffer.from(encrypted,'base64'));
  result.syntheticDpapi=encrypted?'encrypted':'unavailable';
 }else{
  const bytes=await readFile(dpapiFile).catch(()=>null);
  result.syntheticDpapi=bytes?await app.evaluate(({safeStorage},encoded)=>safeStorage.decryptString(Buffer.from(encoded,'base64'))==='RC01 synthetic storage check',bytes.toString('base64')):'unavailable';
 }
 if(result.version!==process.env.RC_EXPECTED_VERSION)throw Error('Installed app version mismatch');
 if(mode==='seed'){
  const seeded=await page.evaluate(async()=>{
   const ok=r=>{if(!r.ok)throw Error('Synthetic fixture rejected');return r.data;};
   const api=window.electronWork,date='2026-12-07';
   const loaded=ok(await api.events.load());ok(await api.events.save({event:{id:crypto.randomUUID(),title:'합성 업그레이드 일정',startDate:date,endDate:date,allDay:true,startTime:null,endTime:null,description:'QA 합성 설명',location:'',category:'보고'},expectedRevision:loaded.document.revision,expectedUpdatedAt:null}));
   const tasks=ok(await api.tasks.load());ok(await api.tasks.save({...tasks.document,tasks:[{id:crypto.randomUUID(),title:'합성 업그레이드 할 일',scheduledDate:date,dueDate:null,completed:false,priority:'normal',category:'보고',dday:true}]},tasks.document.revision));
   ok(await api.memo.write({version:1,text:'합성 업그레이드 메모'}));
   const finance=ok(await api.finance.load());
   ok(await api.finance.createIncome({expected:finance.identity,entry:{id:crypto.randomUUID(),sourceName:'합성 QA',incomeKind:'other',contractLabel:'검수용',taxCategory:'unknown',taxCategoryVerified:false,earnedOn:date,paidOn:null,grossKrw:1000,deductions:[],netKrw:1000,notes:'실제 금융정보 아님'}}));
   const layout=structuredClone(await window.electronP0.readSettings());if(!layout)throw Error('Settings missing');
   const clock=layout.dashboard.widgets.find(w=>w.id==='widget-clock');if(!clock)throw Error('Clock missing');
   clock.x=clock.x===1?2:1;
   await window.electronP0.writeSettings(layout);
   return true;
  });expect(seeded).toBe(true);
 }
 if(mode==='seed'){
  const written=await surface.evaluate(()=>window.electronSudari.save({enabled:true,hidden:false,height:144,position:{x:0.28,y:0.71},pausedUntil:0}));
  if(!written)throw Error('Synthetic Sudari setting could not be saved');
 }
 if(mode==='seed'){
  await page.evaluate(()=>window.electronP0.desktopSurface.setWorkspaceWidth('wide'));
  await surface.evaluate(async()=>{
   const api=window.electronPalette;
   await api.beginEdit();
   const state=await api.readSurface();
   const layout=structuredClone(state.layout);
   const school=layout.widgets.find(widget=>widget.type==='school-systems');
   if(!school)throw Error('Synthetic launcher unavailable');
   school.settings={launcherPosition:{x:.45,y:.1}};
   await api.writeLayout(layout);
   await api.finishEdit(true);
  });
 }
 const sudari=await surface.evaluate(()=>window.electronSudari.read());
 const sync=await page.evaluate(()=>window.electronWorkItems.status());
 const account=await page.evaluate(()=>window.electronWork.account.status());
 if(!sync.ok||sync.data.enabled!==false||!account.ok||account.data.status!=='signedOut')throw Error('Unexpected offline account or sync state');
 const snapshot=await page.evaluate(async()=>{
  const ok=r=>{if(!r.ok)throw Error('Read failed');return r.data;},api=window.electronWork;
  const events=ok(await api.events.load()),tasks=ok(await api.tasks.load()),memo=ok(await api.memo.read()),finance=ok(await api.finance.load()),settings=await window.electronP0.readSettings();
  return {events:events.document,tasks:tasks.document,memo,finance,widgets:settings.dashboard.widgets,appearance:settings.dashboard.appearance,dock:settings.dock};
 });
 const surfaceState=await page.evaluate(()=>window.electronP0.desktopSurface.read());
 Object.assign(snapshot,{paletteMode:surfaceState.mode,workspaceWidth:surfaceState.workspaceWidth,
  paletteProfiles:Object.fromEntries(Object.entries(surfaceState.profiles).map(([key,value])=>[key,{layout:value.layout,owned:value.ownedWidgetIds}])),sudari,syncEnabled:sync.data.enabled,accountStatus:account.data.status});
 if(mode==='seed')await writeFile(join(root,'expected-synthetic.json'),JSON.stringify(snapshot));
 else{
  const previous=JSON.parse(await readFile(join(root,'expected-synthetic.json'),'utf8'));
  result.modules={};for(const k of Object.keys(previous)){result.modules[k]=digest(snapshot[k])===digest(previous[k]);if(!result.modules[k])throw Error('Preservation mismatch: '+k);}
 }
 result.syntheticSnapshotSha256=digest(snapshot);
 await surface.screenshot({path:join(out,'installed-'+phase+'.png')});
 result.status='PASS';
}catch(e){result.errorClass=e.name;result.reason=String(e.message).split('\n')[0].slice(0,180);process.exitCode=1;}
finally{
 if(app)await app.close();
 const ps=spawnSync('powershell.exe',['-NoProfile','-Command',"$p=[IO.Path]::GetDirectoryName($env:FINAL02_INSTALL_EXE)+'\\';for($i=0;$i -lt 30;$i++){$n=@(Get-CimInstance Win32_Process|Where-Object{$_.ExecutablePath -and $_.ExecutablePath.StartsWith($p,[StringComparison]::OrdinalIgnoreCase)}).Count;if(!$n){break};Start-Sleep -Milliseconds 100};$n"],{env:process.env});
 result.residualProcesses=Number(ps.stdout?.toString().trim());if(result.residualProcesses!==0){result.status='FAIL';process.exitCode=1;}
 await writeFile(join(out,'INSTALLED-'+phase+'.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
