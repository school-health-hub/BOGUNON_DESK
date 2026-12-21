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
 let normalExit=false,quitRequested=false;const proc=app.process(),pid=proc.pid;proc.once('exit',()=>{normalExit=true;});
 try{
  await app.firstWindow({timeout:45000});let main,palette;
  for(let i=0;i<75;i++){main=app.windows().find(p=>/renderer[\/]index\.html/.test(p.url()));palette=app.windows().find(p=>/palette/.test(p.url()));if(main&&palette)break;await wait(400);}
  assert.ok(main,'Main window missing');assert.ok(palette,'Palette missing');main.setDefaultTimeout(3500);palette.setDefaultTimeout(3500);
  await main.waitForFunction(()=>window.electronP0&&window.electronWork,undefined,{timeout:20000});
  const info=await main.evaluate(()=>window.electronP0.info());assert.equal(info.version,'2.0.0');assert.equal(info.sourceSha,'28952e9fa84f005e9a73e6e343dd6382473dfbff');assert.ok(info.qaProfile); note('product-provenance.json',{info:{version:info.version,sourceSha:info.sourceSha,electron:info.electron},installerSha256:'2f518290e3948a7400ceb365a52ab190c500beddda157536e6c9fb8fea6050ca',platform:process.platform,qaProfile:true,run});console.log('OFFICIAL_VERSION_SOURCE_VERIFIED');

  const renderer = p => /renderer[\/]index\.html/.test(p.url());
  async function find(selector, pages = () => app.windows().filter(renderer)) {
   for (let i = 0; i < 25; i++) {
    for (const page of pages()) if (await selector(page).first().isVisible().catch(() => false)) { page.setDefaultTimeout(4500); return page; }
    await wait(240);
   }
   throw Error('Expected visible feature view never appeared');
  }
  async function open(id, selector) {
   await palette.evaluate(id => window.electronPalette.openTool(id), id);
   const page = await find(selector);
   await size(app, page);
   return page;
  }
  async function pulse(p) { await p.mouse.wheel(0, 270); await wait(1050); await p.mouse.wheel(0, -270); }
  const workspace = name => p => p.locator('[data-workspace="'+name+'"]');
  const controls = /^(닫기|업무 창 닫기|설정 닫기|보건 업무로|업무 공간으로)$/;
  async function leave(p) {
   const close = p.getByRole('button', {name:controls}).filter({visible:true}).first();
   if (await close.isVisible().catch(()=>false)) await close.click().catch(()=>{});
   else await(await app.browserWindow(p)).evaluate(w=>w.close()).catch(()=>{});
   await wait(350);
  }
  let current;
  await scene('03-calendar-tasks', async()=>current=await open('local-tasks',p=>p.getByRole('textbox',{name:'로컬 업무 제목'})),async p=>{
   await p.getByRole('textbox',{name:'로컬 업무 제목'}).fill('겨울철 보건교육 자료 준비');
   await button(p,'할 일 저장').click();
   await p.getByRole('list',{name:'로컬 업무 목록'}).getByText('겨울철 보건교육 자료 준비').waitFor();
  });
  if(current) await leave(current);current=undefined;
  await scene('07-purchase',async()=>current=await open('purchase-helper',workspace('purchase')),pulse);
  if(current) await leave(current);current=undefined;
  await scene('08-inventory',async()=>current=await open('inventory-local',workspace('inventory')),pulse);
  if(current) await leave(current);current=undefined;
  await scene('12-school-health-room',async()=>current=await open('school-health-room',workspace('school')),pulse);
  if(current) await leave(current);current=undefined;
  await scene('14-finance',async()=>{
   await palette.evaluate(()=>window.electronPalette.openWorkspace());
   const page=await find(p=>button(p,/MY FINANCE/));await size(app,page);
   await button(page,/MY FINANCE/).click();current=await find(workspace('finance'));return current;
  },pulse);
  if(current) await leave(current);current=undefined;
  await scene('13-school-systems', async()=>{
   await (await app.browserWindow(palette)).evaluate(w=>{w.show();w.focus();});
   const launcher=button(palette,'학교 업무 시스템');
   if(!await launcher.isVisible()){
    await button(palette,'위젯 편집').click();
    await button(palette,'위젯 추가').click();
    const widget=palette.getByRole('article').filter({hasText:'학교 업무 시스템'});
    await widget.getByRole('button',{name:/^(추가|다시 표시)$/}).click();
    const close=button(palette,'위젯 목록 닫기');if(await close.isVisible()) await close.click();
    await button(palette,'완료').click();
   }
   await launcher.waitFor({timeout:4000});
   return palette;
  },async p=>{await button(p,'학교 업무 시스템').click();await p.getByRole('region',{name:'학교 업무 시스템 바로가기'}).waitFor();});
  await palette.keyboard.press('Escape').catch(()=>{});
  await scene('09-newsletter',async()=>current=await open('newsletter',workspace('newsletter')),pulse);
  if(current){
   await scene('10-ai-settings',async()=>{
    const link=button(current,/AI 연결 설정|연결 설정/);
    if(await link.isVisible()) await link.click();
    else {
     await palette.evaluate(()=>window.electronPalette.openSettings());
     const settings=await find(p=>button(p,'AI 연결'));
     await button(settings,'AI 연결').click();
    }
    const page=await find(p=>p.getByText(/API 계정 연결|ChatGPT 계정/));await size(app,page);return page;
   },pulse);
  }
  rows.push({id:'06-ieumoffice',status:'BLOCKED',reason:'Official regular installer shows engine disabled in the document workspace. No feature flag changed.'});
  rows.push({id:'11-december-results',status:'PARTIAL',reason:'Use approved December outputs as separate editorial references. No current product result review view captured.'});
 }finally{
  try{quitRequested=true;await palette.evaluate(()=>{void window.electronSudari.action('quit');}).catch(()=>{});
   for(let i=0;i<15&&!normalExit;i++){for(const p of app.windows()){const discard=p.getByRole('button',{name:/저장하지 않고 나가기|저장하지 않고 종료/}).first();if(await discard.isVisible().catch(()=>false))await discard.click().catch(()=>{});}await wait(500);}
  }catch(e){note('quit-diagnostic.json',{type:e.name,message:e.message.slice(0,500)});}
  note('cleanup.json',{normalExitObserved:normalExit,productMenuQuitRequested:quitRequested,pid,exitCode:proc.exitCode,forceKill:false});
  note('capture-manifest.json',{version:'2.0.0',source:'28952e9fa84f005e9a73e6e343dd6382473dfbff',rows,actualAiCalls:0,realAuth:false,build:false,productModified:false,limitations:['PASS_VIEW denotes a captured screen, not complete feature validation','Videos are actual renderer capture, not OS dialogs or physical desktop video']});
 }
})().catch(e=>{note('fatal.json',{type:e.name,message:e.message.slice(0,1000)});console.log('CAPTURE_FATAL',e.name);process.exitCode=1;});
