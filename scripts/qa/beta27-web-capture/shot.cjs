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
  if (palette && group==='workspace') {
    await attempt('palette',()=>snap(palette,'palette',[1440,1080]));
    await attempt('dock',async()=>{
      const dock=palette.getByRole('navigation').filter({has:palette.getByRole('button',{name:/BOGUNON|빠른 메모/})}).first();
      await dock.waitFor({timeout:2500});
      seal('dock',await dock.screenshot({timeout:4000}));
    });
  }
  page=app.windows().find(p=>/renderer\/index\.html/.test(p.url()))??page;
  const win=await app.browserWindow(page);
  await win.evaluate(w=>{w.show();w.focus();w.unmaximize();w.setContentSize(1280,800);});
  if (palette) await palette.evaluate(()=>window.electronPalette.openWorkspace()).catch(()=>{});
  const skip=button(page,'나중에 설정');
  if(await skip.waitFor({timeout:3500}).then(()=>true,()=>false)) await skip.click({timeout:4000});
  await closeOverlay(page);
  return {page,win};
}

(async()=>{
  const settings=join(process.env.APPDATA,'BOGUNON-DESK-ELECTRON-P0','poc-settings');
  mkdirSync(settings,{recursive:true});
  writeFileSync(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}),{flag:'wx'});
  const app=await _electron.launch({executablePath:process.env.CAPTURE_EXE,chromiumSandbox:true,timeout:60000});
  try {
    const {page,win}=await openWorkspace(app);
    console.log('CAPTURE_WORKSPACE_READY',group);
    if(group==='workspace') await attempt('workspace-clean',()=>snap(page,'workspace-clean',[1600,1000],win));
    page.setDefaultTimeout(5000);
    if(group==='workspace'){
      await attempt('workspace',async()=>{
        await page.evaluate(async id=>{
          const d=new Date(),date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
          await window.electronWork.tasks.save({version:1,revision:0,tasks:[{id,title:'보건교육 자료 준비',scheduledDate:date,dueDate:null,priority:'normal',category:'교육',completed:false,dday:false}]},0);
        },randomUUID());
        await snap(page,'workspace',[1600,1000],win);
      });
      for(const [name,title,size] of [['calendar','내 일정',[1600,1000]],['widgets','위젯 표시 설정',[1280,800]],['dock-settings','Dock 설정',[1280,800]]]) {
        await attempt(name,async()=>{await goTool(page,title);await snap(page,name,size,win);});
      }
    }
    if(group==='tools'){
      for(const [name,title,size] of [['official','공문작업실',[1120,800]],['inventory','물품관리',[1120,800]],['purchase','품의 도우미',[1600,1000]],['finance','MY FINANCE',[1280,800]],['finder','교육영상 찾기',[1600,1000]]]){
        await attempt(name,async()=>{await goTool(page,title);await snap(page,name,size,win);});
      }
    }
    if(group==='newsletter'){
      await attempt('sudari',async()=>{
        const palette=app.windows().find(p=>/palette/.test(p.url()));
        assert.ok(palette);
        const seen=new Set(app.windows());
        await button(palette,'수다리 열기').click({timeout:4000});
        const assistant=app.windows().find(p=>!seen.has(p))??await app.waitForEvent('window',{timeout:4500});
        await snap(assistant,'sudari');
        const assistantWin=await app.browserWindow(assistant);
        await assistantWin.evaluate(win=>win.close());
      });
      await attempt('ai-setup',async()=>{
        await closeOverlay(page);
        await button(page,'설정').click({timeout:5000});
        await button(page,/^(AI 연결|AI)$/).click({timeout:5000});
        await page.getByText('API 미연결',{exact:false}).first().waitFor();
        await snap(page,'ai-setup',[1280,800],win);
      });
      await attempt('newsletter',async()=>{
        await goTool(page,'보건소식지 제작소');
        await snap(page,'newsletter',[1120,800],win);

      });
    }
  }finally {
    await app.evaluate(({app})=>app.exit(0)).catch(()=>{});
  }
})().catch(error=>{console.log('CAPTURE_SESSION_FAILED',error.name);process.exitCode=1;});
