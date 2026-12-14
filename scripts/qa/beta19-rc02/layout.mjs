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
await writeFile(join(store,'desktop-surface.json'),JSON.stringify({version:2,mode:'palette',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
await writeFile(join(store,'sudari.json'),JSON.stringify({preferences:{enabled:true,hidden:false,height:160,position:null,pausedUntil:0},seen:[]}));
const result={passes:[],edges:[]};
let app;
try{
 app=await _electron.launch({executablePath:process.env.FINAL02_INSTALL_EXE,env,chromiumSandbox:true,timeout:60000});
 let pal;
 await expect.poll(async()=>{for(const p of app.windows())if(await p.getByRole('button',{name:'수다리 메뉴'}).isVisible().catch(()=>false)){pal=p;return true;}return false;},{timeout:20000}).toBe(true);
 pal.setDefaultTimeout(7000);
 result.displays=await app.evaluate(({screen})=>screen.getAllDisplays().map(({bounds,workArea,scaleFactor})=>({bounds,workArea,scaleFactor})));
 const character=pal.getByRole('button',{name:'수다리 메뉴',exact:true});
 for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
  const box=await character.boundingBox(), view=await pal.evaluate(()=>({w:innerWidth,h:innerHeight}));
  await pal.mouse.move(box.x+box.width/2,box.y+box.height/2);await pal.mouse.down();
  await pal.mouse.move(x?view.w-2:2,y?view.h-2:2,{steps:12});await pal.mouse.up();
  await character.click();const panel=pal.locator('.sudari-panel-compact');
  await expect(panel).toBeVisible();
  const b=await panel.boundingBox(),c=await character.boundingBox();
  result.edges.push({target:[x,y],character:c,panel:b,view,within:b.x>=0&&b.y>=0&&b.x+b.width<=view.w+1&&b.y+b.height<=view.h+1});
  await pal.screenshot({path:join(out,'edge-'+x+'-'+y+'.png')});
  await pal.getByRole('button',{name:'수다리 패널 닫기'}).click();
 }
 const desktop=app.windows().find(p=>p.url().endsWith('/renderer/index.html'));
 await pal.evaluate(()=>window.electronPalette.openWorkspace());
 await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.webContents.getURL().endsWith('/renderer/index.html')&&w.isVisible()))).toBe(true);
 const pid=app.process().pid;
 const hwnd=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('/renderer/index.html')).getNativeWindowHandle().readBigUInt64LE().toString());
 const os=spawnSync('powershell.exe',['-NoProfile','-Command',"$p=Get-Process -Id "+pid+";if($p.MainWindowHandle.ToInt64() -ne "+hwnd+"){throw 'Unexpected foreground window'};if(!$p.CloseMainWindow()){throw 'Window close unavailable'}"],{timeout:10000});
 if(os.status!==0)throw Error('Could not address exact native workspace window');
 await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.webContents.getURL().endsWith('/renderer/index.html')&&!w.isVisible()))).toBe(true);
 result.passes.push('Windows workspace close hides window with process alive');
}catch(e){result.error=String(e.message).split('\n')[0].slice(0,180);}
await writeFile(join(out,'LAYOUT.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));process.exit(result.error?1:0);