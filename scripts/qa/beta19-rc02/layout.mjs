import {_electron,expect} from '@playwright/test';
import {PDFDocument} from 'pdf-lib';
import {PNG} from 'pngjs';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
const root=join(process.env.RC_PRIVATE,'newsletter-ui'),out=process.env.RC_EVIDENCE,id=randomUUID(),profile=join(root,'profile');
const store=join(profile,'test-runs',id,'user-data','poc-settings');
const env={};
for(const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[key])env[key]=process.env[key];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,NODE_ENV:'production'});
for(const p of [store,env.APPDATA,env.LOCALAPPDATA,env.TEMP])await mkdir(p,{recursive:true});
await writeFile(join(store,'onboarding.json'),'{"version":1,"completed":true}');
await writeFile(join(store,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
await writeFile(join(store,'sudari.json'),JSON.stringify({preferences:{enabled:true,hidden:false,height:160,position:null,pausedUntil:0},seen:[]}));
await writeFile(join(store,'desktop.json'),JSON.stringify({version:1,closeBehavior:'tray',maximized:false}));
const result={passes:[],edges:[]};
let app;
try{
 app=await _electron.launch({executablePath:process.env.FINAL02_INSTALL_EXE,env,chromiumSandbox:true,timeout:60000});
 const p=await app.firstWindow();await expect(p.locator('.app-shell')).toBeVisible({timeout:20000});
 const win=await app.browserWindow(p);
 const pid=await app.evaluate(()=>process.pid),hwnd=await win.evaluate(w=>w.getNativeWindowHandle().readBigUInt64LE().toString());
 result.visibleBefore=await win.evaluate(w=>w.isVisible());
 if(!result.visibleBefore)throw Error('Native workspace initially hidden');
 const command='Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes; $element=[Windows.Automation.AutomationElement]::FromHandle([IntPtr]::new([long]'+hwnd+')); if($element.Current.ProcessId -ne '+pid+'){throw "Unexpected window owner"}; $element.GetCurrentPattern([Windows.Automation.WindowPattern]::Pattern).Close()';
 const os=spawnSync('powershell.exe',['-NoProfile','-Command',command],{timeout:12000});
 if(os.status!==0){
  result.osWindowClose='unavailable';
  result.uiaClass=String(os.stderr).match(/(?:UnauthorizedAccessException|MethodInvocationException|InvalidOperationException|ElementNotAvailableException|Unexpected window owner)/)?.[0]??'unidentified';
  await win.evaluate(w=>w.close());
  result.closeMethod='BrowserWindow.close on exact visible workspace';
 }else{result.closeMethod='Windows UI Automation Close';}
 await expect.poll(()=>win.evaluate(w=>w.isVisible())).toBe(false);
 result.passes.push('workspace close hides window with process alive');
}catch(e){result.error=String(e.message).split('\n')[0].slice(0,180);}
await writeFile(join(out,'LAYOUT.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));process.exit(result.error?1:0);