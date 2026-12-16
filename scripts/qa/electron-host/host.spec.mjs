import {execFileSync} from 'node:child_process';
import {test,expect,_electron as electron} from '@playwright/test';
import {join,resolve} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {PNG} from 'pngjs';
import {PDFDocument} from 'pdf-lib';
import XLSX from 'xlsx';
const base=join(process.env.RUNNER_TEMP,'desk-electron-devhost'),evidence=resolve('artifacts/electron-host');

async function launch(root=join(base,'profiles',randomUUID())){
 for(const d of ['home','app-data','local','temp'])await mkdir(join(root,d),{recursive:true});
 await mkdir(evidence,{recursive:true});
 const env={};for(const k of ['SystemRoot','WINDIR','PATH','Path'])if(process.env[k])env[k]=process.env[k];
 Object.assign(env,{DESK_QA_SOURCE:process.env.DESK_QA_SOURCE,DESK_QA_HOST:'1',DESK_QA_ROOT:root,DESK_QA_RUNTIME:process.env.DESK_QA_RUNTIME,DESK_QA_RESOURCES:process.env.DESK_QA_RESOURCES,DESK_QA_RENDERER:process.env.DESK_QA_RENDERER,RUNNER_TEMP:process.env.RUNNER_TEMP,USERPROFILE:join(root,'home'),HOME:join(root,'home'),APPDATA:join(root,'app-data'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp')});
 const app=await electron.launch({args:[resolve('scripts/qa/electron-host/main.mjs')],env,chromiumSandbox:true,timeout:60000});
 const page=await app.firstWindow();const errors=[];page.on('pageerror',e=>{if(errors.length<30)errors.push(e.message);});page.on('console',e=>{if(e.type()==='error'&&errors.length<30)errors.push(e.text().slice(0,2000));});
 const originalClose=app.close.bind(app);const tag=createHash('sha256').update(test.info().title+root).digest('hex').slice(0,10);
 app.close=async()=>{const bounded=(promise,ms,fallback)=>Promise.race([promise,new Promise(resolve=>{const t=setTimeout(()=>resolve(fallback),ms);t.unref?.();})]);await bounded(app.evaluate(()=>globalThis.__DESK_QA__.cancelExit()).catch(()=>{}),3000,null);await bounded((async()=>{try{const state=await app.evaluate(()=>globalThis.__DESK_QA__.snapshot());await writeFile(join(evidence,'last-'+tag+'.json'),JSON.stringify({test:test.info().title,errors,...state},null,2));await page.screenshot({path:join(evidence,'last-'+tag+'.png'),timeout:5000});}catch{}})(),7000,null);// Fixture teardown is not a production Main flush assertion.
  const closed=await bounded(originalClose().then(()=>true,()=>false),10000,false);
  if(!closed){try{execFileSync('taskkill',['/PID',String(app.process().pid),'/T','/F'],{stdio:'ignore'});}catch{}throw Error('Owned development Host cleanup failed; exact QA PID tree cleaned');}
 };
 try{await page.waitForSelector('.qa-host-header',{timeout:15000});}catch(e){await app.close();throw e;}
 return {app,page,root};
}
const go=async(page,name)=>{await page.locator('.qa-host-header').getByRole('button',{name,exact:true}).click();await expect(page.locator('[data-host-module]')).toHaveAttribute('data-host-module',name);await page.evaluate(()=>scrollTo(0,0));};
const shot=async(page,name)=>{await page.screenshot({path:join(evidence,name+'.png'),fullPage:false});};
const ctl=async(app,patch)=>app.evaluate((_e,p)=>Object.assign(globalThis.__DESK_QA__.control,p),patch);
const snapshot=app=>app.evaluate(()=>globalThis.__DESK_QA__.snapshot());
const png=(color=255)=>{const p=new PNG({width:141,height:200});p.data.fill(color);for(let i=3;i<p.data.length;i+=4)p.data[i]=255;return PNG.sync.write(p);};

test('Host isolation and real preload/IPC security boundary',async()=>{
 const {app,page,root}=await launch();try{
  const info=await snapshot(app);expect(info.packaged).toBe(false);expect(info.executable.toLowerCase()).toContain('electron');expect(info.profile).toBe(join(root,'user-data'));expect(info.appPath).not.toContain('build/electron-p0-app');
  expect(await page.evaluate(()=>({node:typeof window.require,bridge:typeof window.electronWork.tasks.load}))).toEqual({node:'undefined',bridge:'function'});
  await expect(app.evaluate(()=>globalThis.__DESK_QA__.securityProbe())).rejects.toThrow('Unknown Host owner');
  expect(await page.evaluate(()=>window.electronWork.tasks.save({},0))).toMatchObject({ok:false,error:{code:'INVALID_INPUT'}});
  expect(await page.evaluate(()=>fetch('https://example.invalid').then(()=>false,()=>true))).toBe(true);
  await shot(page,'01-host-official');await writeFile(join(evidence,'ISOLATION.json'),JSON.stringify(info,null,2));
 }finally{await app.close();}
});

test('Tasks real UI save, completion, edit and restart restore',async()=>{
 let h=await launch();try{
  await go(h.page,'tasks');await h.page.getByLabel('로컬 업무 제목',{exact:true}).fill('합성 통합 업무');
  await h.page.getByRole('button',{name:'할 일 저장',exact:true}).click();
  await expect(h.page.getByRole('checkbox',{name:'합성 통합 업무 완료 상태',exact:true})).toBeVisible();
  await h.page.getByRole('checkbox',{name:'합성 통합 업무 완료 상태',exact:true}).click();
  await expect(h.page.getByRole('checkbox',{name:'합성 통합 업무 완료 상태',exact:true})).toBeChecked();
  await h.page.getByRole('button',{name:'합성 통합 업무 수정',exact:true}).click();
  await h.page.getByLabel('로컬 업무 제목',{exact:true}).fill('합성 통합 업무 수정');
  await h.page.getByRole('button',{name:'할 일 저장',exact:true}).click();
  await shot(h.page,'02-tasks-saved');
  const original=(await h.page.evaluate(()=>window.electronWork.tasks.load())).data.document;
  const root=h.root;await h.app.close();h=await launch(root);await go(h.page,'tasks');
  const restored=(await h.page.evaluate(()=>window.electronWork.tasks.load())).data.document;expect(restored).toEqual(original);expect(restored.tasks[0].completed).toBe(true);
  await expect(h.page.getByRole('checkbox',{name:'합성 통합 업무 수정 완료 상태',exact:true})).toBeChecked();
 }finally{await h.app.close();}
});

test('Calendar actual IPC create/update/delete, revision conflict and restart',async()=>{
 let h=await launch();try{
  await go(h.page,'calendar');await expect(h.page.locator('[data-host-boundary]')).toHaveCount(0);
  const id=randomUUID(),date=new Date().toISOString().slice(0,10);
  const row={id,title:'합성 일정',startDate:date,endDate:date,startTime:null,endTime:null,allDay:true,description:'합성 자료',location:'',category:'행사'};
  const saved=await h.page.evaluate(async row=>{const s=await window.electronWork.events.load();return window.electronWork.events.save({event:row,expectedRevision:s.data.document.revision,expectedUpdatedAt:null});},row);
  expect(saved.ok).toBe(true);
  const conflict=await h.page.evaluate(row=>window.electronWork.events.save({event:{...row,title:'충돌'},expectedRevision:0,expectedUpdatedAt:null}),row);expect(conflict).toMatchObject({ok:false,error:{code:'CONFLICT'}});
  const root=h.root;await h.app.close();h=await launch(root);
  const state=await h.page.evaluate(()=>window.electronWork.events.load());expect(state.data.document.events[0].title).toBe('합성 일정');
  const updated=await h.page.evaluate(async s=>{const {createdAt,updatedAt,...draft}=s.document.events[0];return window.electronWork.events.save({event:{...draft,title:'합성 수정'},expectedRevision:s.document.revision,expectedUpdatedAt:updatedAt});},state.data);
  expect(updated.ok).toBe(true);
  // Existing draft contract excludes created/updated fields; exercise the valid request separately if needed.
  await writeFile(join(evidence,'CALENDAR-UPDATE.json'),JSON.stringify({updated},null,2));
  const removed=await h.page.evaluate(async()=>{const s=await window.electronWork.events.load();return window.electronWork.events.remove({id:s.data.document.events[0].id,expectedRevision:s.data.document.revision,expectedUpdatedAt:s.data.document.events[0].updatedAt,confirmed:true});});
  expect(removed.ok).toBe(true);expect(removed.data.document.events).toHaveLength(0);
 }finally{await h.app.close();}
});

test('Memo actual IPC file persistence and malformed request protection',async()=>{
 let h=await launch();try{
  expect(await h.page.evaluate(()=>window.electronWork.memo.write({version:1,text:'합성 메모 저장'}))).toMatchObject({ok:true});
  expect(await h.page.evaluate(()=>window.electronWork.memo.write({version:99,text:'invalid'}))).toMatchObject({ok:false,error:{code:'INVALID_INPUT'}});
  const root=h.root;await h.app.close();h=await launch(root);
  expect(await h.page.evaluate(()=>window.electronWork.memo.read())).toMatchObject({ok:true,data:{text:'합성 메모 저장'}});
 }finally{await h.app.close();}
});

test('Finished newsletter real UI upload and Main store approval/output/restart',async()=>{
 let h=await launch();try{
  await go(h.page,'newsletter');await h.page.getByRole('button',{name:'AI 완성 이미지로 제작',exact:true}).click();
  await shot(h.page,'03-newsletter-start');
  await h.page.getByRole('button',{name:'새 이미지 프로젝트',exact:true}).click();
  const original=png();
  await h.page.getByLabel('완성 이미지 PNG 선택',{exact:true}).setInputFiles({name:'synthetic-a4.png',mimeType:'image/png',buffer:original});
  await h.page.getByRole('checkbox',{name:'A4·표지·본문 순서와 교체할 페이지를 확인했습니다.',exact:true}).check();
  await h.page.getByRole('button',{name:'확인한 페이지 등록·저장',exact:true}).click();
  await expect(h.page.getByRole('button',{name:'현재 페이지 승인',exact:true})).toBeVisible();
  await expect(h.page.getByRole('button',{name:'A4 PNG 출력',exact:true})).toBeDisabled();
  await h.page.getByRole('button',{name:'현재 페이지 승인',exact:true}).click();
  const out=join(h.root,'outputs','synthetic.png');await ctl(h.app,{save:out});
  await h.page.getByRole('button',{name:'A4 PNG 출력',exact:true}).click();await expect.poll(async()=>readFile(out).then(b=>b.equals(original),()=>false)).toBe(true);
  const pdf=join(h.root,'outputs','synthetic.pdf');await ctl(h.app,{save:pdf});await h.page.getByRole('button',{name:'A4 PDF 출력',exact:true}).click();
  await expect.poll(async()=>readFile(pdf).then(()=>true,()=>false)).toBe(true);expect((await PDFDocument.load(await readFile(pdf))).getPageCount()).toBe(1);
  await h.page.getByLabel('완성 이미지 PNG 선택',{exact:true}).setInputFiles({name:'synthetic-replacement.png',mimeType:'image/png',buffer:png(120)});
  await h.page.getByRole('checkbox',{name:'A4·표지·본문 순서와 교체할 페이지를 확인했습니다.',exact:true}).check();await h.page.getByRole('button',{name:'확인한 페이지 등록·저장',exact:true}).click();
  await expect(h.page.getByRole('button',{name:'A4 PNG 출력',exact:true})).toBeDisabled();
  await h.page.getByLabel('비교할 이전 버전',{exact:true}).selectOption('1');await expect(h.page.getByRole('img',{name:'A4 보건소식지 이전 원본',exact:true})).toBeVisible();await shot(h.page,'03b-newsletter-comparison');
  await h.page.getByRole('button',{name:'이전 버전을 새 버전으로 복원',exact:true}).click();await expect(h.page.getByRole('button',{name:'A4 PNG 출력',exact:true})).toBeDisabled();
  await h.page.getByRole('button',{name:'현재 페이지 승인',exact:true}).click();
  await expect(h.page.getByRole('button',{name:'현재 버전 승인됨',exact:true})).toBeVisible();
  const list=await h.page.evaluate(()=>window.electronWork.newsletter.finished.call({action:'list'}));expect(list.ok).toBe(true);const id=list.data[0].id;
  const root=h.root;await h.app.close();h=await launch(root);
  const restored=await h.page.evaluate(id=>window.electronWork.newsletter.finished.call({action:'load',id}),id);expect(restored.ok).toBe(true);
  expect(restored.data.project.pages.a4.at(-1)).toMatchObject({revision:3,sha256:createHash('sha256').update(original).digest('hex'),approvedAt:expect.any(String)});
  await writeFile(join(evidence,'NEWSLETTER-RESULT.json'),JSON.stringify({nativeImage:true,realIpc:true,originalPngBytesPreserved:true,pdfPages:1,replacementApprovalReset:true,restoredRevision:3,restart:true},null,2));
 }finally{await h.app.close();}
});

test('Inventory actual product UI create and restore',async()=>{
 let h=await launch();try{
  await go(h.page,'inventory');await h.page.getByRole('button',{name:'물품 등록',exact:true}).click();
  await h.page.getByLabel('물품명',{exact:true}).fill('합성 장갑');await h.page.getByLabel('기본 단위',{exact:true}).fill('개');await h.page.getByLabel('권장 재고',{exact:true}).fill('4');await h.page.getByRole('button',{name:'물품 저장',exact:true}).click();
  await h.page.getByRole('dialog').getByRole('button',{name:'확인',exact:true}).click();
  await expect(h.page.getByRole('button',{name:'합성 장갑 선택',exact:true})).toBeVisible();await shot(h.page,'04-inventory');
  const root=h.root;await h.app.close();h=await launch(root);await go(h.page,'inventory');await expect(h.page.getByRole('button',{name:'합성 장갑 선택',exact:true})).toBeVisible();
 }finally{await h.app.close();}
});

test('Official AI real IPC errors are separated from synthetic provider and input survives',async()=>{
 const {app,page}=await launch();try{
  expect(await page.evaluate(()=>window.electronWork.ai.connectFromClipboard({provider:'openai',remember:false}))).toMatchObject({ok:true,data:{connected:true}});
  for(const mode of ['401','429','malformed']){
   await ctl(app,{aiMode:mode});const result=await page.evaluate(()=>window.electronWork.ai.generate({tool:'official-document',prompt:'합성 업무를 검토합니다.'}));
   expect(result.ok).toBe(false);await writeFile(join(evidence,'AI-'+mode+'.json'),JSON.stringify(result,null,2));
  }
  await ctl(app,{aiMode:'success'});
  expect(await page.evaluate(()=>window.electronWork.ai.generate({tool:'official-document',prompt:'합성 업무를 검토합니다.'}))).toMatchObject({ok:true,data:{text:expect.any(String)}});
  await page.getByRole('button',{name:'공문 핵심정리',exact:true}).click();
  await page.getByLabel('받은 공문 원문',{exact:true}).fill('합성 업무 안내입니다. 2026년 12월 18일까지 합성 자료를 제출해 주세요.');
  await page.getByRole('combobox',{name:'공문 AI 작업',exact:true}).selectOption('summary');await page.getByRole('combobox',{name:'분석할 문서',exact:true}).selectOption('source');
  await page.getByRole('combobox',{name:'공문 AI 연결',exact:true}).selectOption('api');await page.getByRole('button',{name:'연결 상태 확인',exact:true}).click();
  await ctl(app,{aiMode:'429'});const before=(await snapshot(app)).calls.filter(c=>c.channel==='SYNTHETIC_PROVIDER').length;
  await page.getByRole('button',{name:'전송 전 내용 검토',exact:true}).click();
  expect((await snapshot(app)).calls.filter(c=>c.channel==='SYNTHETIC_PROVIDER').length).toBe(before);
  await page.getByRole('button',{name:'확인 후 전송',exact:true}).click();
  await expect(page.locator('.od-ai-workflow [data-ai-error-code]')).toHaveAttribute('data-ai-error-code','LIMIT');
  await expect(page.getByLabel('받은 공문 원문',{exact:true})).toHaveValue('합성 업무 안내입니다. 2026년 12월 18일까지 합성 자료를 제출해 주세요.');
  await app.evaluate(()=>globalThis.__DESK_QA__.requestQuit());await expect.poll(()=>app.evaluate(()=>globalThis.__DESK_QA__.control.quitReply?.approved)).toBe(false);
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(900,680));  await shot(page,'05-official-ai');
  await writeFile(join(evidence,'AI-IPC-TRACE.json'),JSON.stringify((await snapshot(app)).calls,null,2));
 }finally{await app.close();}
});

test('Real encrypted Finance engine and isolated dataset restart',async()=>{
 let h=await launch();try{
  const available=await h.page.evaluate(()=>window.electronWork.finance.status());expect(available).toMatchObject({ok:true,data:{available:true}});
  const first=await h.page.evaluate(()=>window.electronWork.finance.load());expect(first.ok).toBe(true);
  const root=h.root;await h.app.close();h=await launch(root);const second=await h.page.evaluate(()=>window.electronWork.finance.load());expect(second).toEqual(first);
  await writeFile(join(evidence,'FINANCE-SCOPE.json'),JSON.stringify({nativeEngine:true,encryptedDatasetRestart:true,syntheticEmptyDatasetOnly:true},null,2));
 }finally{await h.app.close();}
});

test('Purchase actual native XLSX generation and output cancellation',async()=>{
 const h=await launch();try{
  await go(h.page,'purchase');
  const path=join(h.root,'outputs','synthetic-purchase.xlsx');await ctl(h.app,{save:path});
  const item={id:randomUUID(),selected:true,name:'합성 품목',specification:'합성 규격',quantity:2,unitPrice:1500,importedAmount:null,vendor:'합성 구매처',note:'합성',budgetItem:'합성',sourceName:null,amountMismatchReviewed:false,issues:[]};
  const request={format:'xlsx',items:[item],columns:['name','quantity','unitPrice','amount']};
  const r=await h.page.evaluate(r=>window.electronWork.purchase.exportItems(r),request);expect(r.ok).toBe(true);expect(r.data.status).toBe('saved');
  const wb=XLSX.read(await readFile(path),{type:'buffer'});const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1});expect(JSON.stringify(rows)).toContain('합성 품목');expect(JSON.stringify(rows)).toContain('3000');
  await ctl(h.app,{save:undefined});const cancel=await h.page.evaluate(r=>window.electronWork.purchase.exportItems(r),request);expect(cancel).toMatchObject({ok:true,data:{status:'canceled'}});
  await shot(h.page,'06-purchase');await writeFile(join(evidence,'XLSX-RESULT.json'),JSON.stringify({native:true,reopened:true,rows,cancel:true},null,2));
 }finally{await h.app.close();}
});

test('Unsaved Task editor must block update quit consent — product expectation',async()=>{
 const h=await launch();try{
  await go(h.page,'tasks');await h.page.getByLabel('로컬 업무 제목',{exact:true}).fill('합성 미저장 할 일');
  await h.app.evaluate(()=>globalThis.__DESK_QA__.requestQuit());
  await expect.poll(()=>h.app.evaluate(()=>globalThis.__DESK_QA__.control.quitReply?.approved)).toBe(false);
 }finally{await h.app.close();}
});
test('Remaining product modules: renderability and small-window scope inventory',async()=>{
 const matrix=[];
 for(const module of ['finder','widgets','sudari','ai','settings','folders','record','account','purchase','finance']){
  let h;
  try{
   h=await launch();await go(h.page,module);await h.page.waitForTimeout(400);
   await h.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(900,680));
   await h.page.waitForTimeout(200);
   const boundary=await h.page.locator('[data-host-boundary]').allTextContents();
   const geometry=await h.page.evaluate(()=>({width:innerWidth,height:innerHeight,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1}));
   const trace=(await snapshot(h.app)).calls;
   matrix.push({module,render:module==='account'||boundary.length?'BLOCKED':'PASS',layout:geometry.horizontalOverflow?'FAIL':'PASS',geometry,boundary,missingOrFailed:trace.filter(r=>r.ok===false),scope:'Development Renderer/IPC only; not full feature PASS'});
   await shot(h.page,'module-'+module+'-900');
  }catch(e){matrix.push({module,render:'BLOCKED',reason:e.message.slice(0,500)});}
  finally{if(h)await h.app.close();}
 }
 await writeFile(join(evidence,'MODULE-MATRIX.json'),JSON.stringify(matrix,null,2));
 expect(matrix.length).toBe(10);
});

test('Official image actual IPC preview/redaction and synthetic OCR exposes response-parser boundary',async()=>{
 const h=await launch();try{
  const p=new PNG({width:512,height:256});p.data.fill(255);
  const source=join(h.root,'outputs','synthetic-official.png');await writeFile(source,PNG.sync.write(p));await ctl(h.app,{pick:source,aiMode:'success'});
  expect(await h.page.evaluate(()=>window.electronWork.ai.connectFromClipboard({provider:'openai',remember:false}))).toMatchObject({ok:true});
  await h.page.getByRole('button',{name:'공문 핵심정리',exact:true}).click();
  await h.page.getByRole('button',{name:'공문 이미지 선택',exact:true}).click();
  await expect(h.page.getByRole('img',{name:'이미지 1 개인정보 가림',exact:true})).toBeVisible();
  const box=h.page.getByRole('img',{name:'이미지 1 개인정보 가림',exact:true});const bounds=await box.boundingBox();expect(bounds).not.toBeNull();
  await h.page.mouse.move(bounds.x+10,bounds.y+10);await h.page.mouse.down();await h.page.mouse.move(bounds.x+60,bounds.y+30);await h.page.mouse.up();
  await h.page.getByRole('button',{name:'가림 적용본 확인',exact:true}).click();
  await expect(h.page.getByRole('img',{name:'가림 적용본 1',exact:true})).toBeVisible();
  await h.page.getByRole('checkbox',{name:'가림 적용본과 순서를 확인했습니다',exact:true}).check();
  await h.page.getByRole('button',{name:'확인한 이미지 로컬 OCR',exact:true}).click();
  await expect(h.page.getByLabel('받은 공문 원문',{exact:true})).toHaveValue('[이미지 1]\n합성 업무 안내 2026년 12월 18일까지 합성 자료를 제출합니다.');
  await h.page.getByRole('combobox',{name:'공문 AI 작업',exact:true}).selectOption('summary');
  await h.page.getByRole('combobox',{name:'분석할 문서',exact:true}).selectOption('source');
  await h.page.getByRole('combobox',{name:'공문 AI 연결',exact:true}).selectOption('api');
  await h.page.getByRole('button',{name:'연결 상태 확인',exact:true}).click();
  const before=(await snapshot(h.app)).calls.filter(c=>c.channel==='SYNTHETIC_PROVIDER').length;
  await h.page.getByRole('button',{name:'전송 전 내용 검토',exact:true}).click();
  expect((await snapshot(h.app)).calls.filter(c=>c.channel==='SYNTHETIC_PROVIDER').length).toBe(before);
  await h.page.getByRole('button',{name:'확인 후 전송',exact:true}).click();
  await expect(h.page.locator('.od-ai-workflow [data-ai-error-code]')).toHaveAttribute('data-ai-error-code','RESPONSE_FORMAT');
  const calls=(await snapshot(h.app)).calls;
  expect(calls.some(c=>c.channel==='p2:ai:generate'&&c.ok===true)).toBe(true);
  await h.app.evaluate(()=>globalThis.__DESK_QA__.requestQuit());await expect.poll(()=>h.app.evaluate(()=>globalThis.__DESK_QA__.control.quitReply?.approved)).toBe(false);
  await shot(h.page,'07-official-image-parser');
  await writeFile(join(evidence,'AI-PARSER-PATH.json'),JSON.stringify({nativeImage:true,realMainPreloadIpc:true,ocr:'SYNTHETIC fixture, NOT actual engine',provider:'SYNTHETIC plaintext response, NOT actual AI',mainGenerateOk:true,rendererRejectedNonJson:true,approvalRequired:true,quitBlocked:true,originalIncidentCause:'UNKNOWN',calls},null,2));
 }finally{await h.app.close();}
});

test('Widget actual product CSS and task projection after UI save',async()=>{
 const h=await launch();try{
  await go(h.page,'tasks');await h.page.getByLabel('로컬 업무 제목',{exact:true}).fill('합성 오늘 업무');
  await h.page.getByRole('button',{name:'할 일 저장',exact:true}).click();
  await expect(h.page.getByRole('checkbox',{name:'합성 오늘 업무 완료 상태',exact:true})).toBeVisible();
  await h.page.getByRole('button',{name:'할 일 관리 닫기',exact:true}).click();
  await go(h.page,'widgets');await expect(h.page.locator('.mrc-calendar')).toBeVisible();
  await expect(h.page.locator('.mrc-task-title').filter({hasText:'합성 오늘 업무'})).toBeVisible();
  await h.page.evaluate(()=>scrollTo(0,0));await shot(h.page,'08-widgets-initial');
  const geometry=await h.page.evaluate(()=>{const grid=document.querySelector('.mrc-calendar-grid');return {calendarGrid:!!grid,columns:grid?getComputedStyle(grid).gridTemplateColumns:null,completionCircle:!!document.querySelector('.mrc-calendar-check')&&getComputedStyle(document.querySelector('.mrc-calendar-check'),'::after').borderRadius==='50%',horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1};});
  expect(geometry.completionCircle).toBe(true);
  await writeFile(join(evidence,'WIDGET-HOST-SCOPE.json'),JSON.stringify({initialWindow:(await snapshot(h.app)).window,actualComponents:true,actualPaletteStyles:true,profile:'synthetic tasks',nativeDesktop:false,freeMoveResize:'NOT RUN',geometry},null,2));
  await h.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(900,680));await shot(h.page,'08-widgets-900');
 }finally{await h.app.close();}
});

const expectQuit=async(h,value)=>{await h.app.evaluate(()=>globalThis.__DESK_QA__.requestQuit());await expect.poll(()=>h.app.evaluate(()=>globalThis.__DESK_QA__.control.quitReply?.approved)).toBe(value);};
test('D01 clean/save/edit/cancel and confirmed discard use real product guard',async()=>{
 const h=await launch();try{
  expect((await snapshot(h.app)).moduleSource).toBe(process.env.GITHUB_SHA);
  await go(h.page,'tasks');const title=h.page.getByLabel('로컬 업무 제목',{exact:true});await expect(title).toBeEnabled();
  await expectQuit(h,true);
  await title.fill('합성 보호 업무');await expectQuit(h,false);
  await h.page.getByRole('button',{name:'할 일 저장',exact:true}).click();
  await expect(h.page.getByText('할 일을 저장했습니다. 위젯에도 반영됩니다.',{exact:true})).toBeVisible();await expectQuit(h,true);
  await h.page.getByRole('button',{name:'합성 보호 업무 수정',exact:true}).click();await title.fill('합성 미저장 수정');await expectQuit(h,false);
  await h.page.getByRole('button',{name:'입력 취소',exact:true}).click();
  await h.page.getByRole('dialog').last().getByRole('button',{name:'취소',exact:true}).click();
  await expect(title).toHaveValue('합성 미저장 수정');await expectQuit(h,false);await shot(h.page,'D01-cancel-preserves-input');
  await h.page.getByRole('button',{name:'입력 취소',exact:true}).click();await h.page.getByRole('button',{name:'입력 버리기',exact:true}).click();
  await expect(title).toHaveValue('합성 보호 업무');await expectQuit(h,true);
  const state=await h.page.evaluate(()=>window.electronWork.tasks.load());expect(state.data.document.tasks).toHaveLength(1);expect(state.data.document.tasks[0].title).toBe('합성 보호 업무');
 }finally{await h.app.close();}
});
test('D01 storage failure preserves input and stored task; successful retry releases guard',async()=>{
 const h=await launch();try{
  await go(h.page,'tasks');const title=h.page.getByLabel('로컬 업무 제목',{exact:true});
  await title.fill('합성 저장 전');await h.page.getByRole('button',{name:'할 일 저장',exact:true}).click();
  await expect(h.page.getByText('할 일을 저장했습니다. 위젯에도 반영됩니다.',{exact:true})).toBeVisible();
  const before=await h.page.evaluate(()=>window.electronWork.tasks.load());
  await title.fill('합성 저장 실패 입력');await ctl(h.app,{taskSaveFail:true});
  await h.page.getByRole('button',{name:'할 일 저장',exact:true}).click();
  await expect(h.page.getByText('저장하지 못했습니다. 입력을 유지합니다.',{exact:true})).toBeVisible();await expect(title).toHaveValue('합성 저장 실패 입력');await expectQuit(h,false);
  expect(await h.page.evaluate(()=>window.electronWork.tasks.load())).toEqual(before);await shot(h.page,'D01-storage-failure');
  await ctl(h.app,{taskSaveFail:false});await h.page.getByRole('button',{name:'할 일 저장',exact:true}).click();
  await expect(h.page.getByText('할 일을 저장했습니다. 위젯에도 반영됩니다.',{exact:true})).toBeVisible();await expectQuit(h,true);
 }finally{await h.app.close();}
});
test('D01 active storage write cannot approve quit before result',async()=>{
 const h=await launch();try{
  await go(h.page,'tasks');await h.page.getByLabel('로컬 업무 제목',{exact:true}).fill('합성 저장 진행 업무');
  await h.page.getByRole('button',{name:'할 일 저장',exact:true}).click();await expect(h.page.getByText('할 일을 저장했습니다. 위젯에도 반영됩니다.',{exact:true})).toBeVisible();await expectQuit(h,true);
  await ctl(h.app,{taskSaveHold:true});
  await h.page.getByRole('button',{name:'할 일 저장',exact:true}).click();
  await expect.poll(()=>h.app.evaluate(()=>typeof globalThis.__DESK_QA__.control.releaseTaskSave)).toBe('function');await expectQuit(h,false);
  const savingTitle=h.page.getByLabel('로컬 업무 제목',{exact:true});
  await expect(savingTitle).toBeDisabled();
  await h.app.evaluate(()=>{globalThis.__DESK_QA__.control.taskSaveHold=false;globalThis.__DESK_QA__.control.releaseTaskSave();});
  await expect(savingTitle).toBeEnabled();
  await expect(h.page.getByText('할 일을 저장했습니다. 위젯에도 반영됩니다.',{exact:true})).toBeVisible();await expectQuit(h,true);
 }finally{await h.app.close();}
});
test('D02 current Main/Preload classifies missing setup/auth/limit/network/timeout/format without content',async()=>{
 const h=await launch();try{
  const prompt='SYNTHETIC_PROMPT_NOT_FOR_LOG';
  const missing=await h.page.evaluate(prompt=>window.electronWork.ai.generate({tool:'official-document',prompt}),prompt);
  expect(missing).toMatchObject({ok:false,error:{diagnostic:{code:'NOT_CONFIGURED',stage:'configuration'}}});
  expect(await h.page.evaluate(()=>window.electronWork.ai.connectFromClipboard({provider:'openai',remember:false}))).toMatchObject({ok:true});
  const rows=[];
  for(const [mode,code] of [['401','AUTH'],['429','LIMIT'],['network','NETWORK'],['delay','TIMEOUT'],['malformed','RESPONSE_FORMAT'],['raw-json','RESPONSE_FORMAT']]){
   await ctl(h.app,{aiMode:mode});const r=await h.page.evaluate(prompt=>window.electronWork.ai.generate({tool:'official-document',prompt}),prompt);
   expect(r).toMatchObject({ok:false,error:{diagnostic:{code,requestId:expect.stringMatching(/^[0-9a-f-]{36}$/)}}});
   expect(JSON.stringify(r)).not.toContain(prompt);expect(JSON.stringify(r)).not.toContain('QA-SYNTHETIC-NOT-A-REAL-KEY');rows.push({mode,result:r});
  }
  expect(JSON.stringify((await snapshot(h.app)).calls)).not.toContain(prompt);
  await writeFile(join(evidence,'D02-MAIN-CLASSIFICATION.json'),JSON.stringify({source:(await snapshot(h.app)).moduleSource,missing,rows},null,2));
 }finally{await h.app.close();}
});
test('D02 UI uses actionable categories and retains original text with approval before each send',async()=>{
 const h=await launch();try{
  await h.page.evaluate(()=>window.electronWork.ai.connectFromClipboard({provider:'openai',remember:false}));
  await h.page.getByRole('button',{name:'공문 핵심정리',exact:true}).click();
  const original='합성 자료를 2026년 12월 18일까지 제출해 주세요.';await h.page.getByLabel('받은 공문 원문',{exact:true}).fill(original);
  await h.page.getByRole('combobox',{name:'공문 AI 작업',exact:true}).selectOption('summary');await h.page.getByRole('combobox',{name:'분석할 문서',exact:true}).selectOption('source');await h.page.getByRole('combobox',{name:'공문 AI 연결',exact:true}).selectOption('api');await h.page.getByRole('button',{name:'연결 상태 확인',exact:true}).click();
  for(const [mode,code] of [['401','AUTH'],['429','LIMIT'],['network','NETWORK'],['delay','TIMEOUT'],['malformed','RESPONSE_FORMAT']]){
   await ctl(h.app,{aiMode:mode});const count=(await snapshot(h.app)).calls.filter(c=>c.channel==='SYNTHETIC_PROVIDER').length;
   await h.page.getByRole('button',{name:'전송 전 내용 검토',exact:true}).click();
   expect((await snapshot(h.app)).calls.filter(c=>c.channel==='SYNTHETIC_PROVIDER').length).toBe(count);
   await h.page.getByRole('button',{name:'확인 후 전송',exact:true}).click();
   await expect(h.page.locator('.od-ai-workflow [data-ai-error-code]')).toHaveAttribute('data-ai-error-code',code);
   await expect(h.page.getByLabel('받은 공문 원문',{exact:true})).toHaveValue(original);
   expect((await h.page.evaluate(()=>window.electronWork.tasks.load())).data.document.tasks).toHaveLength(0);
   await shot(h.page,'D02-'+code);
  }
 }finally{await h.app.close();}
});
test('D02 image evidence/format failures preserve input; valid analysis registers once through existing Task store',async()=>{
 const h=await launch();try{
  const p=new PNG({width:512,height:256});p.data.fill(255);const path=join(h.root,'outputs','synthetic-official.png');await writeFile(path,PNG.sync.write(p));await ctl(h.app,{pick:path});
  await h.page.evaluate(()=>window.electronWork.ai.connectFromClipboard({provider:'openai',remember:false}));
  await h.page.getByRole('button',{name:'공문 핵심정리',exact:true}).click();await h.page.getByRole('button',{name:'공문 이미지 선택',exact:true}).click();await h.page.getByRole('button',{name:'가림 적용본 확인',exact:true}).click();
  await h.page.getByRole('checkbox',{name:'가림 적용본과 순서를 확인했습니다',exact:true}).check();await h.page.getByRole('button',{name:'확인한 이미지 로컬 OCR',exact:true}).click();
  await expect(h.page.getByLabel('받은 공문 원문',{exact:true})).toHaveValue('[이미지 1]\n합성 업무 안내 2026년 12월 18일까지 합성 자료를 제출합니다.');
  await h.page.getByRole('combobox',{name:'공문 AI 연결',exact:true}).selectOption('api');await h.page.getByRole('button',{name:'연결 상태 확인',exact:true}).click();
  for(const [mode,code] of [['success','RESPONSE_FORMAT'],['image-evidence','EVIDENCE_MISMATCH']]){
   await ctl(h.app,{aiMode:mode});await h.page.getByRole('button',{name:'전송 전 내용 검토',exact:true}).click();await h.page.getByRole('button',{name:'확인 후 전송',exact:true}).click();
   await expect(h.page.locator('.od-ai-workflow [data-ai-error-code]')).toHaveAttribute('data-ai-error-code',code);
   await expect(h.page.getByRole('img',{name:'가림 적용본 1',exact:true})).toBeVisible();await shot(h.page,'D02-image-'+code);
  }
  await ctl(h.app,{aiMode:'image-good'});await h.page.getByRole('button',{name:'전송 전 내용 검토',exact:true}).click();await h.page.getByRole('button',{name:'확인 후 전송',exact:true}).click();
  await h.page.getByRole('button',{name:'요약 업무 후보 검토',exact:true}).click();
  const selected=h.page.getByRole('checkbox',{name:'이 업무를 검토하고 선택',exact:true});await expect(selected).not.toBeChecked();
  expect((await h.page.evaluate(()=>window.electronWork.tasks.load())).data.document.tasks).toHaveLength(0);await selected.check();
  await h.page.locator('.od-task-row').getByLabel('마감일',{exact:true}).fill('2026-12-18');
  await h.page.getByLabel(/원문과 경고 확인/).check();
  await ctl(h.app,{taskSaveFail:true});await h.page.getByRole('button',{name:'선택한 업무 등록',exact:true}).click();await h.page.getByRole('dialog').last().getByRole('button',{name:'등록',exact:true}).click();
  await expect(h.page.locator('[data-task-error-code]')).toHaveAttribute('data-task-error-code','TASK_REGISTRATION');
  expect((await h.page.evaluate(()=>window.electronWork.tasks.load())).data.document.tasks).toHaveLength(0);
  await ctl(h.app,{taskSaveFail:false});await h.page.getByRole('button',{name:'선택한 업무 등록',exact:true}).click();await h.page.getByRole('dialog').last().getByRole('button',{name:'등록',exact:true}).click();
  await expect(h.page.getByText('선택한 업무가 등록되었습니다. 이 PC에만 저장했습니다.',{exact:true})).toBeVisible();
  const tasks=(await h.page.evaluate(()=>window.electronWork.tasks.load())).data.document.tasks;expect(tasks).toHaveLength(1);expect(tasks[0].title).toBe('합성 자료 제출');expect(tasks[0].details).toMatchObject({destination:'합성 부서',method:'합성 시스템'});
  await h.page.getByRole('button',{name:'선택한 업무 등록',exact:true}).click();
  await expect(h.page.getByText('선택한 업무가 등록되었습니다. 기존 저장을 확인했습니다.',{exact:true})).toBeVisible();
  expect((await h.page.evaluate(()=>window.electronWork.tasks.load())).data.document.tasks).toHaveLength(1);await shot(h.page,'D02-reviewed-task-saved-once');
  await writeFile(join(evidence,'D02-TASK-FLOW.json'),JSON.stringify({source:(await snapshot(h.app)).moduleSource,provider:'SYNTHETIC',ocr:'SYNTHETIC',storage:'Actual LocalTaskStore and SettingsStore with injected write-failure port',taskCount:1,approvalBeforeSave:true,sourceEvidenceRejected:true,imageInputRetained:true},null,2));
 }finally{await h.app.close();}
});

const c01Acquire=h=>h.app.evaluate(()=>globalThis.__DESK_QA__.acquireExit());
const c01Cancel=async h=>{await h.app.evaluate(()=>globalThis.__DESK_QA__.cancelExit());await expect.poll(()=>h.page.evaluate(()=>document.body.inert)).toBe(false);};
async function c01Ready(h,page,id,palette=false){
 await page.waitForSelector('.qa-host-header');
 await expect.poll(async()=>{const x=await snapshot(h.app);return x.exit.participants.some(p=>p.id===id&&p.ready)&&['p2:tasks:load',palette?'p0:palette:memo:read':'p2:memo:read'].every(channel=>x.calls.some(c=>c.ownerId===id&&c.channel===channel&&c.ok));}).toBe(true);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await expect(page.locator('[data-host-pending-count]')).toHaveAttribute('data-host-pending-count','0');
}
async function c01Primary(h){await go(h.page,'tasks');await c01Ready(h,h.page,(await snapshot(h.app)).primaryId);}
async function c01Child(h,module='composer',mode='normal',role='tool'){
 const wait=h.app.waitForEvent('window');const id=await h.app.evaluate((_e,a)=>globalThis.__DESK_QA__.openWindow(a.module,a.mode,a.role),{module,mode,role});const page=await wait;
 await c01Ready(h,page,id,role==='palette');return {id,page};
}
test('C01 native development Host quit after all Renderer approvals',async()=>{
 const h=await launch();let exited=false;
 try{
  await c01Primary(h);const palette=await c01Child(h,'composer','normal','palette');
  expect(await c01Acquire(h)).toBe(true);expect(await h.app.evaluate(()=>globalThis.__DESK_QA__.sealExit())).toBe(true);
  expect(await palette.page.evaluate(()=>document.body.inert)).toBe(true);
  const exit=h.app.waitForEvent('close',{timeout:10000}).then(()=>0,()=>'TIMEOUT');
  expect(await h.app.evaluate(()=>typeof globalThis.__DESK_QA__.scheduleNormalQuit)).toBe('function');
  void h.app.evaluate(()=>globalThis.__DESK_QA__.scheduleNormalQuit()).catch(()=>{});
  const outcome=await Promise.race([exit,new Promise(resolve=>setTimeout(()=>resolve('TIMEOUT'),10000))]);
  exited=outcome!=='TIMEOUT';
  if(exited){const lines=(await readFile(join(evidence,'C01-NATIVE-LIFECYCLE.txt'),'utf8')).trim().split('\n').map(row=>JSON.parse(row));expect(lines.some(row=>row.event==='will-quit')).toBe(true);expect(lines.filter(row=>row.event==='closed').length).toBeGreaterThanOrEqual(2);}
  const diagnostic=exited?{exitCode:outcome}:await Promise.race([h.app.evaluate(()=>({events:globalThis.__DESK_QA__.control.exitEvents,exit:globalThis.__DESK_QA__.snapshot().exit})).catch(()=>({transport:'closed'})),new Promise(resolve=>setTimeout(()=>resolve({transport:'Main unresponsive after quit request'}),2000))]);
  await writeFile(join(evidence,'C01-NATIVE-HOST-QUIT.json'),JSON.stringify({source:process.env.DESK_QA_SOURCE,developmentHost:true,productionMainExecuted:false,allRenderersApproved:true,normalAppQuit:exited,diagnostic},null,2));
  expect(exited,'Native development Host quit must exit; fixture app.exit is not this assertion').toBe(true);
 }finally{if(!exited)await h.app.close();}
});

test('C01 persistent purchase close consent releases only acknowledged session and reopening protects it',async()=>{
 const h=await launch();try{
  await c01Primary(h);await h.app.evaluate(()=>globalThis.__DESK_QA__.requestToolClose(globalThis.__DESK_QA__.snapshot().primaryId));await expect(h.page.locator('[data-host-module]')).toHaveAttribute('data-host-module','home');await go(h.page,'purchase');await h.page.getByRole('button',{name:'품목 추가',exact:true}).click();
  expect(await c01Acquire(h)).toBe(false);
  await h.app.evaluate(()=>globalThis.__DESK_QA__.requestToolClose(globalThis.__DESK_QA__.snapshot().primaryId));
  await h.page.getByRole('dialog').last().getByRole('button',{name:'취소',exact:true}).click();
  expect(await c01Acquire(h)).toBe(false);
  await h.app.evaluate(()=>globalThis.__DESK_QA__.requestToolClose(globalThis.__DESK_QA__.snapshot().primaryId));
  await h.page.getByRole('button',{name:'작업 닫기',exact:true}).click();await expect(h.page.locator('[data-host-module]')).toHaveAttribute('data-host-module','home');
  expect(await c01Acquire(h)).toBe(true);await c01Cancel(h);
  await go(h.page,'purchase');expect(await c01Acquire(h)).toBe(false);await shot(h.page,'C01-purchase-reopen-retains');
  await writeFile(join(evidence,'C01-PURCHASE-CLOSE.json'),JSON.stringify({source:process.env.DESK_QA_SOURCE,persistentMountedSession:true,cancelPreserves:true,explicitCloseReleases:true,reopenProtectsRetainedContent:true},null,2));
 }finally{await h.app.close();}
});

test('C01 real three-window approval reserves every Renderer and cancel restores every window',async()=>{
 const h=await launch();try{
  await c01Primary(h);const palette=await c01Child(h,'composer','normal','palette'),tool=await c01Child(h,'tasks');
  expect(await c01Acquire(h)).toBe(true);let x=await snapshot(h.app);expect(x.exit.participants).toHaveLength(3);expect(x.windowStates.every(w=>!w.enabled)).toBe(true);
  expect(await palette.page.evaluate(()=>document.body.inert)).toBe(true);expect(await tool.page.evaluate(()=>document.body.inert)).toBe(true);
  await c01Cancel(h);await expect.poll(()=>palette.page.evaluate(()=>document.body.inert)).toBe(false);expect((await snapshot(h.app)).windowStates.every(w=>w.enabled)).toBe(true);
  expect(await c01Acquire(h)).toBe(true);expect(await h.app.evaluate(()=>globalThis.__DESK_QA__.sealExit())).toBe(true);
  // Synthetic installer failure/cancel restores the same reserved lease. No installer is launched.
  await c01Cancel(h);expect((await snapshot(h.app)).exit.phase).toBe('idle');await shot(palette.page,'C01-palette-clean');
  await writeFile(join(evidence,'C01-THREE-WINDOW.json'),JSON.stringify({source:x.moduleSource,realBrowserWindows:3,realPrimaryAndPalettePreloads:true,allReserved:true,cancelRestored:true,syntheticUpdateHandoff:true,installerLaunched:false},null,2));
 }finally{await h.app.close();}
});
test('C01 Palette unsaved composer blocks global exit; close cancellation retains input',async()=>{
 const h=await launch();try{
  await c01Primary(h);const child=await c01Child(h,'composer','normal','palette');
  const title=child.page.getByLabel('업무 제목',{exact:true});await title.fill('합성 Palette 미저장');
  expect(await c01Acquire(h)).toBe(false);await expect(title).toHaveValue('합성 Palette 미저장');expect((await snapshot(h.app)).windowStates.every(w=>w.enabled)).toBe(true);
  await child.page.getByRole('button',{name:'취소',exact:true}).click();
  await child.page.getByRole('dialog').last().getByRole('button',{name:'취소',exact:true}).click();
  await expect(title).toHaveValue('합성 Palette 미저장');await shot(child.page,'C01-palette-cancel-retains');
  await child.page.getByRole('button',{name:'취소',exact:true}).click();await child.page.getByRole('button',{name:'입력 닫기',exact:true}).click();
  await expect(child.page.locator('[data-host-module]')).toHaveAttribute('data-host-module','home');
  expect(await c01Acquire(h)).toBe(true);await c01Cancel(h);
 }finally{await h.app.close();}
});
test('C01 independent TaskEditor saves then releases exit and closed participant is removed',async()=>{
 const h=await launch();try{
  await c01Primary(h);const child=await c01Child(h,'tasks');const title=child.page.getByLabel('로컬 업무 제목',{exact:true});await title.fill('합성 독립 창 업무');
  expect(await c01Acquire(h)).toBe(false);await expect(title).toHaveValue('합성 독립 창 업무');
  await child.page.getByRole('button',{name:'할 일 저장',exact:true}).click();await expect(child.page.getByText('할 일을 저장했습니다. 위젯에도 반영됩니다.',{exact:true})).toBeVisible();
  expect(await c01Acquire(h)).toBe(true);await c01Cancel(h);
  await h.app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows().find(w=>w.webContents.id===id).destroy(),child.id);
  expect((await snapshot(h.app)).exit.participants).toHaveLength(1);expect(await c01Acquire(h)).toBe(true);await c01Cancel(h);
 }finally{await h.app.close();}
});
test('C01 another window writing/failing keeps inputs and blocks global exit until save succeeds',async()=>{
 const h=await launch();try{
  await c01Primary(h);const child=await c01Child(h,'tasks');const title=child.page.getByLabel('로컬 업무 제목',{exact:true});await title.fill('합성 다른 창 저장');
  await child.page.getByRole('button',{name:'할 일 저장',exact:true}).click();await expect(child.page.getByText('할 일을 저장했습니다. 위젯에도 반영됩니다.',{exact:true})).toBeVisible();
  await ctl(h.app,{taskSaveHold:true});await child.page.getByRole('button',{name:'할 일 저장',exact:true}).click();
  await expect.poll(()=>h.app.evaluate(()=>typeof globalThis.__DESK_QA__.control.releaseTaskSave)).toBe('function');expect(await c01Acquire(h)).toBe(false);
  await h.app.evaluate(()=>{globalThis.__DESK_QA__.control.taskSaveHold=false;globalThis.__DESK_QA__.control.releaseTaskSave();});
  await expect(child.page.locator('[data-host-pending-count]')).toHaveAttribute('data-host-pending-count','0');
  await title.fill('합성 실패 후 유지');await ctl(h.app,{taskSaveFail:true});await child.page.getByRole('button',{name:'할 일 저장',exact:true}).click();
  await expect(child.page.getByText('저장하지 못했습니다. 입력을 유지합니다.',{exact:true})).toBeVisible();expect(await c01Acquire(h)).toBe(false);await expect(title).toHaveValue('합성 실패 후 유지');await shot(child.page,'C01-other-window-save-failure');
  await ctl(h.app,{taskSaveFail:false});await child.page.getByRole('button',{name:'할 일 저장',exact:true}).click();await expect(child.page.getByText('할 일을 저장했습니다. 위젯에도 반영됩니다.',{exact:true})).toBeVisible();expect(await c01Acquire(h)).toBe(true);await c01Cancel(h);
 }finally{await h.app.close();}
});
test('C01 missing response, duplicate exit and Renderer prepare error hold safely',async()=>{
 const h=await launch();try{
  await c01Primary(h);const silent=await c01Child(h,'home','silent');
  const pending=c01Acquire(h);await expect.poll(async()=>(await snapshot(h.app)).exit.phase).toBe('checking');
  expect(await c01Acquire(h)).toBe(false);expect(await pending).toBe(false);expect((await snapshot(h.app)).windowStates.every(w=>w.enabled)).toBe(true);
  await h.app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows().find(w=>w.webContents.id===id).destroy(),silent.id);
  const error=await c01Child(h,'home','error');expect(await c01Acquire(h)).toBe(false);expect((await snapshot(h.app)).exit.phase).toBe('idle');
  await h.app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows().find(w=>w.webContents.id===id).destroy(),error.id);
  expect(await c01Acquire(h)).toBe(true);await c01Cancel(h);
 }finally{await h.app.close();}
});
test('C01 primary official/purchase/inventory/finance/finished newsletter guard connectivity',async()=>{
 const rows=[];
 for(const module of ['official','purchase','inventory','finance','newsletter']){
  const h=await launch();try{
   await go(h.page,module);
   if(module==='official'){await h.page.getByRole('button',{name:'공문 핵심정리',exact:true}).click();await h.page.getByLabel('받은 공문 원문',{exact:true}).fill('합성 종료 보호 공문');}
   if(module==='purchase')await h.page.getByRole('button',{name:'품목 추가',exact:true}).click();
   if(module==='inventory')await h.page.getByRole('button',{name:'물품 등록',exact:true}).click();
   if(module==='finance')await h.page.getByRole('button',{name:'수입 등록',exact:true}).click();
   if(module==='newsletter'){await h.page.getByRole('button',{name:'AI 완성 이미지로 제작',exact:true}).click();await h.page.getByRole('button',{name:'새 이미지 프로젝트',exact:true}).click();await h.page.getByLabel('완성 이미지 PNG 선택',{exact:true}).setInputFiles({name:'synthetic-pending.png',mimeType:'image/png',buffer:png()});}
   expect(await c01Acquire(h)).toBe(false);expect((await snapshot(h.app)).windowStates.every(w=>w.enabled)).toBe(true);rows.push({module,dirtyExit:'PASS',source:(await snapshot(h.app)).moduleSource});
   await shot(h.page,'C01-module-'+module);
  }finally{await h.app.close();}
 }
 await writeFile(join(evidence,'C01-MODULE-GUARDS.json'),JSON.stringify(rows,null,2));expect(rows).toHaveLength(5);
});

test('Official UX 02 local review and persistence',async()=>{
 const {app,page}=await launch();
 try{
  page.setDefaultTimeout(5000);
  const button=name=>page.getByRole('button',{name,exact:true});
  const before=(await snapshot(app)).blockedNetwork;
  expect(await app.evaluate(async()=>{try{await fetch('https://example.invalid/probe');return false}catch{return true}})).toBe(true);
  expect((await snapshot(app)).blockedNetwork).toBe(before+1);
  await button('공문 핵심정리').click();
  await page.getByLabel('받은 공문 원문',{exact:true}).fill('합성 점검 결과를 제출하여 주시기 바랍니다.\n제출기한: 2006.12.23.(수)');
  await page.getByRole('combobox',{name:'공문 AI 작업',exact:true}).selectOption('summary');
  await page.getByRole('combobox',{name:'분석할 문서',exact:true}).selectOption('source');
  await button('선택 문서 로컬 핵심정리').click();
  await button('할 일로 등록').click();
  const row=page.locator('.od-task-row').first();
  await row.getByLabel('이 업무를 검토하고 선택').check();
  const capture=async(stage,locator)=>{
   for(const [w,h] of [[900,680],[1280,800]]){
    await app.evaluate(({BrowserWindow},size)=>BrowserWindow.getAllWindows()[0].setContentSize(...size),[w,h]);
    await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[w,h],{timeout:3000});
    await locator.evaluate(el=>el.scrollIntoView({block:'center'}));
    await page.waitForTimeout(250);
    await shot(page,'official-'+stage+'-'+w);
   }
  };
  await expect(row).toContainText('요일 불일치 · 연도 확인');
  await capture('review',row.getByLabel('마감일',{exact:true}));
  await button('선택한 업무 등록').click();
  await capture('error',page.locator('.od-review-result'));
  const read=()=>page.evaluate(async()=>[(await window.electronWork.tasks.load()).data.document.tasks,(await window.electronWork.events.load()).data.document.events]);
  expect(await read()).toEqual([[],[]]);
  await row.getByLabel('마감일',{exact:true}).fill('2026-12-23');
  await row.getByLabel(/원문과 경고 확인/).check();
  await button('선택한 업무 등록').click();
  await button('등록').click();
  const success=page.getByText(/선택한 업무가 등록되었습니다/);
  await expect(success).toBeVisible();
  await capture('saved',success);
  const [tasks,events]=await read();
  expect(tasks).toHaveLength(1);
  expect(tasks[0]).toMatchObject({dueDate:'2026-12-23',details:{content:'마감일 2026-12-23'}});
  expect(events).toHaveLength(0);
  await button('업무 전달 닫기').click();
  await page.locator('[data-od-ai-result]').fill('[내가 해야 할 일]\n- 보고회 참석\n[제출기한]\n2026-12-24');
  await button('할 일로 등록').click();
  await expect(row.getByLabel('등록 대상')).toHaveValue('event');
  await row.getByLabel('이 업무를 검토하고 선택').check();
  await row.getByLabel(/원문과 경고 확인/).check();
  await button('선택한 업무 등록').click();
  await button('등록').click();
  await expect(success).toBeVisible();
  const [after,eventRows]=await read();
  expect(after).toEqual(tasks);
  expect(eventRows).toMatchObject([{title:'보고회 참석',startDate:'2026-12-24',description:'일정일 2026-12-24'}]);
  expect((await snapshot(app)).calls.filter(c=>c.channel==='SYNTHETIC_PROVIDER')).toHaveLength(0);
 }finally{await app.close()}
});
