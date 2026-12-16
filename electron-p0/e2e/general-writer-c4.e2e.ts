import {createHash,randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {promisify} from 'node:util';
import {expect,test,_electron as electron,type ElectronApplication} from '@playwright/test';

const exec=promisify(execFile),digest=async(path:string)=>createHash('sha256').update(await readFile(path)).digest('hex');
const launch=(root:string)=>electron.launch({chromiumSandbox:true,args:[resolve('build/electron-p0-app')],env:{...process.env,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:root,ELECTRON_P0_TEST_RUN:randomUUID(),ELECTRON_P0_DEV_URL:'',DESK22_C1_DOCUMENT_ENGINE:'c1-local-qa'}});
const close=async(app:ElectronApplication)=>{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});};

test('DESK22-C4-I general writer saves a reviewed HWPX through actual Main and restricted IPC',async()=>{
 test.setTimeout(600_000);const qa=process.env.ELECTRON_P0_QA_ROOT;if(!qa)throw Error('ELECTRON_P0_QA_ROOT is required');const root=join(resolve(qa),randomUUID()),output=join(root,'한글 일반 문서.hwpx'),existing=join(root,'기존 일반 문서.hwpx'),reopened=join(root,'재열기.md'),resources=resolve('electron-p0/resources/document-engine');await mkdir(root,{recursive:true});await writeFile(existing,'preserve');const existingSha=await digest(existing);
 const app=await launch(root);try{const page=await app.firstWindow();await page.waitForFunction(()=>typeof window.electronWork?.ai?.openWriter==='function');const writerPromise=app.waitForEvent('window',{predicate:candidate=>candidate.title().then(title=>title==='일반 AI 작성')});await page.evaluate(()=>{void window.electronWork.ai!.openWriter!({kind:'text'});});const writer=await writerPromise;await expect(writer.getByRole('heading',{name:'검토한 일반 문서'})).toBeVisible();
  await writer.getByLabel('문서 제목').fill('합성 일반 문서');await writer.getByLabel('검토한 원고').fill('첫 문단\n\n- 목록 1\n- 목록 2\n\n| 항목 | 값 |\n|---|---|\n| 한글·숫자 | 123 # |');
  await writer.evaluate(()=>{document.body.style.zoom='200%';});await expect(writer.getByRole('button',{name:'HWPX 새 파일 저장'})).toBeVisible();await writer.emulateMedia({forcedColors:'active'});await writer.getByRole('button',{name:'HWPX 새 파일 저장'}).focus();await expect(writer.getByRole('button',{name:'HWPX 새 파일 저장'})).toBeFocused();
  await app.evaluate(({dialog},path)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:path});},output);await writer.keyboard.press('Enter');await expect(writer.getByRole('status').filter({hasText:/HWPX 새 파일을 저장했습니다/})).toBeVisible({timeout:60_000});await expect(writer.getByRole('button',{name:'HWPX 새 파일 저장'})).toBeFocused();
  await app.evaluate(({dialog},path)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:path});},existing);await writer.getByRole('button',{name:'HWPX 새 파일 저장'}).click();await expect(writer.getByRole('status').filter({hasText:/실패|같은 이름/})).toBeVisible();expect(await digest(existing)).toBe(existingSha);
  const engineEnv={ELECTRON_RUN_AS_NODE:'1',GENOFFICE_AUDIT_LOG:'off',GENOFFICE_RHWP_WASM:join(resources,'wasm/rhwp_bg.wasm'),GENOFFICE_HWP5_WASM_PATH:join(resources,'wasm/hwp5_bg.wasm')};await exec(process.execPath,[join(resources,'cli/genoffice.cjs'),'convert',output,'--to','md','--out',reopened,'--json'],{env:engineEnv});const text=await readFile(reopened,'utf8');expect(text).toContain('합성 일반 문서');expect(text).toContain('한글·숫자');
  await mkdir(resolve('evidence/c4'),{recursive:true});await writeFile(resolve('evidence/c4/general-writer-c4.json'),`${JSON.stringify({status:'PASS',viaActualUi:true,viaMain:true,viaPreload:true,viaRestrictedIpc:true,consumer:'general-writer',createOnly:true,korean:true,table:true,keyboardSave:true,focusReturned:true,zoom200:true,forcedColors:true,noClobber:await digest(existing)===existingSha,reopened:true,outputSha256:await digest(output),manifestSha256:await digest(join(resources,'manifest.json'))},null,2)}\n`);await writer.getByRole('button',{name:'닫기'}).click();
 }finally{await close(app);await rm(root,{recursive:true,force:true,maxRetries:20,retryDelay:100});}
});
