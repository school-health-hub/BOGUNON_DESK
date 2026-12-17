import {test,expect,_electron} from '@playwright/test';import {mkdir,writeFile} from 'node:fs/promises';import {resolve,join} from 'node:path';import {randomUUID} from 'node:crypto';
const evidence=resolve('docs/qa/sudari-ux-01bc');const summaries=[];
async function launch(width,height){const root=join('/workspace/scratch/sudari-ux-01bc-qa',randomUUID());await mkdir(root,{recursive:true});const app=await _electron.launch({executablePath:process.env.SUDARI_QA_ELECTRON??'/workspace/skill-tools/node_modules/electron/dist/electron',args:[resolve('artifacts/sudari-ux-01bc/main.mjs')],env:{...process.env,DISPLAY:':0',XAUTHORITY:process.env.XAUTHORITY,SUDARI_QA_HOST:'1',SUDARI_QA_ROOT:root},chromiumSandbox:true,timeout:20000});const page=await app.firstWindow();await page.getByRole('button',{name:'수다리 메뉴',exact:true}).waitFor();await app.evaluate(({BrowserWindow},v)=>BrowserWindow.getAllWindows()[0].setContentSize(v.width,v.height),{width,height});return {app,page};}
const snapshot=app=>app.evaluate(async()=>globalThis.__SUDARI_QA__.snapshot());
test('LOW writer exit veto preserves pending input and shutdown rejects another request',async()=>{
 const {app,page}=await launch(900,680);
 try{
  const parentDraft=page.getByRole('textbox',{name:'다른 업무 창 문안'});
  await parentDraft.fill('합성 미저장 업무 문안');
  const child=await writer(app,page,'글쓰기 도와줘');
  const brief='보건교육 일반 안내문';
  const input=child.getByRole('textbox',{name:'주제와 요청'});
  await input.fill(brief);
  await expect.poll(()=>app.evaluate(()=>globalThis.__SUDARI_QA__.exitStatus().participants.filter(p=>p.ready).length)).toBe(2);
  for(const decision of ['취소','닫기']){
   const confirmation=app.waitForEvent('window');
   const reservation=app.evaluate(()=>globalThis.__SUDARI_QA__.requestExit());
   await choose(await confirmation,decision);
   expect(await reservation).toBe(false);
   await expect(parentDraft).toHaveValue('합성 미저장 업무 문안');
   await expect(input).toHaveValue(brief);
   await expect.poll(()=>app.evaluate(()=>globalThis.__SUDARI_QA__.exitStatus().phase)).toBe('idle');
   await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().every(win=>win.isEnabled()))).toBe(true);
  }
  await child.screenshot({path:join(evidence,'beta19-low-draft-after-veto.png')});
  const checkExit=async(decision)=>{
   const dialog=app.waitForEvent('window');
   const result=app.evaluate(()=>globalThis.__SUDARI_QA__.confirmExit());
   await choose(await dialog,decision);
   return result;
  };
  expect(await checkExit('취소')).toBe(false);
  await expect(input).toHaveValue(brief);
  const before=(await snapshot(app)).counts.syntheticProvider;
  await app.evaluate(()=>{globalThis.__SUDARI_QA__.control.available=false;});
  await child.getByRole('button',{name:'작성',exact:true}).click();
  await expect(child.locator('#notice')).toHaveText('요청·연결 또는 전송 내용이 변경되었습니다. 재승인이 필요합니다.');
  const denied=await child.evaluate(brief=>window.writer.execute({brief,month:1,schoolType:'coeducational'}),brief);
  expect(denied).toMatchObject({ok:false,error:{retryable:false,diagnostic:{code:'INVALID_REQUEST',reason:'SHUTTING_DOWN'}}});
  await expect(input).toHaveValue(brief);
  expect((await snapshot(app)).counts.syntheticProvider).toBe(before);
  await expect(child.locator('#deliver')).toBeDisabled();
  expect(await checkExit('닫기')).toBe(true);
  const closed=child.waitForEvent('close');
  await app.evaluate(()=>{globalThis.__SUDARI_QA__.control.available=true;});
  const closingDialog=app.waitForEvent('window');
  await child.getByRole('button',{name:'닫기',exact:true}).click();
  await choose(await closingDialog,'닫기');
  await closed;
 }finally{await app.close();}
});
async function choose(dialog,name){try{const button=name==='닫기'&&await dialog.locator('#approve').count()?dialog.locator('#approve'):dialog.getByRole('button',{name,exact:true});await button.click({noWaitAfter:true});}catch(error){if(!dialog.isClosed())throw error;}}
async function select(page,label){await page.getByRole('button',{name:'수다리 메뉴',exact:true}).click();await page.getByRole('button',{name:'수다리 더보기',exact:true}).click();await page.getByRole('button',{name:label,exact:true}).click();}
async function closeSkill(page){await page.getByRole('button',{name:'수다리 업무 도움 닫기',exact:true}).click();const confirm=page.getByRole('dialog',{name:'작성 결과 검토',exact:true});if(await confirm.isVisible())await confirm.getByRole('button',{name:'검토 닫기',exact:true}).click();await expect(page.getByRole('dialog',{name:'수다리 업무 도움',exact:true})).toHaveCount(0);}
async function writer(app,page,label){const child=app.waitForEvent('window');await select(page,label);const w=await child;await w.getByRole('textbox',{name:'주제와 요청',exact:true}).waitFor();return w;}
async function generate(w,text){await w.getByRole('textbox',{name:'주제와 요청',exact:true}).fill(text);await w.getByRole('button',{name:'작성',exact:true}).click();await expect(w.locator('#notice')).toContainText('검토 후 결과를 전달하세요.');}
for(const [width,height]of [[900,680],[1280,800]])test(`actual Sudari operation bridge ${width}x${height}`,async()=>{
 const {app,page}=await launch(width,height),size=`${width}x${height}`;const shot=async(name,p=page)=>p.screenshot({path:join(evidence,size+'-'+name+'.png')});
 try{
  await page.getByRole('textbox',{name:'다른 업무 창 문안'}).fill('PARENT_ONLY_LOCAL_DOCUMENT');
  expect(await page.evaluate(()=>window.electronWork.ai)).toBeUndefined();expect(await page.evaluate(()=>Object.isFrozen(window.electronSkillOperations))).toBe(true);
  await page.getByRole('button',{name:'수다리 메뉴',exact:true}).click();await shot('01-menu');await page.getByRole('button',{name:'수다리 메뉴',exact:true}).click();
const w=await writer(app,page,'글쓰기 도와줘');await expect(w.getByRole('textbox',{name:'주제와 요청'})).toHaveValue('');expect(await w.evaluate(()=>Object.keys(window.writer).sort())).toEqual(['cancel','close','deliver','dirty','execute','exit','onExit','status']);expect(await w.evaluate(()=>typeof window.electronSkillOperations)).toBe('undefined');expect(await w.locator('body').innerText()).not.toContain('PARENT_ONLY_LOCAL_DOCUMENT');await shot('02-isolated-direct-input',w);
  expect(await w.evaluate(()=>Object.isFrozen(window.writer))).toBe(true);
  expect(await w.evaluate(()=>typeof window.writer.onExit(()=>{}))).toBe('undefined');
  expect(await w.evaluate(()=>window.writer.exit('no-active-reservation',false))).toMatchObject({ok:false,error:{diagnostic:{reason:'REQUEST_CHANGED'}}});
  const before=(await snapshot(app)).counts;await generate(w,'독감과 결핵 예방을 위한 일반 보건교육 문안을 작성해 주세요.');await shot('03-low-response',w);expect((await snapshot(app)).counts.mediumReview).toBe(before.mediumReview);expect((await snapshot(app)).policy).toMatchObject({risk:'LOW',approvalSource:'policy-user-request'});await choose(w,'기존 화면으로 결과 전달');await expect(page.getByRole('textbox',{name:'검토·편집할 작성 결과'})).toHaveValue(/합성 일반/);await shot('04-result-review');await expect(page.getByRole('textbox',{name:'다른 업무 창 문안'})).toHaveValue('PARENT_ONLY_LOCAL_DOCUMENT');expect((await snapshot(app)).counts.taskWrites).toBe(0);
  await page.getByRole('textbox',{name:'검토·편집할 작성 결과'}).fill('사용자가 검토한 합성 문안');await page.getByRole('button',{name:'검토 문안 복사',exact:true}).click();await expect(page.getByRole('status').filter({hasText:/검토 문안을 복사했습니다|문안을 선택했습니다/})).toBeVisible();if(await page.getByRole('status').filter({hasText:'문안을 선택했습니다'}).isVisible())await page.keyboard.press('Control+c');expect(await app.evaluate(({clipboard})=>clipboard.readText())).toBe('사용자가 검토한 합성 문안');
  await page.getByRole('button',{name:'수다리 업무 도움 닫기',exact:true}).click();await page.getByRole('dialog',{name:'작성 결과 검토'}).getByRole('button',{name:'취소',exact:true}).click();await expect(page.getByRole('textbox',{name:'검토·편집할 작성 결과'})).toHaveValue('사용자가 검토한 합성 문안');await shot('05-unsaved-review-protection');await closeSkill(page);
  for(const [label,brief,name,pattern]of [['기안문 작성','일반 보건교육 운영을 위한 기안 목적, 제목과 주요 내용을 포함한 기안문 초안을 작성해 주세요.','06-draft',/합성 보건교육 운영 계획/],['안내문·가정통신문 작성','손 씻기 실천을 안내하는 일반 가정통신문을 작성해 주세요.','07-family-letter',/가정통신문/],['안내문·가정통신문 작성','일반적인 보건실 이용 안내 문안을 작성해 주세요.','07b-notice',/보건실 이용 안내/]]){
   const child=await writer(app,page,label);await expect(child.getByRole('textbox',{name:'주제와 요청'})).toHaveValue('');await generate(child,brief);await shot(name,child);await choose(child,'기존 화면으로 결과 전달');await expect(page.getByRole('textbox',{name:'검토·편집할 작성 결과'})).toHaveValue(pattern);expect((await snapshot(app)).counts.taskWrites).toBe(0);await closeSkill(page);
  }
  // Existing bounded UI, actual Main approval, exact common authority result.
  await select(page,'공문 요약');const source=page.getByRole('textbox',{name:'검토할 공문 업무 항목',exact:true});await source.fill('자유 공문 원문은 지원하지 않는 합성 자료입니다.');await page.getByRole('button',{name:'개인정보 검사 및 전송본 검토',exact:true}).click();await expect(page.locator('[data-safety-state]')).toContainText('전송 차단');await shot('08-bounded-unsupported');
  await source.fill('업무: 보건교육 자료 제출\n제출기한: 2026-12-20\n제출방법: 내부 시스템\n준비자료: 교육 자료');await page.getByRole('button',{name:'개인정보 검사 및 전송본 검토',exact:true}).click();await page.getByRole('dialog',{name:'안전 전송 후보 검토',exact:true}).waitFor();await shot('09-bounded-candidate');
  const approval=app.waitForEvent('window');await page.getByRole('button',{name:'확인 후 전송',exact:true}).click();const rose=await approval;await rose.getByRole('button',{name:'확인 후 외부 전송',exact:true}).waitFor();await shot('10-main-transmission-review',rose);await choose(rose,'확인 후 외부 전송');await expect(page.getByRole('heading',{name:'제한 공문 요약 결과 · 원문 대조 필요'})).toBeVisible();await shot('11-bounded-response');expect((await snapshot(app)).counts.taskWrites).toBe(0);await closeSkill(page);
  // Dirty isolated writer refuses close, then explicit cancellation; parent stays dirty.
  const dirty=await writer(app,page,'글쓰기 도와줘');await dirty.getByRole('textbox',{name:'주제와 요청'}).fill('작성 중인 합성 문안');const parentClose=app.waitForEvent('window');await page.getByRole('button',{name:'수다리 업무 도움 닫기',exact:true}).click();const parentProtect=await parentClose;await shot('12a-sudari-close-protection',parentProtect);await choose(parentProtect,'취소');await expect(page.getByRole('dialog',{name:'수다리 업무 도움',exact:true})).toBeVisible();const dialogPromise=app.waitForEvent('window');await dirty.getByRole('button',{name:'닫기',exact:true}).click();const protect=await dialogPromise;await choose(protect,'취소');await expect(dirty.getByRole('textbox',{name:'주제와 요청'})).toHaveValue('작성 중인 합성 문안');await shot('12-writer-unsaved-protection',dirty);
  const cancelPrompt=app.waitForEvent('window');await page.getByRole('button',{name:'실행 취소',exact:true}).click();const cancel=await cancelPrompt;await choose(cancel,'닫기');await expect.poll(async()=>app.windows().length).toBe(1);await closeSkill(page);
  // Existing Provider error stays in child, with no raw transport error leakage.
  const bad=await writer(app,page,'글쓰기 도와줘');await app.evaluate(()=>{globalThis.__SUDARI_QA__.control.error=true;});await bad.getByRole('textbox',{name:'주제와 요청'}).fill('일반 안내문');await bad.getByRole('button',{name:'작성',exact:true}).click();await expect(bad.locator('#notice')).toContainText(/연결|요청/);expect(await bad.locator('body').innerText()).not.toContain('SYNTHETIC_PRIVATE_PROVIDER_ERROR');await expect(bad.getByRole('textbox',{name:'주제와 요청'})).toHaveValue('일반 안내문');await shot('13-safe-error',bad);await app.evaluate(()=>{globalThis.__SUDARI_QA__.control.error=false;});
  const cp=app.waitForEvent('window');await bad.getByRole('button',{name:'닫기',exact:true}).click();await choose(await cp,'닫기');await closeSkill(page);
  // Non-AI skills remain available after disconnecting the synthetic provider.
  await app.evaluate(async()=>{await globalThis.__SUDARI_QA__.service.disconnect();});const frozen=(await snapshot(app)).counts.syntheticProvider;
  await select(page,'오늘의 업무 조회');await expect(page.getByRole('region',{name:'오늘의 업무 조회 결과'})).toContainText('합성 오늘 업무');await shot('14-today-without-ai');await closeSkill(page);
  const draftPopup=app.waitForEvent('window');await select(page,'업무 등록 도움');const draftReview=await draftPopup;await choose(draftReview,'등록창 열기');await page.getByRole('dialog',{name:'할 일 추가',exact:true}).waitFor();await shot('15-existing-task-draft');expect((await snapshot(app)).counts.taskWrites).toBe(0);
  const composer=page.getByRole('dialog',{name:'할 일 추가',exact:true});await composer.getByRole('textbox',{name:'업무 제목',exact:true}).fill('합성 검토 후 직접 등록');await composer.getByRole('button',{name:'할 일 저장',exact:true}).click();await expect(composer).toHaveCount(0);await expect.poll(async()=>(await snapshot(app)).counts.taskWrites).toBe(1);await page.screenshot({path:join(evidence,size+'-15b-user-saved-task.png')});await closeSkill(page);await select(page,'통합 캘린더');await page.getByRole('dialog',{name:'독립 로컬 일정',exact:true}).waitFor();await shot('15c-calendar-without-ai');await page.getByRole('button',{name:'독립 로컬 일정 닫기',exact:true}).click();
  await select(page,'공문 로컬 핵심정리');const local=page.getByRole('region',{name:'공문 로컬 검토'});await local.getByRole('textbox').fill('업무: 합성 자료 제출\n제출기한: 2026년 12월 20일');await local.getByRole('button',{name:'로컬 핵심정리',exact:true}).click();await shot('16-local-without-ai');await page.getByRole('button',{name:'수다리 업무 도움 닫기'}).click();await page.getByRole('dialog',{name:'공문 로컬 검토',exact:true}).getByRole('button',{name:'검토 닫기',exact:true}).click();
  await select(page,'공문 업무 추출 · 지원 대기');await expect(page.getByRole('region',{name:'수다리 스킬 관리'})).toContainText('지원 대기');await shot('17-hold');await closeSkill(page);
  expect((await snapshot(app)).counts.syntheticProvider).toBe(frozen);const final=await snapshot(app);expect(final.counts.realAI).toBe(0);expect(final.counts.realOutbound).toBe(0);expect(final.counts.externalProcess).toBe(0);expect(final.counts.taskWrites).toBe(1);expect(final.counts.parentPayloadLeaks).toBe(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await expect(page.getByRole('textbox',{name:'다른 업무 창 문안'})).toHaveValue('PARENT_ONLY_LOCAL_DOCUMENT');
  summaries.push({width,height,status:'PASS',syntheticProvider:true,...final});await writeFile(join(evidence,'HOST-SUMMARY.json'),JSON.stringify(summaries,null,2));
 }finally{await app.close();}
});
test('real context boundaries, cancellation and bounded expiry',async()=>{
 const {app,page}=await launch(1280,800);try{
  expect(await app.evaluate(async()=>globalThis.__SUDARI_QA__.probeGuards())).toBe(2);const before=await snapshot(app);
  const invalid=await page.evaluate(async()=>window.electronSkills.prepare('sudari.write',{prompt:'PARENT_RAW',file:'raw',context:'hidden'}));expect(invalid.ok).toBe(false);expect((await snapshot(app)).counts.writerOpened).toBe(before.counts.writerOpened);
  const reserved=await page.evaluate(async()=>{const p=await window.electronSkills.prepare('sudari.write',{});return window.electronSkills.execute(p.data.grant);});expect(reserved.ok).toBe(true);
  const denied=await page.evaluate(async run=>window.electronSkillOperations.prepare(run,{source:'raw',attachments:[]}),reserved.data.runId);expect(denied.ok).toBe(false);
  const wEvent=app.waitForEvent('window');const opening=page.evaluate(async run=>window.electronSkillOperations.open(run,{prompt:'HIDDEN_PARENT_RAW'}),reserved.data.runId);const w=await wEvent;await w.getByRole('textbox',{name:'주제와 요청'}).waitFor();await expect(w.getByRole('textbox',{name:'주제와 요청'})).toHaveValue('');expect(await w.evaluate(()=>typeof window.electronWork)).toBe('undefined');expect(await w.evaluate(()=>typeof window.electronSkills)).toBe('undefined');
  const duplicate=await page.evaluate(async run=>window.electronSkillOperations.open(run),reserved.data.runId);expect(duplicate.ok).toBe(false);expect((await snapshot(app)).counts.writerOpened).toBe(before.counts.writerOpened+1);
  const extra=await w.evaluate(async()=>window.writer.execute({brief:'일반 문안',month:1,schoolType:'coeducational',prompt:'HIDDEN'}));expect(extra.ok).toBe(false);expect((await snapshot(app)).counts.syntheticProvider).toBe(0);await choose(w,'닫기');await opening;
  // Sender and frame enforcement at actual Main handlers with actual WebContents.
  const sender=await app.evaluate(async({ipcMain,BrowserWindow})=>{const win=BrowserWindow.getAllWindows()[0],bad=await ipcMain._invokeHandlers.get('p0:skill-operations:open')({sender:win.webContents,senderFrame:{}},'invalid');const generic=await ipcMain._invokeHandlers.get('p2:ai:generate')({sender:win.webContents,senderFrame:win.webContents.mainFrame},{tool:'finder',prompt:'raw'});return {bad,generic};});expect(sender.bad.ok).toBe(false);expect(sender.generic.ok).toBe(false);
  const sourceText='업무: 보건교육 자료 제출\n제출기한: 2026-12-20\n제출방법: 내부 시스템\n준비자료: 교육 자료';
  await select(page,'공문 요약');await page.getByRole('textbox',{name:'검토할 공문 업무 항목'}).fill(sourceText);await page.getByRole('button',{name:'개인정보 검사 및 전송본 검토'}).click();await page.getByRole('dialog',{name:'안전 전송 후보 검토'}).waitFor();const roseEvent=app.waitForEvent('window');await page.getByRole('button',{name:'확인 후 전송',exact:true}).click();await choose(await roseEvent,'취소');await expect(page.locator('[data-safety-state]')).toContainText('취소');expect((await snapshot(app)).counts.syntheticProvider).toBe(0);
  await page.getByRole('button',{name:'개인정보 검사 및 전송본 검토'}).click();await page.getByRole('dialog',{name:'안전 전송 후보 검토'}).waitFor();await app.evaluate(()=>{globalThis.__SUDARI_QA__.control.now=120001;});await page.getByRole('button',{name:'확인 후 전송',exact:true}).click();await expect(page.locator('[data-safety-state]')).toContainText('만료');await page.screenshot({path:join(evidence,'1280x800-18-bounded-expired.png')});expect((await snapshot(app)).counts.syntheticProvider).toBe(0);await app.evaluate(()=>{globalThis.__SUDARI_QA__.control.now=0;});await closeSkill(page);
  const late=await writer(app,page,'글쓰기 도와줘');await late.getByRole('textbox',{name:'주제와 요청'}).fill('취소할 일반 안내문');await app.evaluate(()=>{globalThis.__SUDARI_QA__.control.delay=true;});await late.getByRole('button',{name:'작성',exact:true}).click();await late.getByRole('button',{name:'요청 취소',exact:true}).click();await late.waitForTimeout(600);await expect(late.locator('#notice')).toContainText('취소');await expect(late.locator('#result')).not.toContainText('보건실 이용 안내');const exit=app.waitForEvent('window');await late.getByRole('button',{name:'닫기',exact:true}).click();await choose(await exit,'닫기');await closeSkill(page);await app.evaluate(()=>{globalThis.__SUDARI_QA__.control.delay=false;});
  await page.getByRole('button',{name:'스킬 관리 검수'}).click();await page.getByRole('button',{name:'수다리 스킬',exact:true}).click();await page.getByRole('checkbox',{name:'글쓰기 도와줘 활성화'}).uncheck();await page.getByRole('button',{name:'환경설정 닫기',exact:true}).click();const opened=(await snapshot(app)).counts.writerOpened;await select(page,'글쓰기 도와줘');await expect(page.getByRole('alert')).toContainText('DISABLED');expect((await snapshot(app)).counts.writerOpened).toBe(opened);await closeSkill(page);await page.getByRole('button',{name:'스킬 관리 검수'}).click();await page.getByRole('button',{name:'수다리 스킬',exact:true}).click();await page.getByRole('checkbox',{name:'글쓰기 도와줘 활성화'}).check();await page.screenshot({path:join(evidence,'1280x800-19-registry-hold.png')});
  await writeFile(join(evidence,'CONTEXT-LIFECYCLE.json'),JSON.stringify({status:'PASS',...await snapshot(app)},null,2));
 }finally{await app.close();}
});
for(const [width,height]of [[900,680],[1280,800]])test(`compact user flow ${width}x${height}`,async()=>{
 const {app,page}=await launch(width,height),size=`${width}x${height}`,shot=async n=>page.screenshot({path:join(evidence,size+'-compact-'+n+'.png')});
 try{
  const open=async()=>{const b=page.getByRole('button',{name:'수다리 메뉴',exact:true});if(await b.getAttribute('aria-expanded')!=='true')await b.click();};
  await open();const panel=page.locator('.sudari-panel-compact');await expect(panel).toBeVisible();await expect(page.getByRole('group',{name:'빠른 업무'}).getByRole('button')).toHaveCount(4);
  const geometry=await panel.evaluate(e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height,scroll:e.scrollHeight>e.clientHeight,right:r.right,bottom:r.bottom};});expect(geometry.width).toBe(360);expect(geometry.height).toBeLessThanOrEqual(460);expect(geometry.scroll).toBe(false);expect(geometry.bottom).toBeLessThanOrEqual(height-8);await shot('01-home');
  const input=page.getByRole('textbox',{name:'자연어 업무 찾기'});await input.fill('오늘 할 일과 기안문 작성');await page.getByRole('button',{name:'업무 찾기',exact:true}).click();await expect(page.getByRole('heading',{name:'어떤 업무를 찾으세요?'})).toBeVisible();expect((await snapshot(app)).counts.syntheticProvider).toBe(0);await shot('02-clarify');await page.getByRole('button',{name:/처음으로/}).click();
  await input.fill('감염병 예방 가정통신문 써 줘.');await input.press('Enter');expect((await snapshot(app)).counts.writerOpened).toBe(0);await shot('03-input');await input.fill('감염병 예방 가정통신문 써 줘.');
  await input.evaluate(e=>e.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})));await input.press('Control+Enter');expect((await snapshot(app)).counts.writerOpened).toBe(0);await input.evaluate(e=>e.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
  const event=app.waitForEvent('window');await input.press('Control+Enter');const w=await event;await expect(w.getByRole('textbox',{name:'주제와 요청'})).toHaveValue('');expect((await snapshot(app)).counts.syntheticProvider).toBe(0);await w.screenshot({path:join(evidence,size+'-compact-04-empty-writer.png')});await generate(w,'가정통신문 일반 손 씻기 안내');expect((await snapshot(app)).counts.mediumReview).toBe(0);await choose(w,'기존 화면으로 결과 전달');await expect(page.getByRole('textbox',{name:'검토·편집할 작성 결과'})).toHaveValue(/가정통신문/);await shot('05-response');await closeSkill(page);
  await open();await expect(input).toHaveValue('감염병 예방 가정통신문 써 줘.');await page.getByRole('button',{name:'수다리 패널 닫기'}).click();await open();await expect(input).toHaveValue('감염병 예방 가정통신문 써 줘.');
  await page.getByRole('button',{name:'문서 작성',exact:true}).click();await shot('06-writing-group');await expect(page.getByRole('button',{name:'기안문 초안'})).toBeVisible();await page.getByRole('button',{name:/처음으로/}).click();await page.getByRole('button',{name:'공문 정리',exact:true}).click();await shot('07-official-group');await page.getByRole('button',{name:'지원 업무 항목 AI 요약'}).click();await expect(page.getByRole('textbox',{name:'검토할 공문 업무 항목'})).toBeVisible();await closeSkill(page);
  await open();await page.getByRole('button',{name:'실행 기록',exact:true}).click();await expect(page.getByRole('dialog',{name:'수다리 실행 기록'})).toContainText('안내문·가정통신문');await shot('08-history');await page.getByRole('button',{name:'수다리 실행 기록 닫기'}).click();
  // Opening registry does not mutate enabled settings or history.
  await page.getByRole('button',{name:'전체 업무',exact:true}).click();const all=page.getByRole('dialog',{name:'수다리 전체 업무'});await expect(all.locator('.skill-card')).toHaveCount(9);await expect(all).toContainText('이음오피스');await expect(all).toContainText('공문 업무 추출');await shot('09-all-hold');await page.getByRole('button',{name:'수다리 전체 업무 닫기'}).click();
  await page.getByRole('button',{name:'설정',exact:true}).click();await expect(page.getByRole('slider',{name:'캐릭터 높이'})).toHaveValue('160');await shot('10-settings');await page.getByRole('button',{name:'수다리 환경설정 닫기'}).click();
  await app.evaluate(async()=>{await globalThis.__SUDARI_QA__.service.disconnect();});const frozen=(await snapshot(app)).counts.syntheticProvider;
  await open();await page.getByRole('button',{name:'오늘의 업무',exact:true}).click();await expect(page.getByRole('heading',{name:'오늘의 업무'})).toBeVisible();await expect(page.locator('.compact-counts')).toContainText('오늘 수행 1');await shot('11-today');expect((await snapshot(app)).counts.syntheticProvider).toBe(frozen);
  await page.getByRole('button',{name:'일정 열기',exact:true}).click();await page.getByRole('dialog',{name:'독립 로컬 일정'}).waitFor();await page.getByRole('button',{name:'독립 로컬 일정 닫기'}).click();await open();
  await input.fill('사진 분석해줘');await page.getByRole('button',{name:'업무 찾기',exact:true}).click();await expect(page.locator('.compact-status')).toContainText('지원하지');await shot('12-unsupported');
  const draft=app.waitForEvent('window');await page.getByRole('button',{name:'할 일 등록',exact:true}).click();await choose(await draft,'등록창 열기');await page.getByRole('dialog',{name:'할 일 추가'}).waitFor();await shot('13-task-composer');expect((await snapshot(app)).counts.taskWrites).toBe(0);await page.getByRole('dialog',{name:'할 일 추가'}).getByRole('button',{name:'취소',exact:true}).click();await closeSkill(page);
  // CSS zoom is distinct from Windows DPI. All four screen corners remain inside renderer work area.
  const layouts=[];
  for(const zoom of [1,1.25,1.5,2]){
   await app.evaluate(({BrowserWindow},z)=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(z),zoom);await page.waitForTimeout(100);await open();
   const rect=await panel.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,overflow:e.scrollHeight>e.clientHeight};});expect(rect.overflow).toBe(false);expect(rect.x).toBeGreaterThanOrEqual(0);expect(rect.y).toBeGreaterThanOrEqual(0);expect(rect.right).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth));expect(rect.bottom).toBeLessThanOrEqual(await page.evaluate(()=>innerHeight));layouts.push({zoom,...rect});await writeFile(join(evidence,size+'-compact-14-zoom-'+zoom+'.png'),Buffer.from(await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].capturePage()).toPNG().toString('base64')),'base64'));
  }
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1));
  const final=await snapshot(app);expect(final.counts.realOutbound).toBe(0);expect(final.counts.externalProcess).toBe(0);expect(final.counts.taskWrites).toBe(0);expect(final.counts.parentPayloadLeaks).toBe(0);
  await writeFile(join(evidence,size+'-COMPACT.json'),JSON.stringify({geometry,layouts,...final},null,2));
 }finally{await app.close();}
});
test('real compact placement at all corners, small work area and synthetic Dock',async()=>{
 const {app,page}=await launch(900,680);const measurements=[];
 try{
  await page.evaluate(()=>{const dock=document.createElement('div');dock.className='palette-dock-region';dock.textContent='QA Dock 안전 영역';dock.style.cssText='position:fixed;bottom:0;left:0;width:100%;height:40px;transform:none;background:#fff9fb;border-top:1px solid #e9dde2;pointer-events:none';document.querySelector('.desktop-palette').append(dock);});
  for(const [width,height]of [[900,680],[1280,800],[640,480],[320,480]]){
   await app.evaluate(({BrowserWindow},v)=>BrowserWindow.getAllWindows()[0].setContentSize(v.width,v.height),{width,height});await page.waitForTimeout(80);
   for(const [name,x,y]of [['tl',5,5],['tr',width-5,5],['bl',5,height-50],['br',width-5,height-50]]){
    const character=page.getByRole('button',{name:'수다리 메뉴',exact:true});if(await character.getAttribute('aria-expanded')==='true')await page.getByRole('button',{name:'수다리 패널 닫기'}).click();
    const rect=await character.boundingBox();await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);await page.mouse.down();await page.mouse.move(x,y,{steps:5});await page.mouse.up();await character.click();if(await character.getAttribute('aria-expanded')!=='true')await character.click();
    const panel=page.locator('.sudari-panel-compact');await expect(panel).toBeVisible();const g=await panel.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,overflow:e.scrollHeight>e.clientHeight};});expect(g.x).toBeGreaterThanOrEqual(8);expect(g.right).toBeLessThanOrEqual(width-8);expect(g.y).toBeGreaterThanOrEqual(8);expect(g.bottom).toBeLessThanOrEqual(height-40);expect(g.overflow).toBe(false);expect(await page.getByRole('textbox',{name:'자연어 업무 찾기'}).evaluate(e=>e.scrollHeight<=e.clientHeight)).toBe(true);measurements.push({width,height,corner:name,...g});await page.screenshot({path:join(evidence,`${width}x${height}-edge-${name}.png`)});
   }
  }
  expect((await snapshot(app)).counts.syntheticProvider).toBe(0);await writeFile(join(evidence,'PLACEMENT.json'),JSON.stringify(measurements,null,2));
 }finally{await app.close();}
});
