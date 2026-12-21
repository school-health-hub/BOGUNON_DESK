const assert=require('node:assert/strict');
const {_electron}=require('playwright');
const {randomBytes,publicEncrypt,constants,createCipheriv,createHash,randomUUID}=require('node:crypto');
const {readFileSync,mkdirSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const {spawnSync,execFileSync}=require('node:child_process');
const recipient=readFileSync(join(__dirname,'recipient.pem'));
function seal(name, bytes) {
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(bytes), cipher.final()]);
  const wrapped = publicEncrypt({key:recipient, padding:constants.RSA_PKCS1_OAEP_PADDING, oaepHash:'sha256'}, key);
  const payload = Buffer.concat([wrapped, iv, cipher.getAuthTag(), encrypted]).toString('base64');
  const chunks = payload.match(/.{1,4000}/g);
  console.log('CAPTURE_META', name, bytes.length, createHash('sha256').update(bytes).digest('hex'), chunks.length);
  for (const [index, chunk] of chunks.entries()) console.log('CAPTURE_SEALED', name, index, chunk);
}


assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const note=(name,value)=>seal(name,Buffer.from(JSON.stringify(value,null,2)));
const rows=[];
const button=(p,n)=>p.getByRole('button',{name:n,exact:typeof n==='string'}).first();
async function size(app,p){await(await app.browserWindow(p)).evaluate(w=>{w.show();w.focus();w.unmaximize();w.setContentSize(1920,1080);});}
async function describe(p,id){note(id+'-dom.json',{url:p.url().split('?')[0],text:(await p.locator('body').innerText()).slice(0,20000),buttons:await p.getByRole('button').allTextContents()});}
async function snap(p,id){await p.evaluate(()=>document.fonts.ready.then(()=>true));await wait(500);seal(id+'.png',await p.screenshot({animations:'disabled',timeout:8000}));}
async function record(p,id,action){
 const dir=join(__dirname,'frames-'+id);mkdirSync(dir);
 const cdp=await p.context().newCDPSession(p),start=Date.now(),timeline=[];let accepting=true;
 cdp.on('Page.screencastFrame',({data,sessionId})=>{void cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});if(!accepting)return;const file='frame-'+timeline.length+'.jpg';writeFileSync(join(dir,file),Buffer.from(data,'base64'));timeline.push({file,time:Date.now()-start});});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:82,maxWidth:1920,maxHeight:1080,everyNthFrame:1});
 await wait(1000);let actionError=null;
 try{await action();}catch(e){actionError={type:e.name,message:e.message.slice(0,500)};}
 await wait(Math.max(1200,8500-(Date.now()-start)));accepting=false;
 await cdp.send('Page.stopScreencast');await cdp.detach();assert.ok(timeline.length,'No renderer frames');
 const lines=timeline.flatMap(({file,time},i)=>["file '"+file+"'",'duration '+Math.max(.034,((timeline[i+1]?.time??(Date.now()-start))-(i===0?0:time))/1000)]);lines.push("file '"+timeline.at(-1).file+"'");writeFileSync(join(dir,'frames.txt'),lines.join('\n'));
 const out=join(__dirname,id+'.mp4'),ff=join(__dirname,'node_modules','@ffmpeg-installer','win32-x64','ffmpeg.exe');
 const r=spawnSync(ff,['-hide_banner','-loglevel','error','-f','concat','-safe','1','-i','frames.txt','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-r','30','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','29','-movflags','+faststart',out],{cwd:dir});
 assert.equal(r.status,0,'Video encoding failed');seal(id+'.mp4',readFileSync(out));note(id+'-video.json',{frames:timeline.length,elapsedMs:Date.now()-start,fps:30,source:'Real shipped Electron renderer CDP screencast; not OS desktop/native dialog video',actionError});
 return actionError;
}
async function scene(id,prepare,action){
 try{const p=await prepare();await describe(p,id);await snap(p,id);const error=action?await record(p,id,()=>action(p)):null;await snap(p,id+'-end');rows.push({id,status:error?'PARTIAL':'PASS_VIEW',error});}
 catch(e){rows.push({id,status:'BLOCKED',error:{type:e.name,message:e.message.slice(0,700)}});}
 console.log('SCENE_STATUS',id,rows.at(-1).status);note('progress-'+id+'.json',rows.at(-1));
}
(async()=>{
 const run=randomUUID(),root=join(__dirname,'synthetic-profile'),ud=join(root,'test-runs',run,'user-data');
 mkdirSync(join(ud,'poc-settings'),{recursive:true});writeFileSync(join(ud,'poc-settings','onboarding.json'),JSON.stringify({version:1,completed:true}),{flag:'wx'});
 const env={...process.env,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:root,ELECTRON_P0_TEST_RUN:run,RUNNER_TEMP:__dirname};
 const app=await _electron.launch({executablePath:process.env.CAPTURE_EXE,chromiumSandbox:true,env,timeout:60000});
 let normalExit=false,quitRequested=false;const pid=app.process().pid;app.process().once('exit',()=>{normalExit=true;});
 try{
  await app.firstWindow({timeout:45000});let main,palette;
  for(let i=0;i<75;i++){main=app.windows().find(p=>/renderer[\/]index\.html/.test(p.url()));palette=app.windows().find(p=>/palette/.test(p.url()));if(main&&palette)break;await wait(400);}
  assert.ok(main,'Main window missing');assert.ok(palette,'Palette missing');main.setDefaultTimeout(3500);palette.setDefaultTimeout(3500);
  await main.waitForFunction(()=>window.electronP0&&window.electronWork,undefined,{timeout:20000});
  const info=await main.evaluate(()=>window.electronP0.info());assert.equal(info.version,'2.0.0');assert.equal(info.sourceSha,'28952e9fa84f005e9a73e6e343dd6382473dfbff');note('product-provenance.json',{info,installerSha256:'2f518290e3948a7400ceb365a52ab190c500beddda157536e6c9fb8fea6050ca',platform:process.platform,qaProfile:true,run});console.log('OFFICIAL_VERSION_SOURCE_VERIFIED');
  async function open(id){await main.keyboard.press('Escape').catch(()=>{});await palette.evaluate(id=>window.electronPalette.openTool(id),id);await wait(1300);const skip=button(main,'나중에 설정');if(await skip.isVisible())await skip.click();await size(app,main);return main;}
  await wait(1200);
  try{execFileSync('pwsh',['-NoProfile','-File',join(__dirname,'desktop.ps1')],{stdio:'pipe'});seal('01-desktop.png',readFileSync(join(__dirname,'desktop.png')));rows.push({id:'01-desktop',status:'PASS_VIEW'});}catch(e){rows.push({id:'01-desktop',status:'BLOCKED',error:e.name});}
  await scene('02-palette-dock-widgets',async()=>{await(await app.browserWindow(palette)).evaluate(w=>{w.show();w.focus();});return palette;},async p=>{await p.mouse.move(300,200,{steps:20});await wait(700);await p.mouse.move(700,500,{steps:20});});
  await scene('03-calendar-tasks',()=>open('local-tasks'),async p=>{const add=button(p,/할 일 추가|업무 추가/);if(await add.isVisible()){await add.click();const t=p.locator('[data-task-title]').first();await t.fill('합성 예시 · 보건교육 자료 준비');const save=p.getByRole('dialog').getByRole('button',{name:/^(등록|저장|할 일 저장)$/}).last();await save.click();}else await p.mouse.move(700,400,{steps:20});});
  await scene('04-sudari',async()=>{const prior=new Set(app.windows());await palette.evaluate(()=>window.electronSudari.action('assistant'));let p=app.windows().find(p=>!prior.has(p));if(!p)p=await app.waitForEvent('window',{timeout:7000});await p.waitForLoadState();p.setDefaultTimeout(3000);await size(app,p);return p;},async p=>{const input=p.getByRole('textbox').first();if(await input.isVisible())await input.fill('합성 예시 · 보건교육 안내문 초안을 준비하고 싶어요.');await wait(700);});
  await scene('05-official-document',()=>open('official-document'),async p=>{const b=button(p,/빈 문서 작성|신규 공문 작성/);if(await b.isVisible())await b.click();await p.getByRole('textbox',{name:'제목',exact:true}).last().fill('합성 예시 · 겨울철 건강관리 안내');await p.getByRole('textbox',{name:'본문',exact:true}).last().fill('손 씻기와 기침 예절을 실천해 주세요. 학생 개인정보가 없는 홍보 촬영용 합성 원고입니다.');});
  await scene('06-ieumoffice',()=>open('school-health-room'),async p=>{await button(p,'전체 업무 도구').click();await button(p,/이음오피스|일반 문서 작성|문서 편집/).click();});
  await scene('07-purchase',()=>open('purchase-helper'),async p=>{const field=p.getByRole('textbox',{name:/품목|품명/}).first();if(await field.isVisible())await field.fill('합성 예시 · 교육용 소모품');else await p.mouse.move(600,300,{steps:20});});
  await scene('08-inventory',()=>open('inventory-local'),async p=>{const b=button(p,/물품 추가|물품 등록|새 물품/);if(await b.isVisible())await b.click();const input=p.getByRole('textbox',{name:/물품명|품명/}).first();if(await input.isVisible())await input.fill('합성 예시 · 교육용 붕대');});
  await scene('09-newsletter',()=>open('newsletter'),async p=>{const t=p.getByRole('textbox',{name:/주제/}).first();if(await t.isVisible())await t.fill('겨울철 호흡기 감염병 예방');await p.mouse.wheel(0,250);await wait(600);await p.mouse.wheel(0,-250);});
  await scene('10-ai-settings',async()=>{await open('newsletter');const prior=new Set(app.windows());await button(main,'AI 연결 설정').click({timeout:10000});await wait(900);const p=app.windows().find(p=>!prior.has(p))??main;await size(app,p);return p;},async p=>{await p.mouse.wheel(0,250);await wait(600);await p.mouse.wheel(0,-250);});
  rows.push({id:'11-december-results',status:'BLOCKED',reason:'Approved December originals are retained locally; not uploaded publicly or seeded into product. Separate reference copies may be delivered, not claimed as new official product results UI.'});
  await scene('12-school-health-room',()=>open('school-health-room'),async p=>{await p.mouse.move(600,380,{steps:20});});
  await scene('13-school-systems',async()=>{await(await app.browserWindow(palette)).evaluate(w=>{w.show();w.focus();});return palette;},async p=>{await button(p,/학교 업무 시스템/).click();});
  await scene('14-finance',async()=>{await open('school-health-room');await button(main,'전체 업무 도구').click();await button(main,'MY FINANCE').click();await wait(1200);return main;},async p=>{await p.mouse.move(600,350,{steps:20});});
 }finally{
  try{quitRequested=await app.evaluate(({Menu})=>{const all=Menu.getApplicationMenu();function visit(items){for(const i of items){if(/완전 종료/.test(i.label)){i.click();return true;}if(i.submenu&&visit(i.submenu.items))return true;}return false;}return all?visit(all.items):false;});
   for(let i=0;i<15&&!normalExit;i++){for(const p of app.windows()){const discard=p.getByRole('button',{name:/저장하지 않고 나가기|저장하지 않고 종료/}).first();if(await discard.isVisible().catch(()=>false))await discard.click().catch(()=>{});}await wait(500);}
  }catch(e){note('quit-diagnostic.json',{type:e.name,message:e.message.slice(0,500)});}
  note('cleanup.json',{normalExitObserved:normalExit,productMenuQuitRequested:quitRequested,pid,exitCode:app.process().exitCode,forceKill:false});
  note('capture-manifest.json',{version:'2.0.0',source:'28952e9fa84f005e9a73e6e343dd6382473dfbff',rows,actualAiCalls:0,realAuth:false,build:false,productModified:false,limitations:['PASS_VIEW denotes a captured screen, not complete feature validation','Videos are actual renderer capture, not OS dialogs or physical desktop video']});
 }
})().catch(e=>{note('fatal.json',{type:e.name,message:e.message.slice(0,1000)});console.log('CAPTURE_FATAL',e.name);process.exitCode=1;});
