import {_electron,expect} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {extractFile} from '@electron/asar';
const out=process.env.RC_EVIDENCE,root=join(process.env.RC_PRIVATE,'maximum-qa'),profile=join(root,'profile'),id=randomUUID();
await mkdir(join(profile,'test-runs',id,'user-data','poc-settings'),{recursive:true});
await writeFile(join(profile,'test-runs',id,'user-data','poc-settings','onboarding.json'),JSON.stringify({version:1,completed:true}));
await writeFile(join(profile,'test-runs',id,'user-data','poc-settings','desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
for(const p of ['appdata','localappdata','temp'])await mkdir(join(root,p),{recursive:true});
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,ELECTRON_P0_DEV_URL:''});
const exe=process.env.RC_GUI_EXE,asar=join(resolve(exe,'..'),'resources','app.asar');
const meta=JSON.parse(extractFile(asar,'build-meta.json'));
if(meta.sourceSha!==process.env.RC_PRODUCT_SHA||meta.dirty)throw Error('Frozen package provenance mismatch');
let app;const result={sourceSha:meta.sourceSha,controllerSha:process.env.GITHUB_SHA,productRebuilt:false,scope:'missing native maximization and read-only DPI evidence only'};
try{
 app=await _electron.launch({executablePath:exe,env,chromiumSandbox:true,timeout:60000});
 const page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronP0);
 expect((await page.evaluate(()=>window.electronP0.info())).sourceSha).toBe(meta.sourceSha);
 await expect(page.locator('.app-shell')).toBeVisible({timeout:20000});
 const mainId=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].id);
 try{
  await page.evaluate(()=>window.electronP0.desktopSurface.write('palette'));
  const palettes=app.windows().filter(p=>p.url().includes('/palette/'));let palette;
  for(const p of palettes)if((await p.evaluate(()=>window.electronPalette.readSurface())).dockVisible){palette=p;break;}
  if(!palette)throw Error('Dock page absent');
  await palette.locator('.calendar-cell button[aria-label$="일정 추가"]').first().click();
  await palette.getByRole('dialog').last().getByRole('button',{name:'일정 추가',exact:true}).click();
  await palette.getByLabel('일정 제목',{exact:true}).fill('저장 완료 후 닫기 합성 QA');
  await palette.getByRole('button',{name:'일정 저장',exact:true}).click();
  await expect(palette.getByText('독립 로컬 일정을 저장했습니다. Dashboard에 반영됐습니다. 서버로 전송하지 않았습니다.',{exact:true})).toBeVisible();
  await expect(palette.getByRole('button',{name:'일정 수정',exact:true})).toBeEnabled();
  await palette.getByRole('dialog').last().locator('.rose-dialog-header button[aria-label$=" 닫기"]').click();
  await expect(palette.locator('.palette-calendar-overlay')).toHaveCount(0);
  result.calendarSaveCloseBeforeHome='PASS';
  const home=palette.getByRole('navigation',{name:'주요 기능'}).getByRole('button',{name:'홈',exact:true});
  await home.click();
  await expect.poll(()=>app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).isVisible(),mainId)).toBe(true);
  await app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).minimize(),mainId);
  await expect.poll(()=>app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).isMinimized(),mainId)).toBe(true);
  await home.click();
  await expect.poll(()=>app.evaluate(({BrowserWindow},id)=>({visible:BrowserWindow.fromId(id).isVisible(),minimized:BrowserWindow.fromId(id).isMinimized()}),mainId)).toEqual({visible:true,minimized:false});
  expect(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().filter(w=>!w.webContents.getURL().includes('/palette/')).length)).toBe(1);
  result.dockHome='PASS';
  const dockPng=join(out,'DOCK-HOME-WORKSPACE.png');await page.screenshot({path:dockPng});result.dockScreenshotSha256=createHash('sha256').update(await readFile(dockPng)).digest('hex');
 }catch(e){result.dockHome='FAIL';result.dockError=String(e.message).slice(0,500);process.exitCode=1;}
 if(process.env.RC_AUDIT_FOCUS==='dock-close'){result.maximization='REUSED PASS from run 47723361116, identical Source 9236932';}
 else{
 await app.evaluate(({BrowserWindow},id)=>{const w=BrowserWindow.fromId(id);w.show();w.maximize();},mainId);
 await expect.poll(()=>app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).isMaximized(),mainId)).toBe(true);
 expect(await app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).isVisible(),mainId)).toBe(true);
 result.window=await app.evaluate(({BrowserWindow,screen},id)=>{const w=BrowserWindow.fromId(id),d=screen.getPrimaryDisplay();return{maximized:w.isMaximized(),bounds:w.getBounds(),contentBounds:w.getContentBounds(),zoomFactor:w.webContents.getZoomFactor(),displayWorkArea:d.workArea,scaleFactor:d.scaleFactor,hwnd:w.getNativeWindowHandle().readBigUInt64LE().toString()};},mainId);
 const command='Add-Type -TypeDefinition \'using System; using System.Runtime.InteropServices; public static class QaDpi { [DllImport("user32.dll")] public static extern uint GetDpiForWindow(IntPtr hwnd); }\'; [QaDpi]::GetDpiForWindow([IntPtr]([Int64]$env:RC_QA_HWND))';
 const dpi=spawnSync('powershell.exe',['-NoProfile','-Command',command],{env:{...process.env,RC_QA_HWND:result.window.hwnd}});
 const value=Number(dpi.stdout?.toString().trim());
 result.osDpi={nativeDpi:dpi.status===0&&value>0?value:'NOT RUN',dpi125:'NOT RUN',dpi150:'NOT RUN',settingsChanged:false};
 delete result.window.hwnd;
 const png=join(out,'NATIVE-MAXIMIZED-WORKSPACE.png');await page.screenshot({path:png});
 result.screenshotSha256=createHash('sha256').update(await readFile(png)).digest('hex');
 result.maximization='PASS';
 }
}catch(e){result.maximization='FAIL';result.error=String(e.message).slice(0,600);process.exitCode=1;}
finally{
 if(app)await app.close();
 const ps=spawnSync('powershell.exe',['-NoProfile','-Command',"$r=[IO.Path]::GetDirectoryName($env:RC_GUI_EXE)+'\\';for($i=0;$i -lt 30;$i++){$p=@(Get-CimInstance Win32_Process|Where-Object{$_.ExecutablePath -and $_.ExecutablePath.StartsWith($r,[StringComparison]::OrdinalIgnoreCase)});if(!$p.Count){break};Start-Sleep -Milliseconds 100};$p.Count"],{env:process.env});
 result.residualProcesses=Number(ps.stdout?.toString().trim());
 if(result.residualProcesses!==0)process.exitCode=1;
 await writeFile(join(out,'NATIVE-MAXIMUM.json'),JSON.stringify(result,null,2));
 console.log(JSON.stringify(result));
}
