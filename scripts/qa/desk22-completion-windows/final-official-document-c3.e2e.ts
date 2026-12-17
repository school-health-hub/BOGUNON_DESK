import {createHash,randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {promisify} from 'node:util';
import {expect,test,_electron as electron,type ElectronApplication,type Page} from '@playwright/test';

const exec=promisify(execFile),digest=async(path:string)=>createHash('sha256').update(await readFile(path)).digest('hex');
const launch=(root:string)=>electron.launch({chromiumSandbox:true,args:[resolve('build/electron-p0-app')],env:{...process.env,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:root,ELECTRON_P0_TEST_RUN:randomUUID(),ELECTRON_P0_DEV_URL:'',DESK22_C1_DOCUMENT_ENGINE:'c1-local-qa'}});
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

test('DESK22-C3-I structured review, keyboard apply and running cancellation through actual Electron',async()=>{
 test.setTimeout(600_000);const qa=process.env.ELECTRON_P0_QA_ROOT;if(!qa)throw Error('ELECTRON_P0_QA_ROOT is required');const root=join(resolve(qa),randomUUID()),resources=resolve('electron-p0/resources/document-engine');await mkdir(root,{recursive:true});
 const markdown=join(root,'표 검토 원본.md'),hwpx=join(root,'표 검토 원본.hwpx'),longMarkdown=join(root,'장시간 취소 합성.md'),longHwpx=join(root,'장시간 취소 합성.hwpx'),output=join(root,'키보드 검토 사본.hwpx');
 await writeFile(markdown,'# 합성 보건 공문\n\n가상초등학교 합성 본문\n\n| 항목 | 값 | 비고 |\n|---|---|---|\n| 학교 | 가상초 | |\n| 인원 | 12 | 한글·숫자 #1 |');
 await writeFile(longMarkdown,['# 장시간 취소 합성',...Array.from({length:15_000},(_,index)=>`| ${index} | 가상 값 ${index} |`)].join('\n'));
 const engineEnv={ELECTRON_RUN_AS_NODE:'1',GENOFFICE_AUDIT_LOG:'off',GENOFFICE_RHWP_WASM:join(resources,'wasm/rhwp_bg.wasm'),GENOFFICE_HWP5_WASM_PATH:join(resources,'wasm/hwp5_bg.wasm')};
 await exec(process.execPath,[join(resources,'cli/genoffice.cjs'),'convert',markdown,'--to','hwpx','--out',hwpx,'--json'],{env:engineEnv});await exec(process.execPath,[join(resources,'cli/genoffice.cjs'),'convert',longMarkdown,'--to','hwpx','--out',longHwpx,'--json'],{env:engineEnv,maxBuffer:2*1024*1024});const original=await digest(hwpx),longOriginal=await digest(longHwpx);
 const app=await launch(root);try{const page=await app.firstWindow(),workspace=await openWorkspace(page),importButton=workspace.getByRole('button',{name:'HWP/HWPX 안전하게 가져오기'});await expect(importButton).toBeEnabled();
  await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},hwpx);await importButton.click();const tableRegion=workspace.getByRole('region',{name:/추출 표 1/});await expect(tableRegion).toBeVisible({timeout:60_000});await expect(tableRegion.getByRole('columnheader',{name:'항목'})).toBeVisible();await expect(tableRegion.getByText('엔진 미제공')).toBeVisible();await expect(workspace.getByLabel('표 구조 보존 한계')).toContainText('복원하거나 추정하지 않습니다');
  const apply=workspace.getByRole('button',{name:'가져온 원문으로 편집'});await apply.focus();await page.keyboard.press('Enter');const confirmation=page.getByRole('dialog',{name:'가져온 공문 적용'});await expect(confirmation.getByRole('button',{name:'취소'})).toBeFocused();await page.keyboard.press('Tab');await expect(confirmation.getByRole('button',{name:'원고에 적용'})).toBeFocused();await page.keyboard.press('Enter');const draftBody=workspace.getByRole('textbox',{name:'본문',exact:true});await expect(draftBody).toBeFocused();await expect(draftBody).toHaveValue(/가상초등학교/);
  await app.evaluate(({dialog},path)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:path});},output);await workspace.getByRole('button',{name:'HWPX 새 사본 저장'}).click();await expect(workspace.getByText('HWPX 사본 저장 완료 · 키보드 검토 사본.hwpx')).toBeVisible({timeout:60_000});expect(await digest(hwpx)).toBe(original);
  const beforeCancel=await draftBody.inputValue();await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},longHwpx);await importButton.click();const cancel=workspace.getByRole('button',{name:'한글 문서 처리 취소'});await expect(cancel).toBeVisible({timeout:10_000});await cancel.click();await expect(workspace.getByText(/취소했습니다/)).toBeVisible();await expect(draftBody).toHaveValue(beforeCancel);expect(await digest(longHwpx)).toBe(longOriginal);
  for(const [index,view]of app.windows().entries()){try{await view.screenshot({path:resolve('evidence/final-gui/official-document-c3-'+index+'.png')});}catch{}}await mkdir(resolve('evidence/c3'),{recursive:true});await writeFile(resolve('evidence/c3/official-document-c3.json'),`${JSON.stringify({status:'PASS',viaActualUi:true,viaMain:true,viaPreload:true,viaRestrictedIpc:true,structuredTableReview:true,missingCellsNotInferred:true,limitationsVisible:true,keyboardOnlyApply:true,focusToDraft:true,hwpxCopySave:true,userCancel:true,editorPreservedAfterCancel:true,originalsPreserved:await digest(hwpx)===original&&await digest(longHwpx)===longOriginal,manifestSha256:await digest(join(resources,'manifest.json')),cliSha256:await digest(join(resources,'cli/genoffice.cjs'))},null,2)}\n`);
 }finally{await close(app);await rm(root,{recursive:true,force:true,maxRetries:20,retryDelay:100});}
});
