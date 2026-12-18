const assert = require('node:assert/strict');
const { _electron } = require('playwright');
const { randomBytes, publicEncrypt, constants, createCipheriv, createHash, randomUUID } = require('node:crypto');
const { readFileSync, mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const recipient = readFileSync(join(__dirname, 'recipient.pem'));
const group = process.env.CAPTURE_GROUP;
assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted');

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

async function snap(page, name, size, win) {
  if (size && win) await win.evaluate((w,[width,height])=>{w.show();w.focus();w.unmaximize();w.setContentSize(width,height);},size);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  await page.waitForTimeout(400);
  seal(name, await page.screenshot({animations:'disabled',timeout:8000}));
}
async function attempt(name, fn) {
  try { await fn(); }
  catch(error) { console.log('CAPTURE_UNAVAILABLE', name, error.name); }
}
function button(page, name) { return page.getByRole('button',{name,exact:typeof name==='string'}).first(); }
async function closeOverlay(page) {
  await page.keyboard.press('Escape');
  const close = page.getByRole('dialog').getByRole('button',{name:/^(닫기|설정 닫기)$/}).last();
  if (await close.isVisible()) await close.click({timeout:1000});
}
async function goTool(page, name) {
  await closeOverlay(page);
  const back=button(page,/^(보건 업무로|업무 공간으로|나중에 설정)$/);
  if(await back.isVisible()) await back.click({timeout:3000});
  await button(page,'전체 업무 도구').click({timeout:5000});
  await button(page,name).click({timeout:5000});
}
async function openWorkspace(app) {
  let page = await app.firstWindow({timeout:45000});
  await page.waitForFunction(()=>window.electronP0 && window.electronWork,undefined,{timeout:30000});
  const info = await page.evaluate(()=>window.electronP0.info());
  assert.equal(info.version,'2.0.0-beta.27');
  assert.equal(info.sourceSha,'a36cfbbd1f09be1adc9f46de95883c9a8310120f');
  console.log('CAPTURE_VERSION',info.version,info.sourceSha);
  const palette=app.windows().find(p=>/palette/.test(p.url()));
  page=app.windows().find(p=>/renderer\/index\.html/.test(p.url()))??page;
  const win=await app.browserWindow(page);
  await win.evaluate(w=>{w.show();w.focus();w.unmaximize();w.setContentSize(1280,800);});
  if (palette) await palette.evaluate(()=>window.electronPalette.openWorkspace()).catch(()=>{});
  const skip=button(page,'나중에 설정');
  if(await skip.waitFor({timeout:3500}).then(()=>true,()=>false)) await skip.click({timeout:4000});
  await closeOverlay(page).catch(()=>{});
  return {page,win};
}

const { spawnSync } = require('node:child_process');
const { readdirSync } = require('node:fs');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function record(page, seconds, action) {
  const frames = join(__dirname,'frames');
  mkdirSync(frames);
  const cdp = await page.context().newCDPSession(page);
  const started = Date.now();
  const timeline = [];
  let accepting = true;
  cdp.on('Page.screencastFrame', ({data,sessionId})=>{
    void cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
    if (!accepting) return;
    const file = 'frame-'+timeline.length+'.jpg';
    writeFileSync(join(frames,file),Buffer.from(data,'base64'));
    timeline.push({file,time:Date.now()-started});
  });
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:78,maxWidth:1920,maxHeight:1080,everyNthFrame:1});
  await wait(650);
  const steps = await action().then(()=>true,error=>{console.log('PARTIAL_ACTION',error.name);return false;});
  await wait(Math.max(700,seconds*1000-(Date.now()-started)));
  accepting=false;
  await cdp.send('Page.stopScreencast');
  assert.ok(timeline.length,'No renderer frames');
  const lines=timeline.flatMap(({file,time},i)=>["file '"+file+"'",'duration '+Math.max(.034,((timeline[i+1]?.time??(Date.now()-started))-(i===0?0:time))/1000)]);
  lines.push("file '"+timeline.at(-1).file+"'");
  writeFileSync(join(frames,'frames.txt'),lines.join('\n'));
  const file=join(__dirname,'scene-'+group+'.mp4');
  const result=spawnSync(join(__dirname,'node_modules','@ffmpeg-installer','win32-x64','ffmpeg.exe'),['-hide_banner','-loglevel','error','-f','concat','-safe','1','-i','frames.txt','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-r','30','-c:v','libx264','-pix_fmt','yuv420p','-crf','26','-movflags','+faststart',file],{cwd:frames});
  if(result.status===0) seal('scene-'+group,readFileSync(file));
  else console.log('VIDEO_ENCODING_UNAVAILABLE',result.error?.code??result.status);
  for(const [index,entry] of [timeline[0],timeline[Math.floor(timeline.length/2)],timeline.at(-1)].entries()){
    seal('scene-'+group+'-still-'+index,readFileSync(join(frames,entry.file)));
  }
  console.log('SCENE_DONE',group,steps?'ACTION_RETURNED':'PARTIAL',timeline.length);
}

(async()=>{
  const settings=join(process.env.APPDATA,'BOGUNON-DESK-ELECTRON-P0','poc-settings');
  mkdirSync(settings,{recursive:true});
  writeFileSync(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}),{flag:'wx'});
  const app=await _electron.launch({executablePath:process.env.CAPTURE_EXE,chromiumSandbox:true,timeout:60000});
  try {
    const {page,win}=await openWorkspace(app);
    page.setDefaultTimeout(2500);
    const palette=app.windows().find(p=>/palette/.test(p.url()));
    const click=async(locator)=>{await locator.hover();await wait(220);await locator.click();await wait(480);};
    const open=id=>palette.evaluate(id=>window.electronPalette.openTool(id),id);
    await win.evaluate(w=>{w.show();w.focus();w.unmaximize();w.setContentSize(1920,1080);});
    if(group==='01'){
      const surface=palette??page;
      if(palette) await (await app.browserWindow(palette)).evaluate(w=>{w.show();w.focus();});
      await record(surface,6,async()=>{await surface.mouse.move(100,120,{steps:15});await wait(1000);await surface.mouse.move(285,320,{steps:22});});
    }
    if(group==='02'){
      await record(page,7,async()=>{
        await goTool(page,'내 일정');
        const day=button(page,/^19(?:일)?$/);
        if(await day.isVisible()) await click(day);
        await closeOverlay(page);
        const add=button(page,/할 일 추가/);
        await click(add);
        const title=page.locator('[data-task-title]').first();
        await title.pressSequentially('보건교육 자료 준비',{delay:85});
        await click(page.getByRole('dialog').getByRole('button',{name:/^(등록|저장|할 일 저장)$/}).last());
        const complete=page.getByRole('checkbox',{name:/보건교육 자료 준비/}).first();
        await click(complete);
      });
    }
    if(group==='03'){
      await goTool(page,'공문작업실');
      await record(page,7,async()=>{
        await click(button(page,'빈 문서 작성'));
        const entry=page.getByRole('textbox',{name:'제목',exact:true}).last();
        await entry.pressSequentially('학생 건강검사 일정 안내',{delay:90});
        const body=page.getByRole('textbox',{name:'본문',exact:true}).last();
        await body.fill('학생 건강검사 일정을 확인하고 학급별 안내문을 준비해 주세요.');
        const exportButton=button(page,/HWPX.*저장/);
        if(await exportButton.isVisible()) await exportButton.scrollIntoViewIfNeeded();
      });
    }
    if(group==='04'){
      await open('purchase-helper');
      await wait(550);
      await record(page,8,async()=>{
        const input=page.getByRole('textbox').first();
        if(await input.isVisible()) await input.click({timeout:900}).catch(()=>{});
        await wait(1800);
        await open('inventory');
      });
    }
    if(group==='05'){
      await open('newsletter');
      await button(page,'AI 연결 설정').click({timeout:10000});
      const panel=app.windows().find(p=>p!==page && /settings/.test(p.url()))??page;
      await panel.getByText(/Codex|ChatGPT/).first().waitFor();
      const panelWindow=await app.browserWindow(panel);
      await panelWindow.evaluate(w=>{w.show();w.focus();w.unmaximize();w.setContentSize(1280,800);});
      await wait(500);
      seal('scene-05-settings',await panel.screenshot({type:'png',timeout:7000}));
      await record(panel,4,async()=>{
        await panel.mouse.move(450,270,{steps:16});
        await panel.mouse.wheel(0,300);
        await wait(1000);
        await panel.mouse.wheel(0,-300);
      });
    }
    if(group==='06'){
      await open('newsletter');
      await wait(800);
      await page.locator('input[type=month]').first().waitFor();
      await record(page,10,async()=>{
        const month=page.locator('input[type=month]').first();
        await month.fill('2026-11');
        await wait(900);
        await month.fill('2026-12');
        await wait(850);
        const topic=page.getByRole('textbox',{name:/주제/}).first();
        await topic.fill('');
        await topic.pressSequentially('겨울철 호흡기 감염병 예방',{delay:125});
        await click(button(page,'카드뉴스 7장'));
        await wait(450);
        await click(button(page,'카드뉴스 7장'));
        console.log('NEWSLETTER_NO_SUBMIT');
      });
    }
    if(group==='08'){
      const prior=new Set(app.windows());
      await palette.evaluate(()=>window.electronSudari.action('assistant'));
      const panel=app.windows().find(p=>!prior.has(p))??await app.waitForEvent('window',{timeout:7000});
      await panel.waitForLoadState('domcontentloaded');
      await record(panel,4,async()=>{await panel.mouse.move(210,140,{steps:18});});
    }
  } finally { await app.evaluate(({app})=>app.exit(0)).catch(()=>{}); }
})().catch(error=>{console.log('CAPTURE_SESSION_FAILED',error.name);process.exitCode=1;});
