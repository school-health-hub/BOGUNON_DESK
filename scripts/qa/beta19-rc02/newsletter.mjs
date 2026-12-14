import {_electron,expect} from '@playwright/test';
import {PDFDocument} from 'pdf-lib';
import {PNG} from 'pngjs';
import {mkdir,writeFile,readFile,readdir} from 'node:fs/promises';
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
const mode=process.argv[2]??'newsletter';
const result={mode,passes:[]},digest=b=>createHash('sha256').update(b).digest('hex');
const record=()=>writeFile(join(out,'GUI.json'),JSON.stringify(result,null,2));
let app;
try{
 app=await _electron.launch({executablePath:process.env.FINAL02_INSTALL_EXE,chromiumSandbox:true,env,timeout:45000});
 const p=await app.firstWindow();p.setDefaultTimeout(10000);const btn=name=>p.getByRole('button',{name,exact:true});
 await btn('나중에 설정').click();await p.locator('button[data-dock-item="toolbox"]').click();await btn('보건소식지 제작소').click();
 await btn('템플릿에서 직접 편집').click();
 const scene=mode==='scene'?await import('../auto-qa/scene.mjs'):null;
 const fixture=scene?await scene.createSceneFixture(root):resolve('electron-p0/tests/fixtures/newsletter-b-synthetic.json'),original=digest(await readFile(fixture));
 await p.getByLabel('원고·디자인 작업 파일 열기').setInputFiles(fixture);
 await expect(btn('작업 파일 저장')).toBeEnabled({timeout:20000});
 const scenes=()=>p.locator('[data-scene-hash]').evaluateAll(es=>es.map(e=>e.dataset.sceneHash));
 await p.locator('summary').filter({hasText:'이 PC 프로젝트·저장 이력'}).click();
 await btn('프로젝트 내부 저장').click();
 await expect(p.getByText('프로젝트를 저장했습니다 · 저장 단계 1')).toBeVisible();
 const archive=join(store,'..','work-data','newsletter-projects');
 async function inventory(dir){
  const list=[];
  for(const entry of await readdir(dir,{withFileTypes:true})){
   const path=join(dir,entry.name);
   if(entry.isDirectory())list.push(...await inventory(path));else list.push([path.slice(archive.length),digest(await readFile(path))]);
  }
  return list.sort((a,b)=>a[0].localeCompare(b[0]));
 }
 const projectBefore=await inventory(archive);
 await p.locator('[data-scene-hash]').first().waitFor({timeout:4000}).catch(()=>{});
 const renderedBefore=scene?await scene.captureScene(p,root,out,'scene-before'):null;
 const before=await scenes();result.passes.push('existing synthetic project opened');
 await btn('AI 완성 이미지로 제작').click();await btn('새 이미지 프로젝트').click();
 let firstHash;
 for(let i=1;i<=2;i++){
  const png=new PNG({width:141,height:200});png.data.fill(i===1?255:192);const bytes=PNG.sync.write(png);if(i===1)firstHash=digest(bytes);
  await p.getByLabel('완성 이미지 PNG 선택').setInputFiles({name:'synthetic-'+i+'.png',mimeType:'image/png',buffer:bytes});
  await p.locator('.finished-mapping input[type=checkbox]').check();await btn('확인한 페이지 등록·저장').click();
  await expect(p.locator('.finished-review header')).toContainText('버전 '+i);
 }
 result.passes.push('GUI import v1/v2');
 await p.getByLabel('비교할 이전 버전').selectOption('1');await btn('이전 버전을 새 버전으로 복원').click();
 await expect(p.locator('.finished-review header')).toContainText('버전 3');await expect(p.locator('.finished-technical code')).toHaveText(firstHash);
 const confirm=app.waitForEvent('window');await btn('현재 페이지 승인').click();await (await confirm).getByRole('button',{name:'현재 버전 승인'}).click();
 await expect(btn('현재 버전 승인됨')).toBeVisible();result.passes.push('GUI restore original bytes, approval');
 await p.screenshot({path:join(out,'restored-approved.png')});
 await btn('템플릿에서 직접 편집').click();await expect(btn('작업 파일 저장')).toBeEnabled();
 if(scene){const renderedAfter=await scene.captureScene(p,root,out,'scene-after');result.rendered={before:renderedBefore,after:renderedAfter};expect(renderedAfter).toEqual(renderedBefore);result.passes.push('Image-backed GUI Scene RGBA and geometry preserved');}
 const after=await scenes();if(digest(await readFile(fixture))!==original)throw Error('Original JSON changed');
 expect(projectBefore.length).toBeGreaterThan(0);expect(await inventory(archive)).toEqual(projectBefore);result.passes.push('saved template project including design files byte-identical');result.originalSha256=original;result.sceneCount=before.length;
 if(before.length&&JSON.stringify(before)===JSON.stringify(after))result.passes.push('Scene hashes preserved');
 await btn('AI 완성 이미지로 제작').click();
 for(const format of (scene?[]:['PNG','PDF'].includes(mode)?[mode]:['PNG','PDF'])){
  const file=join(out,'rc02.'+format.toLowerCase());
  await btn('A4 '+format+' 출력').click();
  const dialog=spawnSync('powershell.exe',['-NoProfile','-File','scripts/qa/beta19-rc02/save-dialog.ps1',String(await app.evaluate(()=>process.pid)),file],{timeout:25000});
  if(dialog.status!==0){result.productFeedback=(await p.locator('.finished-feedback').innerText()).slice(0,240);result.nativeDialogStatus=dialog.status;result.nativeDiagnostic=String(dialog.stdout).slice(-250);result.nativeErrorClass=String(dialog.stderr).match(/(?:PSSecurityException|UnauthorizedAccessException|Owned Save dialog unavailable|MethodInvocationException|FileNotFoundException|ParameterBindingException|ElementNotAvailableException)/)?.[0]??'unidentified';throw Error('Native save dialog unavailable: '+format);}
  result.dialog={status:dialog.status,diagnostic:String(dialog.stdout).slice(-240)};
  try {await expect.poll(async()=>!!(await readFile(file).catch(()=>null)),{timeout:15000}).toBe(true);}
  catch {result.feedback=await p.locator('.finished-feedback').allTextContents();result.evidenceFiles=await readdir(out);throw Error('Native submission did not produce requested path');}
  const bytes=await readFile(file);
  if(format==='PNG')expect(digest(bytes)).toBe(firstHash);else expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
  result.passes.push('GUI '+format+' export');result[format]=digest(bytes);
 }
}catch(e){result.error=String(e.message).split('\n')[0].slice(0,220);}
await record();console.log(JSON.stringify(result));process.exit(result.error?1:0);
