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



  const group=process.env.CAPTURE_GROUP;
  if(group==='inventory')await scene('08-inventory',async()=>{
   const school=await open('inventory-local',workspace('school'));
   await button(school,'개인 물품관리 열기').click({timeout:8000});
   return find(workspace('inventory'));
  },pulse);
  if(group==='desktop'){
   await (await app.browserWindow(palette)).evaluate(w=>{w.show();w.focus();});
   await scene('03-calendar',async()=>{
    const add=button(palette,'일정 추가');await add.click({timeout:4500});
    await button(palette,'일정 저장').waitFor({timeout:4500});return palette;
   },async p=>{
    const title=p.getByRole('textbox',{name:/제목/}).filter({visible:true}).first();
    await title.fill('겨울철 보건교육');await button(p,'일정 저장').click();
    await p.getByText(/일정을 저장했습니다|겨울철 보건교육/).first().waitFor();
   });
   await palette.keyboard.press('Escape').catch(()=>{});
   execFileSync('pwsh',['-NoProfile','-File',join(__dirname,'desktop.ps1'),'-ClearRunnerWindows'],{stdio:'pipe'});
   await (await app.browserWindow(palette)).evaluate(w=>{if(w.isMinimized())w.restore();w.showInactive();});
   await wait(550);
   execFileSync('pwsh',['-NoProfile','-File',join(__dirname,'desktop.ps1')],{stdio:'pipe'});
   seal('01-desktop.png',readFileSync(join(__dirname,'desktop.png')));rows.push({id:'01-desktop',status:'PASS_VIEW'});
  }
 }finally{
  if(!normalExit){quitRequested=true;await app.evaluate(({app})=>{setTimeout(()=>app.quit(),30);}).catch(()=>{});}
  for(let i=0;i<20&&!normalExit;i++)await wait(400);
  note('cleanup.json',{normalExitObserved:normalExit,quitRequested,pid,exitCode:proc.exitCode,forceKill:false});
  note('capture-manifest.json',{rows,group:process.env.CAPTURE_GROUP,actualAiCalls:0,realAuth:false,build:false,productModified:false});
  if(!normalExit){console.log('PRODUCT_QUIT_UNCONFIRMED');process.exit(1);}
 }
})().catch(e=>{note('fatal.json',{type:e.name,message:e.message.slice(0,500)});console.log('CAPTURE_FATAL',e.name);process.exitCode=1;});
