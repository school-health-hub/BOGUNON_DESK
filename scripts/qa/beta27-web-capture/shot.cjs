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
  await closeOverlay(page).catch(()=>{});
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
    const palette=app.windows().find(p=>/palette/.test(p.url()));
    const toolIds={newsletter:'newsletter',purchase:'purchase-helper',finder:'education-video'};
    if(toolIds[group]) {
      await attempt(group,async()=>{
        assert.ok(palette);
        await palette.evaluate(id=>window.electronPalette.openTool(id),toolIds[group]);
        await page.waitForTimeout(1600);
        await snap(page,group,group==='newsletter'?[1120,800]:[1600,1000],win);
      });
    }
    if(group==='sudari'){
      await attempt('sudari',async()=>{
        assert.ok(palette);
        const seen=new Set(app.windows());
        await palette.evaluate(()=>window.electronSudari.action('assistant'));
        const assistant=app.windows().find(p=>!seen.has(p))??await app.waitForEvent('window',{timeout:7000});
        await assistant.waitForLoadState('domcontentloaded');
        await snap(assistant,'sudari');
      });
    }
    if(group==='ai'){
      await attempt('ai-setup',async()=>{
        assert.ok(palette);
        await palette.evaluate(()=>window.electronPalette.openTool('newsletter'));
        await button(page,'AI 연결 설정').click({timeout:10000});
        const settings=app.windows().find(p=>p!==page && /settings/.test(p.url()))??page;
        await settings.getByText(/Codex|ChatGPT/).first().waitFor({timeout:8000});
        await settings.waitForTimeout(800);
        await snap(settings,'ai-setup',[1280,800],await app.browserWindow(settings));
      });
    }
    if(group==='finance'){
      await attempt('finance',async()=>{
        await goTool(page,'MY FINANCE');
        await button(page,/^수입 (등록|추가)$/).waitFor({timeout:14000});
        await snap(page,'finance',[1280,800],win);
      });
    }
  }finally {
    await app.evaluate(({app})=>app.exit(0)).catch(()=>{});
  }
})().catch(error=>{console.log('CAPTURE_SESSION_FAILED',error.name);process.exitCode=1;});
