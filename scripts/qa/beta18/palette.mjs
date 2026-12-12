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
  ['clock',3,0,3,3], ['today-summary',6,0,6,3], ['monthly-calendar',3,3,5,8], ['today-tasks',8,3,4,6],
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
  await page.getByRole('main', { name: 'BOGUNON DESK 바탕화면 위젯' }).waitFor();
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
try {
 const disabled=await start([],{disabled:true});
 assert.equal(await disabled.getByRole('button',{name:'수다리 메뉴',exact:true}).count(),0);
 assert.equal(await disabled.locator('[data-widget-type]').count(),4);await disabled.close();
 const p=await start([{...task,priority:'high',dueDate:day}],{});
 await expectPose(p,'urgent');await capture(p,'01-integrated-palette-sudari');
 await p.getByRole('button',{name:'수다리 메뉴',exact:true}).click();await capture(p,'02-sudari-menu');
 await p.getByRole('button',{name:'환경설정',exact:true}).click();await capture(p,'03-sudari-preferences');
 assert.deepEqual(failures,[]);console.log('PASS integrated product Palette; synthetic Preload, no native Windows claims');
}finally{await browser.close();}
