import {_electron,expect} from '@playwright/test';
import {readFile,writeFile,mkdir,readdir,copyFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {randomUUID,createHash} from 'node:crypto';
import {extractFile} from '@electron/asar';
import pngjs from 'pngjs';
const {PNG}=pngjs,root=process.env.RC_PRIVATE,out=process.env.RC_EVIDENCE,exe=process.env.RC_GUI_EXE,profile=join(root,'profile');
for(const p of [profile,join(root,'appdata'),join(root,'local'),join(root,'temp')])await mkdir(p,{recursive:true});
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{RUNNER_TEMP:root,APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:randomUUID(),NODE_ENV:'production'});
const result={sourceSha:'a4166ede8be4e88d396350774891778ab0877c59',controllerSha:process.env.GITHUB_SHA,scope:'Same immutable final04 package; actual presented restart only',rebuilt:false,synthetic:true};
let app,capture,done,dir;
const launch=async()=>{app=await _electron.launch({executablePath:exe,args:[],env,chromiumSandbox:true,timeout:60000});return app.firstWindow();};
const palettePage=async()=>{await expect.poll(()=>app.windows().some(p=>p.url().includes('/palette/')),{timeout:20000}).toBe(true);return app.windows().find(p=>p.url().includes('/palette/'));};
const visible=async p=>{const w=await app.browserWindow(p);await expect.poll(()=>w.evaluate(w=>({visible:w.isVisible(),opacity:w.getOpacity()})),{timeout:15000}).toEqual({visible:true,opacity:1});return w;};
try{
 const meta=JSON.parse(extractFile(join(resolve(exe,'..'),'resources','app.asar'),'build-meta.json').toString());expect(meta).toMatchObject({sourceSha:result.sourceSha,dirty:false});
 let page=await launch();const guide=page.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'});await expect(guide).toBeVisible({timeout:20000});
 for(let n=0;n<3;n++)await guide.getByRole('button',{name:'다음',exact:true}).click();await guide.getByRole('button',{name:'BOGUNON DESK 시작하기',exact:true}).click();
 let palette=await palettePage();await visible(palette);await expect(palette.locator('[data-widget-type]')).toHaveCount(4);
 await app.close();app=null;
 dir=join(out,'native-restart-presented');capture=spawn('pwsh.exe',['-NoProfile','-File','scripts/release/beta16-final04-capture.ps1','-OutputRoot',dir],{stdio:['ignore','pipe','pipe']});
 done=new Promise(resolve=>capture.once('exit',code=>resolve(code)));
 let baseline;await expect.poll(async()=>{try{baseline=PNG.sync.read(await readFile(join(dir,'frame-0000.png')));return true;}catch{return false;}},{timeout:15000}).toBe(true);
 page=await launch();palette=await palettePage();const w=await visible(palette);const bounds=await w.evaluate(w=>w.getBounds());result.window={bounds,visible:await w.evaluate(w=>w.isVisible()),opacity:await w.evaluate(w=>w.getOpacity())};
 await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().filter(w=>!w.getTitle().startsWith('BOGUNON DESK Desktop Palette')).every(w=>!w.isVisible()))).toBe(true);
 const clock=await palette.locator('[data-widget-type="clock"]').boundingBox();expect(clock).toBeTruthy();
 const presented=new Set();let last;
 await expect.poll(async()=>{
  const files=(await readdir(dir)).filter(n=>/^frame-.*\.png$/.test(n)).sort();
  for(const file of files.slice(-3)){if(presented.has(file))continue;try{
   const png=PNG.sync.read(await readFile(join(dir,file)));let changed=0,total=0;
   for(let yi=1;yi<=3;yi++)for(let xi=1;xi<=6;xi++){const x=Math.round(bounds.x+clock.x+clock.width*xi/7),y=Math.round(bounds.y+clock.y+clock.height*yi/4),i=(y*png.width+x)*4;total++;if([0,1,2].some(k=>Math.abs(png.data[i+k]-baseline.data[i+k])>30))changed++;}
   if(changed/total>.45){presented.add(file);last=file;}
  }catch{}}
  return presented.size;
 },{timeout:15000}).toBeGreaterThanOrEqual(3);
 result.presentedFrameFiles=[...presented];await writeFile(join(dir,'stop'),'stop');expect(await done).toBe(0);capture=null;
 const data=JSON.parse(await readFile(join(dir,'capture.json'),'utf8'));result.nativeBounds=data.bounds;result.frames=[];
 for(const row of data.frames){const png=PNG.sync.read(await readFile(join(dir,row.file)));let bad=0,total=0;
  for(let x=bounds.x+4;x<bounds.x+bounds.width-4;x+=4)for(let y=bounds.y+3;y<bounds.y+11;y+=3){const i=(y*png.width+x)*4;total++;const before=[...baseline.data.subarray(i,i+3)],after=[...png.data.subarray(i,i+3)];if(before.every(c=>c>245)||before.every(c=>c<12)||after.some((c,k)=>Math.abs(c-before[k])>8))bad++;}
  result.frames.push({...row,bad,total});
 }
 expect(result.frames.filter(f=>f.bad)).toEqual([]);
 await expect(palette.locator('[data-widget-type]')).toHaveCount(4);result.profileRestored=true;
 const final=join(out,'restart-native-presented.png');await copyFile(join(dir,last),final);
 const bytes=await readFile(final);console.log('FINAL04_RESTART_IMAGE='+JSON.stringify({name:'restart-native-presented.png',sha256:createHash('sha256').update(bytes).digest('hex'),base64:bytes.toString('base64')}));
 result.status='PASS';
}catch(error){result.status='FAIL';result.error=String(error.stack||error).slice(0,1800);process.exitCode=1;}
finally{
 if(app)await app.close();
 if(capture){await writeFile(join(dir,'stop'),'stop').catch(()=>{});await done;}
 const p=spawnSync('powershell.exe',['-NoProfile','-Command',"$r=[IO.Path]::GetDirectoryName($env:RC_GUI_EXE)+'\\';for($i=0;$i -lt 30;$i++){$n=@(Get-CimInstance Win32_Process|Where-Object{$_.ExecutablePath -and $_.ExecutablePath.StartsWith($r,[StringComparison]::OrdinalIgnoreCase)}).Count;if(!$n){break};Start-Sleep -Milliseconds 100};$n"],{env:process.env});
 result.residualProcesses=Number(p.stdout.toString().trim());if(result.residualProcesses!==0){result.status='FAIL';process.exitCode=1;}
 const sums=[];for(const file of await readdir(out,{recursive:true}))if(file.endsWith('.png'))sums.push(createHash('sha256').update(await readFile(join(out,file))).digest('hex')+'  '+file);
 await writeFile(join(out,'SHA256SUMS.txt'),sums.join('\n')+'\n');await writeFile(join(out,'RESTART-PRESENTED.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
