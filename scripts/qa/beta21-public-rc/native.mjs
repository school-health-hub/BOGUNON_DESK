import { chromium, expect } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const root = resolve(process.env.RC_PRIVATE, 'fresh-qa');
const out = process.env.RC_EVIDENCE;
const exe = process.env.FINAL02_INSTALL_EXE;
const runId = randomUUID();
const profile = join(root, 'profile');
const env = Object.fromEntries(['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH'].map(key => [key, process.env[key]]).filter(([, value]) => value));
Object.assign(env, {
  APPDATA: join(root,'appdata'), LOCALAPPDATA: join(root,'local'), TEMP: join(root,'temp'), TMP: join(root,'temp'),
  RUNNER_TEMP: root, ELECTRON_P0_QA_PROFILE: '1', ELECTRON_P0_QA_ROOT: profile,
  ELECTRON_P0_TEST_RUN: runId, NODE_ENV: 'production',
});
for (const path of [profile, env.APPDATA, env.LOCALAPPDATA, env.TEMP]) await mkdir(path, {recursive:true});
const scenario=process.env.QA_SCENARIO;
const result={scenario,source:process.env.RC_PRODUCT_SHA,packageRun:49333608563,checks:{},rendererErrors:[],observed:{}};
const save = () => writeFile(join(out,'NATIVE.json'),JSON.stringify(result,null,2));
const shot = (page, name) => page.screenshot({path:join(out,name+'.png'), timeout:10000});
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
async function poll(action, timeout=30000) {
  const deadline = Date.now()+timeout;
  while(Date.now()<deadline){
    const value=await action();
    if(value)return value;
    await wait(200);
  }
  throw Error('Timed out waiting for application state');
}
async function check(name, layer, task) {
  try { await task(); result.checks[name]={layer,status:'PASS'}; }
  catch(error){ result.checks[name]={layer,status:'FAIL',reason:String(error.message).split('\n').slice(0,3).join(' ').slice(0,240)}; }
  await save();
  return result.checks[name].status==='PASS';
}
const button = (page, name) => page.getByRole('button',{name,exact:true});
let child, browser;
async function launch() {
  const socket=createServer();
  await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
  const port=socket.address().port;
  await new Promise(resolve=>socket.close(resolve));
  child=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port,'--proxy-server=http://127.0.0.1:9'],{env,stdio:'ignore'});
  const url='http://127.0.0.1:'+port;
  await poll(async()=>{
    if(child.exitCode!==null)throw Error('Application exited before CDP readiness: '+child.exitCode);
    return fetch(url+'/json/version').then(response=>response.ok).catch(()=>false);
  },90000);
  browser=await chromium.connectOverCDP(url);
  const attach=page=>page.on('pageerror',error=>result.rendererErrors.push(String(error.message).slice(0,180)));
  browser.contexts()[0].on('page',attach);
  browser.contexts()[0].pages().forEach(attach);
}
const pages=()=>browser.contexts().flatMap(context=>context.pages());
const desktop=()=>poll(()=>pages().find(page=>page.url().includes('/renderer/index.html')));
const palette=()=>poll(()=>pages().find(page=>page.url().includes('/palette/index.html')));
const read=desk=>desk.evaluate(()=>window.electronP0.desktopSurface.read());
async function clickPalette(page, locator, position='center', deltaX=0, deltaY=0) {
  await expect(locator).toBeVisible({timeout:10000});
  await locator.scrollIntoViewIfNeeded();
  const box=await locator.boundingBox();
  const display=await page.evaluate(()=>({x:screenX,y:screenY,scale:devicePixelRatio}));
  if(!box||display.scale!==1)throw Error('Native pointer QA requires the observed 100% runner display');
  const cdp=await browser.newBrowserCDPSession();
  const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
  const pid=processInfo.find(process=>process.type==='browser')?.id;
  if(!pid)throw Error('Native pointer owner is unavailable');
  const x=Math.round(display.x+box.x+(position==='left'?6:position==='right'?box.width-6:box.width/2));
  const y=Math.round(display.y+box.y+box.height/2);
  const args=['-NoProfile','-File',resolve('scripts/qa/beta21-public-rc/owned-click.ps1'),'-ProcessId',String(pid),
    '-X',String(x),'-Y',String(y)];
  if(deltaX||deltaY)args.push('-Drag','-ToX',String(x+deltaX),'-ToY',String(y+deltaY));
  const result=spawnSync('powershell.exe',args,{encoding:'utf8',timeout:15000});
  if(result.status!==0)throw Error('Native pointer guard did not click: '+String(result.error?.message??result.stderr).slice(0,180));
}
async function quit(pal) {
  await pal.evaluate(()=>window.electronSudari.action('quit')).catch(error=>{if(browser.isConnected())throw error;});
  await poll(()=>child.exitCode!==null);
  expect(child.exitCode).toBe(0);
  await poll(()=>!browser.isConnected());
}
const keys=async locator=>{await locator.focus();await locator.press('Enter',{timeout:8000});};
const width=(desk,preset)=>desk.evaluate(p=>window.electronP0.desktopSurface.setWorkspaceWidth(p),preset);
const layouts=state=>Object.fromEntries(Object.entries(state.profiles).map(([key,p])=>[key,p.layout]));
const widget=(page,type)=>page.locator('[data-widget-type="'+type+'"]');
async function boot(){
  await launch();
  const desk=await desktop();
  await desk.waitForFunction(()=>window.electronP0);
  const info=await desk.evaluate(()=>window.electronP0.info());
  expect(info.sourceSha).toBe(process.env.RC_PRODUCT_SHA);
  expect(info.version).toBe('2.0.0-beta.21');
  expect(resolve(info.userData).toLowerCase()).toBe(join(profile,'test-runs',runId,'user-data').toLowerCase());
  if(!info.onboardingComplete){
    await expect(desk.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'})).toBeVisible({timeout:20000});
    await button(desk,'건너뛰고 바탕화면에서 시작').click();
  }
  const pal=await palette();
  await expect(pal.locator('main.desktop-palette')).toBeVisible({timeout:30000});
  return {desk,pal};
}
const nativeLayer='Win32 cursor and installed Renderer';
const editor=pal=>button(pal,'위젯 편집');
const add=pal=>button(pal,'위젯 추가');
const library=pal=>pal.getByRole('dialog',{name:'현재 모니터 위젯 선택'});
const closeLibrary=pal=>button(library(pal),'위젯 목록 닫기');
const launcher=pal=>button(pal,'학교 업무 시스템');
const paletteLayout=pal=>pal.evaluate(async()=> (await window.electronPalette.readSurface()).layout);
const part=(layout,type)=>layout.widgets.find(widget=>widget.type===type);
async function trace(pal){
  await pal.evaluate(()=>{
    window.__b21Trace=[];
    for(const type of ['pointerdown','pointermove','pointerup','click']){
      document.addEventListener(type,event=>{
        const button=event.target.closest?.('button');
        window.__b21Trace.push({type,x:event.clientX,y:event.clientY,trusted:event.isTrusted,
          target:button?.getAttribute('aria-label')??button?.textContent?.trim()});
        if(window.__b21Trace.length>160)window.__b21Trace.shift();
      },true);
    }
  });
}
async function edit(pal){
  await keys(editor(pal));
  await expect(add(pal)).toBeEnabled();
}
async function finish(pal){
  await keys(button(pal,'완료'));
  await expect(editor(pal)).toBeVisible();
}
async function layers(desk,pal){
  await trace(pal);
  for(const preset of ['wide','compact','standard','full','saved-wide']){
    await check(preset,nativeLayer,async()=>{
      const size=preset==='saved-wide'?'wide':preset;
      await width(desk,size);
      await expect.poll(async()=>(await read(desk)).workspaceWidth).toBe(size);
      await expect(editor(pal)).toBeVisible();
      if(preset==='saved-wide'){
        await edit(pal);
        await pal.evaluate(async()=>{
          const api=window.electronPalette;
          const layout=(await api.readSurface()).layout;
          layout.widgets.find(widget=>widget.type==='school-systems').settings={launcherPosition:{x:.4,y:.06}};
          await api.writeLayout(layout);
        });
        await finish(pal);
      }
      const before=await paletteLayout(pal);
      const original=await launcher(pal).boundingBox();
      await edit(pal);
      await expect(launcher(pal)).toBeDisabled();
      for(const position of ['center','left','right']){
        await pal.evaluate(()=>{window.__b21Trace=[];});
        await clickPalette(pal,add(pal),position);
        const events=await pal.evaluate(()=>window.__b21Trace);
        result.observed[preset+'-'+position]=events.filter(event=>event.type!=='pointermove');
        await expect(library(pal)).toBeVisible({timeout:3000});
        expect(events.some(event=>event.trusted&&event.type==='click'&&event.target==='위젯 추가')).toBe(true);
        await keys(closeLibrary(pal));
        await expect(library(pal)).toHaveCount(0);
      }
      await keys(add(pal));
      await expect(library(pal)).toBeVisible();
      await shot(pal,'library-'+preset);
      await keys(closeLibrary(pal));
      await finish(pal);
      await expect(launcher(pal)).toBeEnabled();
      expect(await launcher(pal).boundingBox()).toEqual(original);
      expect(await paletteLayout(pal)).toEqual(before);
      await clickPalette(pal,launcher(pal));
      await expect(launcher(pal)).toHaveAttribute('aria-expanded','true');
      await launcher(pal).press('Escape');
      await expect(launcher(pal)).toHaveAttribute('aria-expanded','false');
    });
    if(await library(pal).isVisible())await keys(closeLibrary(pal));
    if(await button(pal,'취소').isVisible()&&await add(pal).isVisible())await keys(button(pal,'취소'));
  }
  await quit(pal);
}
async function widgetGeometry(desk,pal){
  await width(desk,'compact');
  await trace(pal);
  await edit(pal);
  const memo=()=>widget(pal,'quick-memo');
  const showMemo=async()=>{
    await keys(add(pal));
    await keys(library(pal).locator('article').filter({hasText:'빠른 메모'}).getByRole('button',{name:/^(추가|다시 표시)$/}));
    await keys(closeLibrary(pal));
    await expect(memo()).toBeVisible();
  };
  await showMemo();
  await pal.evaluate(async()=>{
    const api=window.electronPalette;
    const layout=(await api.readSurface()).layout;
    for(const widget of layout.widgets){
      if(widget.type==='school-systems')widget.settings={launcherPosition:{x:.3,y:.05}};
      else if(widget.type==='clock')Object.assign(widget,{x:0,y:4,w:4,h:2,visible:true});
      else if(widget.type==='quick-memo')Object.assign(widget,{x:0,y:2,w:4,h:2,visible:true});
      else widget.visible=false;
    }
    await api.writeLayout(layout);
  });
  await expect(widget(pal,'today-tasks')).toHaveCount(0);
  await check('settings-confirm',nativeLayer,async()=>{
    await clickPalette(pal,button(memo(),'빠른 메모 설정 보기'));
    const settings=pal.locator('#widget-settings-panel');
    await expect(settings).toBeVisible();
    await clickPalette(pal,settings.getByRole('checkbox',{name:'위젯 표시'}));
    await clickPalette(pal,button(settings,'위젯 설정 닫기'));
    const confirm=settings.locator('.widget-settings-confirm');
    await expect(confirm).toBeVisible();
    await shot(pal,'widget-settings-confirm');
    await clickPalette(pal,button(confirm,'변경 취소하고 닫기'));
    await expect(settings).toHaveCount(0);
  });
  const handle=()=>button(memo(),'빠른 메모 이동');
  await clickPalette(pal,handle());
  const before=await paletteLayout(pal);
  for(const [name,control] of [['minimum','높이 −'],['collision','높이 +']]){
    await check(name,nativeLayer,async()=>{
      await clickPalette(pal,button(pal,control));
      await expect(pal.getByRole('alert')).toContainText('화면 경계나 다른 위젯과 겹칩니다');
      expect(await paletteLayout(pal)).toEqual(before);
      await keys(button(pal,'안내 닫기'));
    });
  }
  const moved=await check('drag',nativeLayer,async()=>{
    await pal.evaluate(()=>{window.__b21Trace=[];});
    await clickPalette(pal,handle(),'center',160);
    const events=await pal.evaluate(()=>window.__b21Trace);
    result.observed.dragEvents=events;
    expect(events).toEqual(expect.arrayContaining([
      expect.objectContaining({type:'pointerdown',trusted:true,target:'빠른 메모 이동'}),
      expect.objectContaining({type:'pointermove',trusted:true}),
      expect.objectContaining({type:'pointerup',trusted:true}),
    ]));
    await expect.poll(async()=>part(await paletteLayout(pal),'quick-memo').x).toBeGreaterThanOrEqual(4);
  });
  if(moved)await check('resize',nativeLayer,async()=>{
    for(const expected of [3,4]){
      await clickPalette(pal,button(pal,'높이 +'));
      await expect.poll(async()=>part(await paletteLayout(pal),'quick-memo').h).toBe(expected);
    }
    const max=await paletteLayout(pal);
    await clickPalette(pal,button(pal,'높이 +'));
    await expect(pal.getByRole('alert')).toContainText('화면 경계나 다른 위젯과 겹칩니다');
    expect(await paletteLayout(pal)).toEqual(max);
    await keys(button(pal,'안내 닫기'));
  });
  await check('hide',nativeLayer,async()=>{
    await clickPalette(pal,button(memo(),'빠른 메모 숨기기'));
    await expect(memo()).toHaveCount(0);
    await showMemo();
  });
  await finish(pal);
  const saved=layouts(await read(desk));
  result.observed.geometry={before:part(before,'quick-memo'),saved:part(await paletteLayout(pal),'quick-memo')};
  await shot(pal,'geometry-before-quit');
  await quit(pal);
  ({desk,pal}=await boot());
  await check('persistence','Installed IPC geometry and visible widget',async()=>{
    expect(layouts(await read(desk))).toEqual(saved);
    await expect(memo()).toBeVisible();
    await shot(pal,'geometry-restored');
  });
  await quit(pal);
}
async function task(desk,pal){
  await check('task-crud','Installed GUI and persisted state',async()=>{
    await desk.waitForFunction(async()=> (await window.electronP0.info()).onboardingComplete);
    await desk.locator('.app-shell').waitFor({state:'attached'});
    await pal.evaluate(()=>window.electronPalette.openTool('local-tasks'));
    const panel=await poll(async()=>{
      for(const page of pages()){
        const dialog=page.getByRole('dialog',{name:'할 일 관리',exact:true});
        if(await dialog.isVisible().catch(()=>false))return dialog;
      }
    });
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('region',{name:/BOGUNON 온라인/})).toHaveCount(0);
    const input=panel.getByRole('textbox',{name:'로컬 업무 제목'});
    await input.fill('B21 GUI 할 일');
    await button(panel,'할 일 저장').click();
    await button(panel,'B21 GUI 할 일 수정').click();
    await input.fill('B21 GUI 할 일 수정본');
    await button(panel,'할 일 저장').click();
    await shot(panel.page(),'task-offline');
    await button(panel,'B21 GUI 할 일 수정본 삭제').click();
    const confirm=await poll(async()=>{
      for(const page of pages())if(await button(page,'삭제').isVisible().catch(()=>false))return button(page,'삭제');
    });
    await confirm.click();
    await expect(button(panel,'B21 GUI 할 일 수정본 삭제')).toHaveCount(0);
    const tasks=await desk.evaluate(()=>window.electronWork.tasks.load());
    expect(tasks.ok&&tasks.data.document.tasks.length===0).toBe(true);
  });
  if(await pal.locator('main').isVisible()){
    await pal.evaluate(()=>window.electronPalette.openWorkspace());
  }
  if(!await button(pal,'위젯 편집').isVisible()){
    const panel=desk.getByRole('dialog',{name:'할 일 관리',exact:true});
    if(await panel.isVisible())await button(panel,'할 일 관리 닫기').click();
  }
  await quit(pal);
}
async function gateMenu(desk,pal){
  await width(desk,'compact');
  await edit(pal);
  await keys(add(pal));
  await keys(library(pal).locator('article').filter({hasText:'빠른 메모'}).getByRole('button',{name:/^(추가|다시 표시)$/}));
  await keys(closeLibrary(pal));
  const memo=widget(pal,'quick-memo'), handle=button(memo,'빠른 메모 이동');
  const menu=pal.locator('.palette-widget-menu');
  const observe=()=>memo.evaluate(card=>{
    const measure=node=>node.getBoundingClientRect().toJSON();
    const handle=card.querySelector('.widget-frame__drag');
    const point=measure(handle);
    const target=document.elementFromPoint(point.x+point.width/2,point.y+point.height/2);
    const menu=document.querySelector('.palette-widget-menu');
    return {card:measure(card),handleExposed:handle.contains(target),target:target?.closest('.palette-widget-menu,.palette-edit-controls,.compact-school-launcher,button')?.className,
      menu:menu?measure(menu):null,display:{width:screen.width,height:screen.height,availWidth:screen.availWidth,
        availHeight:screen.availHeight,dpr:devicePixelRatio,viewportWidth:innerWidth,viewportHeight:innerHeight}};
  });
  await pal.evaluate(async()=>{
    const api=window.electronPalette;
    const layout=(await api.readSurface()).layout;
    for(const item of layout.widgets){
      if(item.type==='quick-memo')Object.assign(item,{x:3,y:7,w:6,h:4,visible:true});
      else if(item.type!=='school-systems')item.visible=false;
    }
    await api.writeLayout(layout);
  });
  await expect(widget(pal,'clock')).toHaveCount(0);
  await clickPalette(pal,handle);
  await expect(menu).toBeVisible();
  const initial=await observe();
  await shot(pal,'before-arrange');
  await check('user-arrange-retains-selection',nativeLayer,async()=>{
    await clickPalette(pal,button(pal,'배치 정리'));
    await expect.poll(async()=>part(await paletteLayout(pal),'quick-memo').y).toBe(0);
    await expect.poll(async()=>(await observe()).card.y).toBeLessThan(initial.card.y);
    await wait(700);
    const settled=await observe();
    result.observed.arrange={initial,settled};
    await shot(pal,'after-arrange-selected');
    await finish(pal);
    await edit(pal);
    await clickPalette(pal,memo);
    await expect(menu,'Fresh selection after arrangement').toBeVisible();
    const reselected=await observe();
    result.observed.arrange.reselected=reselected;
    await shot(pal,'after-arrange-reselected');
    expect(settled.card).toEqual(reselected.card);
    expect(settled.menu,JSON.stringify({settled,reselected})).not.toBeNull();
    if(!settled.handleExposed)result.observed.arrange.blockingElement=settled.target;
    console.log('GATE_ARRANGE '+JSON.stringify(result.observed.arrange));
    expect(settled.target,JSON.stringify(settled)).not.toContain('palette-widget-menu');
    expect([settled.menu.x,settled.menu.y],JSON.stringify({settled,reselected})).toEqual([reselected.menu.x,reselected.menu.y]);
  });
  await check('settings-reject-changes-during-edit','Supported settings IPC on the installed product',async()=>{
    const state=await read(desk);
    await expect(width(desk,'wide')).rejects.toThrow('Finish editing widgets before changing workspace width');
    await expect(desk.evaluate(placement=>window.electronP0.desktopSurface.placeBoard(placement),
      state.boardPlacement??{preset:'shared',target:null,iconSpace:25})).rejects.toThrow('Finish editing widgets before changing screen layout');
    expect(await read(desk)).toEqual(state);
  });
  await finish(pal);
  await check('preset-after-edit','Supported settings IPC and actual Windows window geometry',async()=>{
    const presets={};
    for(const preset of ['compact','wide','full','compact']){
      await width(desk,preset);
      await expect.poll(async()=>(await read(desk)).workspaceWidth).toBe(preset);
      await wait(500);
      presets[preset]=await pal.evaluate(()=>({viewportWidth:innerWidth,viewportHeight:innerHeight,
        width:screen.width,height:screen.height,availWidth:screen.availWidth,availHeight:screen.availHeight,dpr:devicePixelRatio}));
    }
    expect(presets.wide.viewportWidth).toBeGreaterThan(presets.compact.viewportWidth);
    result.observed.presets=presets;
    console.log('GATE_DISPLAY '+JSON.stringify(presets));
  });
  await quit(pal);
}
async function gateResize(desk,pal){
  await width(desk,'compact');
  await edit(pal);
  await keys(add(pal));
  await keys(library(pal).locator('article').filter({hasText:'빠른 메모'}).getByRole('button',{name:/^(추가|다시 표시)$/}));
  await keys(closeLibrary(pal));
  await pal.evaluate(async()=>{
    const api=window.electronPalette;
    const layout=(await api.readSurface()).layout;
    for(const item of layout.widgets){
      if(item.type==='quick-memo')Object.assign(item,{x:3,y:8,w:6,h:3,visible:true});
      else if(item.type!=='school-systems')item.visible=false;
    }
    await api.writeLayout(layout);
  });
  const memo=widget(pal,'quick-memo'),handle=button(memo,'빠른 메모 이동');
  const snap=()=>memo.evaluate(card=>{
    const handle=card.querySelector('.widget-frame__drag').getBoundingClientRect();
    const owner=document.elementFromPoint(handle.x+handle.width/2,handle.y+handle.height/2);
    return {card:card.getBoundingClientRect().toJSON(), menu:document.querySelector('.palette-widget-menu').getBoundingClientRect().toJSON(),
      menuIntercepts:!!owner?.closest('.palette-widget-menu'),handleOwner:owner?.closest('.palette-widget-menu,.palette-edit-controls,button')?.className};
  });
  await expect(widget(pal,'clock')).toHaveCount(0);
  await clickPalette(pal,handle);
  await expect(pal.locator('.palette-widget-menu')).toBeVisible();
  await check('selected-resize-at-grid-boundary',nativeLayer,async()=>{
    const beforeGrid=part(await paletteLayout(pal),'quick-memo');
    const before=await snap();
    await shot(pal,'before-boundary-resize');
    await clickPalette(pal,button(pal,'높이 +'));
    await expect.poll(async()=>part(await paletteLayout(pal),'quick-memo').h).toBe(4);
    await wait(700);
    const afterGrid=part(await paletteLayout(pal),'quick-memo');
    const after=await snap();
    result.observed.selectedResize={beforeGrid,before,afterGrid,after};
    console.log('GATE_RESIZE '+JSON.stringify(result.observed.selectedResize));
    await shot(pal,'after-boundary-resize');
    expect(afterGrid.y).toBeLessThan(beforeGrid.y);
    expect(after.menuIntercepts,JSON.stringify(after)).toBe(false);
  });
  await finish(pal);
  await quit(pal);
}
async function deepEdge(desk,pal){
  await width(desk,'compact');
  await trace(pal);
  await edit(pal);
  await keys(add(pal));
  await keys(library(pal).locator('article').filter({hasText:'빠른 메모'}).getByRole('button',{name:/^(추가|다시 표시)$/}));
  await keys(closeLibrary(pal));
  const seed=async(type,rect)=>pal.evaluate(async({type,rect})=>{
    const api=window.electronPalette;
    const layout=(await api.readSurface()).layout;
    for(const entry of layout.widgets){
      if(entry.type===type)Object.assign(entry,rect,{visible:true});
      else if(entry.type!=='school-systems')entry.visible=false;
    }
    await api.writeLayout(layout);
  },{type,rect});
  const measure=locator=>locator.evaluate(card=>{
    const m=document.querySelector('.palette-widget-menu').getBoundingClientRect(),r=card.getBoundingClientRect();
    const handle=card.querySelector('.widget-frame__drag'),h=handle.getBoundingClientRect();
    const target=document.elementFromPoint(h.left+h.width/2,h.top+h.height/2);
    return {menu:m.toJSON(),card:r.toJSON(),width:innerWidth,height:innerHeight,handleExposed:handle.contains(target),
      target:target?.closest('.palette-widget-menu, button')?.className,
      cramped:r.left<m.width+24&&innerWidth-r.right<m.width+24&&r.top<m.height+24&&innerHeight-r.bottom<m.height+24};
  });
  await seed('quick-memo',{x:3,y:7,w:6,h:4});
  const memo=widget(pal,'quick-memo'),handle=button(memo,'빠른 메모 이동');
  await clickPalette(pal,handle);
  await expect(pal.locator('.palette-widget-menu')).toBeVisible();
  await check('vertical-win32-drag',nativeLayer,async()=>{
    await pal.evaluate(()=>{window.__b21Trace=[];});
    await clickPalette(pal,handle,'center',0,-216);
    const events=await pal.evaluate(()=>window.__b21Trace);
    result.observed.verticalPointer=events;
    expect(events).toEqual(expect.arrayContaining([
      expect.objectContaining({type:'pointerdown',trusted:true,target:'빠른 메모 이동'}),
      expect.objectContaining({type:'pointermove',trusted:true}),
      expect.objectContaining({type:'pointerup',trusted:true}),
    ]));
    await expect.poll(async()=>part(await paletteLayout(pal),'quick-memo').y).toBeLessThan(7);
  });
  await check('menu-after-vertical-win32-drag','Installed Renderer hit test after Win32 input',async()=>{
    await wait(700);
    const bounds=await measure(memo);
    result.observed.afterVertical=bounds;
    await shot(pal,'after-vertical-drag');
    expect(bounds.handleExposed,JSON.stringify(bounds)).toBe(true);
  });
  await finish(pal);
  await edit(pal);
  await seed('monthly-calendar',{x:3,y:2,w:6,h:8});
  const calendar=widget(pal,'monthly-calendar');
  await clickPalette(pal,calendar.locator('.widget-frame__drag'));
  await expect(pal.locator('.palette-widget-menu')).toBeVisible();
  await check('no-clear-side','Installed Renderer geometry and DOM hit test',async()=>{
    const bounds=await measure(calendar);
    result.observed.allSides=bounds;
    await shot(pal,'no-clear-side');
    expect(bounds.cramped,JSON.stringify(bounds)).toBe(true);
    expect(bounds.menu.bottom).toBeLessThanOrEqual(bounds.height+1);
    expect(bounds.menu.right).toBeLessThanOrEqual(bounds.width+1);
    expect(bounds.menu.top).toBeGreaterThanOrEqual(0);
    expect(bounds.menu.left).toBeGreaterThanOrEqual(0);
    expect(bounds.handleExposed,JSON.stringify(bounds)).toBe(true);
  });
  await finish(pal);
  await quit(pal);
}
async function edgeMenu(desk,pal){
  await width(desk,'compact');
  await edit(pal);
  const memo=widget(pal,'quick-memo');
  await keys(add(pal));
  await keys(library(pal).locator('article').filter({hasText:'빠른 메모'}).getByRole('button',{name:/^(추가|다시 표시)$/}));
  await keys(closeLibrary(pal));
  await expect(memo).toBeVisible();
  let cramped=false;
  const samples=[];
  for(const y of [7,3,4,5]){
    await pal.evaluate(async y=>{
      const api=window.electronPalette;
      const layout=(await api.readSurface()).layout;
      for(const widget of layout.widgets){
        if(widget.type==='quick-memo')Object.assign(widget,{x:3,y,w:6,h:4,visible:true});
        else if(widget.type!=='school-systems')widget.visible=false;
      }
      await api.writeLayout(layout);
    },y);
    await expect.poll(async()=>part(await paletteLayout(pal),'quick-memo').y).toBe(y);
    const handle=button(memo,'빠른 메모 이동');
    if(!await pal.locator('.palette-widget-menu').isVisible())await clickPalette(pal,handle);
    await expect(pal.locator('.palette-widget-menu')).toBeVisible();
    const readBounds=()=>memo.evaluate(card=>{
      const m=document.querySelector('.palette-widget-menu').getBoundingClientRect(),r=card.getBoundingClientRect();
      const handle=card.querySelector('.widget-frame__drag'),h=handle.getBoundingClientRect();
      const target=document.elementFromPoint(h.left+h.width/2,h.top+h.height/2);
      return {menu:m.toJSON(),card:r.toJSON(),width:innerWidth,height:innerHeight,handleExposed:handle.contains(target),
        target:target?.closest('.palette-widget-menu, button')?.className,
        cramped:r.left< m.width+24&&innerWidth-r.right<m.width+24&&r.top<m.height+24&&innerHeight-r.bottom<m.height+24};
    });
    const transition=await readBounds();
    await wait(700);
    const stable=await readBounds();
    samples.push({y,transition,stable});
    result.observed.edges=samples;
    cramped||=stable.cramped;
    await check('menu-stays-in-bounds-y'+y,'Installed Renderer geometry',async()=>{
      expect(stable.menu.top).toBeGreaterThanOrEqual(0);
      expect(stable.menu.bottom).toBeLessThanOrEqual(stable.height+1);
      expect(stable.menu.left).toBeGreaterThanOrEqual(0);
      expect(stable.menu.right).toBeLessThanOrEqual(stable.width+1);
    });
    if(stable.cramped||!stable.handleExposed)await shot(pal,'menu-position-after-update-y'+y);
    await check('selected-handle-exposed-y'+y,'Installed Renderer geometry and DOM hit test',async()=>{
      expect(stable.handleExposed,JSON.stringify(stable)).toBe(true);
    });
    if(!stable.handleExposed){
      await finish(pal);
      await edit(pal);
      await clickPalette(pal,handle);
      await expect(pal.locator('.palette-widget-menu')).toBeVisible();
      const reselected=await readBounds();
      samples.at(-1).reselected=reselected;
      await shot(pal,'menu-position-reselected-y'+y);
      await check('reselected-handle-exposed-y'+y,'Installed Renderer geometry and DOM hit test',async()=>{
        expect(reselected.handleExposed,JSON.stringify(reselected)).toBe(true);
      });
    }
  }
  if(!cramped)result.checks['all-sides-cramped']={status:'NOT RUN',reason:'Fixture did not reach this geometry on the observed runner'};
  else result.checks['all-sides-cramped']={
    status:samples.filter(row=>row.stable.cramped).every(row=>row.stable.handleExposed)?'PASS':'FAIL',
    layer:'Actual installed Renderer geometry and DOM hit test',
  };
  await finish(pal);
  await quit(pal);
}
async function offline(desk,pal){
  await check('starter-palette-dock','Installed Renderer and IPC',async()=>{
    expect((await read(desk)).mode).toBe('palette');
    for(const type of ['clock','monthly-calendar','today-summary','today-tasks'])await expect(widget(pal,type)).toBeVisible();
    await expect(pal.locator('.palette-dock-region')).toBeVisible();
  });
  await check('mobile-off','Installed IPC',async()=>{
    const sync=await desk.evaluate(()=>window.electronWorkItems.status());
    expect(sync.ok&&sync.data.enabled===false).toBe(true);
  });
  await pal.evaluate(()=>window.electronPalette.openWorkspace());
  await check('sudari-offline-ui',nativeLayer,async()=>{
    await clickPalette(pal,button(pal,'수다리 설정'));
    const enabled=pal.getByRole('checkbox',{name:'수다리 사용'});
    if(!await enabled.isChecked())await clickPalette(pal,enabled);
    await clickPalette(pal,button(pal,'수다리 환경설정 닫기'));
    await clickPalette(pal,button(pal,'수다리 열기'));
    const assistant=await poll(async()=>{
      for(const page of pages())if(await page.getByRole('textbox',{name:'수다리에게 요청하기'}).isVisible().catch(()=>false))return page;
    });
    await expect(assistant.locator('#connection')).toHaveText('AI 미연결');
    await expect(assistant.getByRole('textbox',{name:'수다리에게 요청하기'})).toHaveJSProperty('readOnly',true);
    await shot(assistant,'sudari-offline');
  });
  await quit(pal);
}
async function calendar(desk,pal){
  await width(desk,'wide');
  await clickPalette(pal,pal.locator('.palette-dock-region [data-dock-item="toolbox"]'));
  await clickPalette(pal,button(pal,'일정 관리 열기'));
  const panel=pal.getByRole('dialog',{name:'일정 관리',exact:true});
  await expect(panel).toBeVisible({timeout:15000});
  const add=panel.getByRole('button',{name:'일정 추가',exact:true});
  await expect(add).toBeEnabled();
  await shot(pal,'calendar-before-add');
  await clickPalette(pal,add);
  const input=pal.getByLabel('일정 제목',{exact:true});
  const getEvents=()=>desk.evaluate(async()=>(await window.electronWork.events.load()).data.document.events);
  await input.fill('B21 합성 일정');
  await keys(button(pal,'일정 저장'));
  await expect.poll(async()=>(await getEvents()).map(row=>row.title)).toContain('B21 합성 일정');
  result.checks.create={status:'PASS',layer:'Windows GUI and packaged state'};
  await shot(pal,'calendar-created');
  if(!await button(pal,'일정 수정').isVisible())await keys(pal.getByRole('button',{name:/B21 합성 일정/}).last());
  await keys(button(pal,'일정 수정'));
  await input.fill('B21 수정 일정');
  await keys(button(pal,'일정 저장'));
  await expect.poll(async()=>(await getEvents()).map(row=>row.title)).toContain('B21 수정 일정');
  result.observed.edited=await getEvents();
  result.checks.update={status:'PASS',layer:'Windows GUI and packaged state'};
  await shot(pal,'calendar-edited');
  if(!await button(pal,'일정 삭제').isVisible())await keys(pal.getByRole('button',{name:/B21 수정 일정/}).last());
  await keys(button(pal,'일정 삭제'));
  await keys(button(pal.locator('.work-confirmation'),'일정 삭제'));
  await expect.poll(getEvents).toEqual([]);
  result.observed.deleted=await getEvents();
  await shot(pal,'calendar-deleted');
  await quit(pal);
}
async function workspace(desk,pal){
  await clickPalette(pal,pal.locator('.palette-dock-region [data-dock-item="settings"]'));
  await expect(desk.getByText('업무 공간 너비',{exact:true})).toBeVisible({timeout:20000});
  await shot(desk,'workspace-prior-settings');
  await pal.evaluate(()=>window.electronPalette.openWorkspace());
  await expect(desk.locator('.app-shell.has-start-home')).toBeVisible({timeout:10000});
  const cdp=await browser.newBrowserCDPSession();
  const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
  const pid=processInfo.find(p=>p.type==='browser')?.id;
  if(!pid)throw Error('Workspace process unavailable');
  const ps=spawnSync('powershell.exe',['-NoProfile','-File',resolve('scripts/qa/beta21-public-rc/window-state.ps1'),'-ProcessId',String(pid)],{encoding:'utf8',timeout:10000});
  if(ps.status!==0)throw Error('Native window state unavailable');
  result.observed.windows=JSON.parse(ps.stdout);
  expect(result.observed.windows.some(w=>w.Title==='BOGUNON DESK'&&w.Visible)).toBe(true);
  await shot(desk,'workspace-start');
  await quit(pal);
}
try{
  const {desk,pal}=await boot();
  result.checks['profile-and-onboarding']={status:'PASS',layer:'Installed Renderer and packaged IPC'};
  const operation={'widget-layer':layers,'widget-geometry':widgetGeometry,calendar,workspace,'offline-ui':offline,task,'edge-menu':edgeMenu,'deep-edge':deepEdge,'gate-menu':gateMenu,'gate-resize':gateResize}[scenario];
  const passed=await check(scenario,'Windows installed GUI and packaged state',()=>operation(desk,pal));
  if(!passed&&!pal.isClosed())await shot(pal,'failure-palette').catch(()=>{});
} catch(error){
  result.checks.run={status:'FAIL',reason:String(error.message).split('\n')[0],layer:'Windows setup or execution'};
} finally{
  if(child&&child.exitCode===null)spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',timeout:10000});
  for(const stage of scenario==='widget-geometry'?['collision','drag','resize','hide','persistence']:[]){
    result.checks[stage]??={status:'NOT RUN',reason:'Preceding editor step did not complete'};
  }
  result.status=Object.values(result.checks).every(check=>check.status==='PASS')&&!result.rendererErrors.length?'PASS':'PARTIAL';
  await save();
}
process.exit(result.status==='PASS'?0:1);
