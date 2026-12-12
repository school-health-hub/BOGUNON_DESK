// Run against the repository's Vite Palette renderer with isolated synthetic preload data.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const origin = process.env.SUDARI_VITE_ORIGIN ?? 'http://127.0.0.1:5174';
const output = new URL('./renderer/', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.SUDARI_CHROMIUM ?? '/usr/bin/chromium', args: ['--no-sandbox'] });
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
  await page.screenshot({ path: new URL(name + '.png', output).pathname, animations: 'disabled' });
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
  const page = await start([], { disabled:true });
  assert.equal(await page.getByRole('button', { name: '수다리 메뉴', exact:true }).count(), 0);
  assert.equal(await page.locator('[data-widget-type]').count(), 4);
  await page.getByRole('button', { name:'수다리 설정', exact:true }).click();
  await page.getByRole('checkbox', { name:'수다리 사용' }).check();
  await page.getByRole('button', { name:'수다리 환경설정 닫기' }).click();
  await expectPose(page, 'idle');
  await capture(page, '01-idle-dock-widgets');
  const trigger = page.getByRole('button', { name:'수다리 메뉴', exact:true });
  await trigger.click();
  await capture(page, '08-click-menu');
  const expectAction = async (label, action) => {
    await page.getByRole('button', { name:label, exact:true }).click();
    await page.waitForFunction(action => window.sudariQa.actions.includes(action), action);
    await trigger.click();
  };
  await expectAction('오늘의 보건업무', 'local-tasks');
  await expectAction('공문 캡처로 업무 생성', 'capture');
  await expectAction('BOGUNON DESK 열기', 'desk');
  await expectAction('업데이트 확인', 'updates');
  await expectAction('프로그램 종료', 'quit');
  await page.getByRole('button', {name:'통합 캘린더', exact:true}).click();
  await trigger.waitFor({state:'hidden'});
  await page.keyboard.press('Escape');
  await trigger.waitFor();
  await trigger.click();
  await page.getByRole('button', {name:'알림 잠시 끄기',exact:true}).click();
  await page.getByRole('button', {name:'30분',exact:true}).click();
  await page.getByText('알림 잠시 끄기 · 일시 중지 중').waitFor();
  await capture(page, '09-pause');
  await page.getByRole('button', {name:'수다리 환경설정 닫기'}).click();
  await trigger.click();
  await page.getByRole('button', {name:'수다리 잠시 숨기기',exact:true}).click();
  await page.getByRole('button', {name:'수다리 다시 표시',exact:true}).waitFor();
  await capture(page, '10-hidden');
  await page.getByRole('button', {name:'수다리 다시 표시',exact:true}).click();
  await trigger.waitFor();
  await capture(page, '11-restored');
  const initial = await trigger.boundingBox();
  const x = initial.x + initial.width / 2, y = initial.y + initial.height / 2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x-210,y-12,{steps:12});
  await page.mouse.up();
  await page.waitForFunction(() => window.sudariQa.getPrefs().position !== null);
  await page.getByRole('button', {name:'수다리 설정',exact:true}).click();
  const height = page.getByRole('slider', {name:'캐릭터 높이',exact:true});
  await height.focus();
  await page.keyboard.press('End');
  await page.getByRole('button', {name:'높이 저장',exact:true}).click();
  await page.waitForFunction(() => window.sudariQa.getPrefs().height === 240);
  await page.close();

  const variants = [
    ['02-greeting', [], {morning:true}, 'greeting', '좋은 아침'],
    ['03-briefing', [task], {morning:true,skipGreeting:true}, 'reminder', '오늘 처리할 업무가 1건'],
    ['04-urgent', [{...task,dueDate:day,priority:'high'}], {}, 'urgent', '긴급 업무가 1건'],
    ['05-due-today', [{...task,dueDate:day}], {}, 'reminder', '오늘 마감인 업무가 1건'],
    ['12-small-screen', [], {viewport:{width:900,height:600}}, 'idle', null],
  ];
  for (const [name,tasks,options,pose,text] of variants) {
    const scene = await start(tasks, options);
    await expectPose(scene, pose);
    if (text) await scene.locator('.sudari-bubble').getByText(text,{exact:false}).waitFor();
    assert.equal(await scene.locator('.sudari-bubble').getByText(task.title,{exact:false}).count(),0);
    await capture(scene,name);
    await scene.close();
  }
  const completion = await start([task,other]);
  await completion.locator('.sudari-character').waitFor();
  await completion.waitForTimeout(1100);
  await completion.getByRole('button', {name:'수다리 메뉴',exact:true}).click();
  await completion.getByRole('button', {name:'통합 캘린더',exact:true}).click();
  await completion.getByRole('button', {name:'수다리 메뉴',exact:true}).waitFor({state:'hidden'});
  await completion.evaluate(tasks => window.sudariQa.change(tasks), [{ ...task, completed:true, completedOn:day },other]);
  await completion.waitForTimeout(300);
  await completion.keyboard.press('Escape');
  await expectPose(completion,'success');
  await capture(completion,'06-completion');
  await completion.waitForTimeout(3200);
  await completion.evaluate(tasks => window.sudariQa.change(tasks), [task,other].map(item => ({...item,completed:true,completedOn:day})));
  await expectPose(completion,'all-done');
  await capture(completion,'07-all-done');
  assert.deepEqual(failures, []);
  console.log('PASS — Palette renderer states, actions, preferences, placement and privacy');
} finally {
  await browser.close();
}
