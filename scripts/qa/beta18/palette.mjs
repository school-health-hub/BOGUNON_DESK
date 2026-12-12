import {fileURLToPath} from 'node:url';
// Run against the repository's Vite Palette renderer with isolated synthetic preload data.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const origin = process.env.SUDARI_VITE_ORIGIN ?? 'http://127.0.0.1:5174';
const output = new URL('../../../artifacts/beta18/', import.meta.url);
const browser = await chromium.launch({ channel:'chrome', args: ['--no-sandbox'] });
const day = '2026-12-12';
const task = {
  id: '11111111-1111-4111-8111-111111111111', title: '합성 보건업무', scheduledDate: day,
  dueDate: null, completed: false, priority: 'normal', category: '보고', dday: false,
};
const other = { ...task, id: '22222222-2222-4222-8222-222222222222', title: '합성 점검 업무' };
const widgets = [
  ['clock',3,0,3,3], ['today-summary',6,0,6,3], ['monthly-calendar',3,3,5,8], ['today-tasks',8,3,4,6], ['school-systems',0,0,12,2],
].map(([type,x,y,w,h]) => ({ id: 'widget-' + type, type, x,y,w,h,visible: true }));
const layout = { version: 1, gridProfile: 'modern-rose-c', widgets, appearance: { background: 'warm-gray', cardStyle: 'default', cornerStyle: 'soft' } };
const dock = { version: 2, items: ['home', 'toolbox', 'official-document', 'quick-memo', 'settings'].map(id => ({id,visible:true})) };
const failures = [];
const capture = async (page, name) => {
  await page.screenshot({ path: fileURLToPath(new URL(name + '.png', output)), animations: 'disabled' });
};
async function start(tasks = [], options = {}) {
  const page = await browser.newPage({ viewport: options.viewport ?? { width: 1440, height: 900 }, timezoneId: 'Asia/Seoul' });
  page.on('pageerror', error => failures.push(error.message));
  const instant = new Date(options.morning ? '2026-12-12T00:00:00Z' : '2026-12-12T13:00:00Z');
  await page.clock.setFixedTime(instant);
  await page.addInitScript(({layout,dock,tasks,options}) => {
    const stop = () => {};
    const actions = [], seen = new Set(options.skipGreeting ? ['skip-first'] : []);
    let preferences = { enabled: !options.disabled, hidden: false, height: 160, position: null, pausedUntil: 0 };
    let currentTasks = tasks, revision = 0, suppressed = false, taskListeners = new Set(), statusListener;
    const profileKey = 'qa-monitor', ownedWidgetIds = layout.widgets.map(w => w.id);
    const surface = { profileKey, layout, ownedWidgetIds, dockVisible: true, profiles: [{profileKey,ownedWidgetIds,label:'Cloud QA',connected:true}] };
    const ok = data => ({ok:true,data});
    const action = name => { actions.push(name); };
    window.electronPalette = {
      readSettings: async () => ({ version: 1, dashboard: layout, dock }), readSurface: async () => surface,
      readOnlineHealthRoom: async () => ({enabled:false,url:''}), readMemo: async () => ok({text:''}),
      writeLayout: async () => surface, onSurfaceChanged: () => stop, onSettingsActive: () => stop,
      setHitRegions: async regions => { window.sudariQa.regions = regions; }, ready: async () => {},
      setInteractive: async () => {}, openTool: async id => action(id), openWorkspace: async () => action('desk'),
    };
    window.electronPaletteTasks = { load: async () => ok({document:{version:1, revision, tasks:currentTasks},recovered:false}),
      onChange: listener => { taskListeners.add(listener); return () => taskListeners.delete(listener); } };
    window.electronPaletteCalendarEvents = { load: async () => ok({document:{version:1,revision:0,timeZone:'Asia/Seoul',events:[]},recovered:false}), onChange: () => stop };
    window.electronSchoolShortcuts = {load:async()=>ok({schoolName:'합성 QA 학교',revision:0,environment:'school',readonly:false,visibility:{portal:true,neis:true,edufine:true,evpn:false},available:{portal:true,neis:true,edufine:true,evpn:false}}),onChange:()=>stop,open:async()=>ok({status:'launched'})};
    window.electronSudari = {
      read: async () => structuredClone(preferences), save: async value => (preferences = structuredClone(value)),
      claim: async keys => {
        if (seen.delete('skip-first')) { keys.forEach(key => seen.add(key)); return 'seen'; }
        if (suppressed || preferences.hidden || preferences.pausedUntil > Date.now() ) return 'suppressed';
        if (keys.every(key => seen.has(key))) return 'seen';
        keys.forEach(key => seen.add(key)); return 'shown';
      },
      action: async name => action(name), status: async () => ({version:null,suppressed}),
      onStatusChanged: listener => { statusListener = listener; return stop; },
    };
    window.sudariQa = { actions, getPrefs: () => preferences,
      change: tasks => { currentTasks = tasks; revision++; taskListeners.forEach(fn => fn()); },
      suppress: value => { suppressed = value; statusListener?.(); } };
  }, {layout,dock,tasks,options});
  await page.goto(origin + '/palette/');
  try{await page.getByRole('main', { name: 'BOGUNON DESK 바탕화면 위젯' }).waitFor();}catch(error){console.log(JSON.stringify({errors:failures,body:await page.locator('body').innerText()}));throw error;}
  await page.getByRole('button', { name: '수다리 설정', exact: true }).waitFor();
  if (!options.disabled) {
    await page.getByRole('button', { name: '수다리 메뉴', exact: true }).waitFor();
    await page.locator('.sudari-character img').evaluate(image => image.decode());
  }
  return page;
}
async function expectPose(page, pose) {
  await page.waitForFunction(pose => document.querySelector('.sudari-character img')?.getAttribute('src')?.includes('/' + pose + '.png'), pose);
  await page.locator('.sudari-character img').evaluate(image => image.decode());
}
const geometry=[];
async function checkPanel(page,size){
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const char=await page.locator('.sudari-character').boundingBox(),box=await page.getByRole('region',{name:/수다리 클릭 메뉴|수다리 환경설정/}).boundingBox();
 assert(box&&char,'Popup and character must exist');
 const viewport=page.viewportSize();assert(box.x>=7&&box.y>=7&&box.x+box.width<=viewport.width-7&&box.y+box.height<=viewport.height-7,'Popup outside viewport');
 const occupied=await page.locator('[data-widget-type], .palette-dock-region, .compact-school-launcher, .palette-edit-controls').evaluateAll(elements=>elements.map(e=>{const r=e.getBoundingClientRect();return {className:e.className,x:r.x,y:r.y,width:r.width,height:r.height};}));
 const overlaps=r=>r.width>0&&r.height>0&&box.x<r.x+r.width-.5&&box.x+box.width>r.x+.5&&box.y<r.y+r.height-.5&&box.y+box.height>r.y+.5;
 if(occupied.some(overlaps))console.log(JSON.stringify({viewport,box,char,collisions:occupied.filter(overlaps)}));
 assert(!occupied.some(overlaps),'Popup overlaps a widget/Dock/Launcher/control');
 const dx=Math.max(char.x-box.x-box.width,box.x-char.x-char.width,0),dy=Math.max(char.y-box.y-box.height,box.y-char.y-char.height,0);
 if(size.width===1440)assert(Math.hypot(dx,dy)<100,'Popup too far from character');
 geometry.push({viewport,box,character:char,gap:Math.hypot(dx,dy)});
}
try {
 for(const size of [{width:1440,height:900},{width:1280,height:800},{width:900,height:680}]){
  const p=await start([{...task,priority:'high',dueDate:day}],{viewport:size});
  await p.getByRole('button',{name:'학교 업무 시스템',exact:true}).waitFor();
  await expectPose(p,'urgent');await capture(p,'P01-launcher-notice-'+size.width);
  await p.getByRole('button',{name:'수다리 메뉴',exact:true}).click();
  await checkPanel(p,size);await capture(p,'P02-near-menu-'+size.width);
  await p.getByRole('button',{name:'환경설정',exact:true}).click();
  await checkPanel(p,size);
  assert.equal(await p.getByText(/\bDIP\b/).count(),0);
  await capture(p,'P03-near-preferences-'+size.width);await p.close();
 }
 assert.deepEqual(failures,[]);
 const {writeFile}=await import('node:fs/promises');await writeFile(fileURLToPath(new URL('PALETTE-UI.json',output)),JSON.stringify({source:process.env.GITHUB_SHA,scope:'Product Palette / synthetic school shortcuts & data / Chrome viewport, not OS workArea',geometry,pageErrors:failures},null,2));
}finally{await browser.close();}
