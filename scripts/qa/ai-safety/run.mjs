import {_electron as electron,expect} from 'playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const evidence=resolve('docs/qa/ai-safety/evidence');await mkdir(evidence,{recursive:true});
const results=[];
const choose=async(dialog,name)=>{try{await dialog.getByRole('button',{name,exact:true}).click({noWaitAfter:true});}catch(error){if(!dialog.isClosed())throw error;}};
for(const [width,height] of [[900,680],[1280,800]]){
const app=await electron.launch({chromiumSandbox:true,executablePath:process.env.DESK_QA_ELECTRON??'/workspace/skill-tools/node_modules/electron/dist/electron',args:[resolve('scripts/qa/ai-safety/main.mjs')],env:{...process.env,DISPLAY:process.env.DISPLAY??':0',XAUTHORITY:process.env.XAUTHORITY??'/dev/shm/codex-orbit-desktop/runtime-jtfySd/Xauthority',DESK_AI_SAFETY_QA:'1',DESK_AI_SAFETY_ROOT:resolve('build/ai-safety-profile/'+Date.now()+'-'+width)}});
try{
 const page=await app.firstWindow();page.on('pageerror',e=>{throw e;});await page.waitForLoadState('domcontentloaded');
 await app.evaluate(({BrowserWindow},{width,height})=>BrowserWindow.getAllWindows()[0].setContentSize(width,height),{width,height});
 await page.getByRole('button',{name:'공문 핵심정리',exact:true}).click();
 const source=page.getByRole('textbox',{name:'받은 공문 원문',exact:true});
 await source.fill('합성 업무 안내: 합성 자료를 2026년 12월 18일까지 합성 부서에 제출합니다. synthetic@example.invalid');
 await page.getByRole('combobox',{name:/공문 AI 연결/}).selectOption('api');
 await page.getByRole('combobox',{name:/공문 AI 작업/}).selectOption('summary');
 await page.getByRole('combobox',{name:/분석할 문서/}).selectOption('source');
 const snap=async name=>{await page.screenshot({path:`${evidence}/${width}x${height}-${name}.png`});};
 const count=()=>app.evaluate(()=>globalThis.__AI_SAFETY_QA__.calls.filter(c=>c.stage==='synthetic-provider').length);
 const open=async()=>{await page.getByRole('button',{name:'전송 전 내용 검토',exact:true}).click();await page.getByRole('dialog',{name:'공문 AI 전송 확인',exact:true}).waitFor();};
 const mainReview=async()=>{const pending=app.waitForEvent('window',{timeout:10000});await page.getByRole('button',{name:'확인 후 전송',exact:true}).click();const dialog=await pending;await dialog.waitForLoadState('domcontentloaded');await dialog.getByRole('button',{name:'확인 후 외부 전송'}).waitFor();return dialog;};
 const tamper=await page.evaluate(async()=>window.electronWork.ai.generate({tool:'official-document',prompt:'합성',approved:true}));expect(tamper.ok).toBe(false);expect(await count()).toBe(0);
 await open();await snap('01-renderer-review');expect(await count()).toBe(0);
 let dialog=await mainReview();expect(await count()).toBe(0);const actual=await dialog.locator('#description').innerText();expect(actual).not.toContain('synthetic@example.invalid');expect(actual).toContain('[이메일 제거]');await dialog.screenshot({path:`${evidence}/${width}x${height}-02-main-exact-payload.png`});await dialog.locator('#description').evaluate(el=>el.scrollTop=el.scrollHeight);await dialog.screenshot({path:`${evidence}/${width}x${height}-02b-main-payload-scroll.png`});
 await choose(dialog,'취소');await expect(page.getByRole('status').filter({hasText:'전송을 취소했습니다'})).toBeVisible();expect(await count()).toBe(0);await expect(source).toHaveValue(/synthetic@example.invalid/);
 await open();dialog=await mainReview();await page.evaluate(async()=>window.electronWork.ai.cancel());await expect.poll(async()=> (await app.windows()).length).toBe(1);expect(await count()).toBe(0);
 await open();dialog=await mainReview();await choose(dialog,'확인 후 외부 전송');await page.getByRole('region',{name:'공문 AI 제안'}).waitFor();expect(await count()).toBe(1);await snap('03-response-unverified');
 await page.getByRole('button',{name:'요약 업무 후보 검토',exact:true}).click();await page.getByRole('region',{name:'요약 업무 검토'}).waitFor();await snap('04-task-review');
 const docBefore=await page.evaluate(async()=>await window.electronWork.tasks.load());expect(docBefore.data.document.tasks.length).toBe(0);
 await page.getByLabel('업무 제목',{exact:true}).fill('합성 검토 후 등록');await page.getByLabel('이 업무를 검토하고 선택',{exact:true}).check();await page.getByRole('button',{name:'선택한 업무 등록',exact:true}).click();await page.getByRole('dialog',{name:'업무 후보 등록',exact:true}).getByRole('button',{name:'등록',exact:true}).click();await expect(page.getByRole('status').filter({hasText:/등록/}).last()).toBeVisible();
 const docAfter=await page.evaluate(async()=>await window.electronWork.tasks.load());expect(docAfter.data.document.tasks.length).toBe(1);await snap('05-reviewed-registration');
 await page.getByRole('button',{name:'업무 전달 닫기',exact:true}).click();
 await source.fill('합성 공문: 보호자 정보와 투약 기록');await open();await page.getByRole('button',{name:'확인 후 전송',exact:true}).click();await expect(page.locator('[data-ai-error-code="INVALID_REQUEST"]')).toBeVisible();expect(await count()).toBe(1);await snap('06-privacy-block');await expect(source).toHaveValue('합성 공문: 보호자 정보와 투약 기록');
 await source.fill('합성 공문 안내');await app.evaluate(()=>{globalThis.__AI_SAFETY_QA__.mode='error';});await open();dialog=await mainReview();await choose(dialog,'확인 후 외부 전송');await expect(page.locator('[data-ai-error-code="NETWORK"]')).toBeVisible();await snap('07-safe-error');await expect(source).toHaveValue('합성 공문 안내');expect(await page.locator('body').innerText()).not.toContain('SYNTHETIC_PRIVATE_RAW_ERROR');
 await app.evaluate(()=>{globalThis.__AI_SAFETY_QA__.mode='delay';});await open();dialog=await mainReview();await choose(dialog,'확인 후 외부 전송');await page.getByRole('button',{name:'공문 AI 요청 취소',exact:true}).click();await page.waitForTimeout(700);await expect(source).toHaveValue('합성 공문 안내');await snap('08-cancelled-late-response');
 const beforeShutdown=await count();await app.evaluate(()=>{globalThis.__AI_SAFETY_QA__.available=false;});await open();await page.getByRole('button',{name:'확인 후 전송',exact:true}).click();await expect(page.locator('[data-ai-error-code="INVALID_REQUEST"]')).toBeVisible();expect(await count()).toBe(beforeShutdown);await snap('09-shutdown-block');
 const state=await app.evaluate(({app})=>({calls:globalThis.__AI_SAFETY_QA__.calls,blockedNetwork:globalThis.__AI_SAFETY_QA__.blockedNetwork,externalProgramAttempts:globalThis.__AI_SAFETY_QA__.externalProgramAttempts,resources:app.getAppMetrics().map(p=>({type:p.type,memory:p.memory,cpu:p.cpu})),sandbox:app.commandLine.hasSwitch('no-sandbox')?'DISABLED':'ENABLED'}));expect(state.externalProgramAttempts).toBe(0);expect(state.sandbox).toBe('ENABLED');
 const overflow=await page.evaluate(()=>({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth}));expect(overflow.scrollWidth).toBeLessThanOrEqual(width);
 results.push({width,height,status:'PASS',state,overflow,syntheticProvider:true,realAiApiCalls:0});
}finally{await app.close();}
}
await writeFile(evidence+'/electron-results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
