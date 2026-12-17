import {createHash,randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {promisify} from 'node:util';
import {expect,test,_electron as electron,type ElectronApplication,type Page} from '@playwright/test';

const exec=promisify(execFile);
const digest=async(path:string)=>createHash('sha256').update(await readFile(path)).digest('hex');
const launch=(root:string,mode:'off'|'on')=>electron.launch({chromiumSandbox:true,args:[resolve('build/electron-p0-app')],env:{...process.env,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:root,ELECTRON_P0_TEST_RUN:randomUUID(),ELECTRON_P0_DEV_URL:'',DESK22_C1_DOCUMENT_ENGINE:mode==='on'?'c1-local-qa':''}});
const close=async(app:ElectronApplication)=>{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});};
const finalOpen=async(page:Page,title:string)=>{const guide=page.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'});if(await guide.waitFor({state:'visible',timeout:10000}).then(()=>true,()=>false))await guide.getByRole('button',{name:'건너뛰고 바탕화면에서 시작'}).click();let palette:Page|undefined;await expect.poll(()=>{palette=page.context().pages().find(p=>p.url().includes('/palette/'));return !!palette;},{timeout:30000}).toBe(true);await palette!.locator('.palette-dock-region [data-dock-item="toolbox"]').click();await palette!.getByRole('button',{name:title+' 열기',exact:true}).click();};
const openWorkspace=async(page:Page)=>{
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.name+': '+error.message));
 await finalOpen(page,'공문작업실');
 const workspace=page.locator('main.od-workspace');
 try { await expect(workspace).toBeVisible({timeout:30_000}); }
 catch(error) { console.log('Official workspace state',await page.locator('body').innerText().then(text=>text.slice(0,800)).catch(()=>''),errors);throw error; }
 return workspace;
};

test('DESK22-C2-I actual official-document HWP/HWPX UX through Main, preload and restricted IPC',async()=>{
 test.setTimeout(600_000);const qa=process.env.ELECTRON_P0_QA_ROOT;if(!qa)throw Error('ELECTRON_P0_QA_ROOT is required');const root=join(resolve(qa),randomUUID()),resources=resolve('electron-p0/resources/document-engine');await mkdir(root,{recursive:true});
 const markdown=join(root,'합성 원고.md'),hwpx=join(root,'한글 공백 원본.hwpx'),hwp=join(root,'한글 공백 원본.hwp'),output=join(root,'검토 저장 사본.hwpx');await writeFile(markdown,'# 합성 보건 공문\n\n가상초등학교 합성 본문\n\n| 항목 | 값 |\n|---|---|\n| 대상 | 가상 학생 |');
 const engineEnv={ELECTRON_RUN_AS_NODE:'1',GENOFFICE_AUDIT_LOG:'off',GENOFFICE_RHWP_WASM:join(resources,'wasm/rhwp_bg.wasm'),GENOFFICE_HWP5_WASM_PATH:join(resources,'wasm/hwp5_bg.wasm')};
 await exec(process.execPath,[join(resources,'cli/genoffice.cjs'),'convert',markdown,'--to','hwpx','--out',hwpx,'--json'],{env:engineEnv});await exec(process.execPath,[join(resources,'cli/genoffice.cjs'),'convert',markdown,'--to','hwp','--out',hwp,'--json'],{env:engineEnv});const originalHwpx=await digest(hwpx),originalHwp=await digest(hwp);
 let app=await launch(root,'off');try{const page=await app.firstWindow(),workspace=await openWorkspace(page);await expect(workspace.getByRole('button',{name:'HWP/HWPX 안전하게 가져오기'})).toBeDisabled();await expect(workspace.getByText(/기존 ODT 기능은 계속 사용할 수 있습니다/)).toBeVisible();await workspace.getByRole('button',{name:'기본 초안 만들기'}).click();await expect(workspace.getByRole('button',{name:'ODT 새 파일 저장'})).toBeEnabled();}finally{await close(app);}
 const manifest=join(resources,'manifest.json'), backup=join(resources,'manifest.qa-backup');
 const verifyUnavailable=async()=>{
  const unavailable=await launch(root,'on');
  try{
   const workspace=await openWorkspace(await unavailable.firstWindow());
   await expect(workspace.getByText(/한글 문서 기능은 현재 비활성/)).toBeVisible();
   await expect(workspace.getByRole('button',{name:'PDF\/HWPX\/ODT 가져오기'})).toBeEnabled();
  }finally{await close(unavailable);}
 };
 await rename(manifest,backup);
 try {
  await verifyUnavailable();
  await writeFile(manifest,'{}',{flag:'wx'});
  await verifyUnavailable();
 }finally{
  await rm(manifest,{force:true});
  await rename(backup,manifest);
 }
 app=await launch(root,'on');try{const page=await app.firstWindow(),workspace=await openWorkspace(page);const importButton=workspace.getByRole('button',{name:'HWP/HWPX 안전하게 가져오기'});await expect(importButton).toBeEnabled();
  const draftBody=workspace.locator('.od-paper textarea:not([readonly])');await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},hwp);await importButton.click();await expect(workspace.getByLabel('받은 공문 원문')).toHaveValue(/가상초등학교/,{timeout:35_000});await expect(draftBody).toHaveCount(0);await expect(importButton).toBeFocused();
  await workspace.getByRole('button',{name:'가져온 원문으로 편집'}).click();const confirmation=page.getByRole('dialog',{name:'가져온 공문 적용'});await expect(confirmation).toBeVisible();await confirmation.getByRole('button',{name:'원고에 적용'}).click();await expect(workspace.getByRole('button',{name:'신규 공문 작성'})).toHaveAttribute('aria-pressed','true');await expect(draftBody).toHaveValue(/가상초등학교/,{timeout:35_000});
  await app.evaluate(({dialog},path)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:path});},output);const saveButton=workspace.getByRole('button',{name:'HWPX 새 사본 저장'});await saveButton.click();await expect(workspace.getByText('HWPX 사본 저장 완료 · 검토 저장 사본.hwpx')).toBeVisible({timeout:60_000});await expect(saveButton).toBeFocused();expect(await digest(hwp)).toBe(originalHwp);
  await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},hwpx);await importButton.click();await expect(workspace.getByLabel('받은 공문 원문')).toHaveValue(/가상초등학교/,{timeout:35_000});expect(await digest(hwpx)).toBe(originalHwpx);expect(await digest(output)).not.toBe(originalHwpx);
  const existing=join(root,'기존 결과.hwpx');await writeFile(existing,'preserve');await app.evaluate(({dialog},path)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:path});},existing);await workspace.getByRole('button',{name:'신규 공문 작성'}).click();await saveButton.click();await expect(workspace.getByText(/기존 파일|이미 존재|덮어쓸 수/)).toBeVisible();expect(await readFile(existing,'utf8')).toBe('preserve');
  for(const [index,view]of app.windows().entries()){try{await view.screenshot({path:resolve('evidence/final-gui/official-document-c2-'+index+'.png')});}catch{}}await mkdir(resolve('evidence/c2'),{recursive:true});await writeFile(resolve('evidence/c2/official-document-c2.json'),`${JSON.stringify({status:'PASS',syntheticOnly:true,viaActualUi:true,viaMain:true,viaPreload:true,viaRestrictedIpc:true,flagOff:true,unavailableIsolated:true,hwpRead:true,hwpxRead:true,reviewBeforeApply:true,explicitApply:true,hwpxCopySave:true,noClobber:true,focusRestored:true,originals:{hwp:originalHwp,hwpx:originalHwpx},outputSha256:await digest(output),manifestSha256:await digest(join(resources,'manifest.json')),cliSha256:await digest(join(resources,'cli/genoffice.cjs'))},null,2)}\n`);
 }finally{await close(app);await rm(root,{recursive:true,force:true,maxRetries:20,retryDelay:100});}
});
