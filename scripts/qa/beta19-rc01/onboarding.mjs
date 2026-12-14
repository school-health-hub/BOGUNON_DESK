import { _electron, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

const root = join(process.env.RC_PRIVATE, 'first-run');
const out = process.env.RC_EVIDENCE;
const env = {};
for (const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS']) {
  if (process.env[key]) env[key] = process.env[key];
}
Object.assign(env, {
  APPDATA: join(root, 'appdata'), LOCALAPPDATA: join(root, 'localappdata'),
  TEMP: join(root, 'temp'), TMP: join(root, 'temp'), RUNNER_TEMP: root,
  ELECTRON_P0_QA_PROFILE: '1', ELECTRON_P0_QA_ROOT: join(root, 'profile'),
  ELECTRON_P0_TEST_RUN: randomUUID(), NODE_ENV: 'production'
});
for (const dir of [env.APPDATA, env.LOCALAPPDATA, env.TEMP, env.ELECTRON_P0_QA_ROOT]) {
  await mkdir(dir, { recursive: true });
}
const result = { onboarding: 'NOT RUN', compact: 'NOT RUN' };
let app;
try {
  app = await _electron.launch({ executablePath: process.env.FINAL02_INSTALL_EXE, env, chromiumSandbox: true, timeout: 60000 });
  const page = await app.firstWindow();
  const wizard = page.getByRole('dialog', {name:'BOGUNON DESK 시작 안내'});
  await expect(wizard).toBeVisible({timeout:20000});
  await page.screenshot({path:join(out,'onboarding.png')});
  for (let step=0; step<3; step++) await wizard.getByRole('button',{name:'다음',exact:true}).click();
  await wizard.getByRole('button',{name:'BOGUNON DESK 시작하기'}).click();
  let palette;
  await expect.poll(async () => {
    for (const win of app.windows()) {
      if (await win.locator('main.desktop-palette').isVisible().catch(()=>false)) {
        palette=win;
        return true;
      }
    }
    return false;
  }, {timeout:30000}).toBe(true);
  result.onboarding='PASS';
  await palette.screenshot({path:join(out,'desktop-palette.png'),timeout:8000});
  await palette.getByRole('button',{name:'수다리 설정',exact:true}).click({timeout:8000});
  const enable=palette.getByRole('checkbox',{name:'수다리 사용'});
  await enable.click({timeout:8000});
  await expect.poll(async()=>await palette.evaluate(async()=>(await window.electronSudari.read()).enabled),{timeout:10000}).toBe(true);
  const close=palette.getByRole('button',{name:'수다리 환경설정 닫기'});
  if(await close.isVisible())await close.click({timeout:8000});
  await palette.getByRole('button',{name:'수다리 메뉴'}).click({timeout:10000});
  const panel=palette.locator('.sudari-panel-compact');
  await expect(panel).toBeVisible();
  result.geometry=await panel.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,scroll:el.scrollHeight-el.clientHeight}));
  result.buttons=await panel.getByRole('group',{name:'빠른 업무'}).getByRole('button').allTextContents();
  await palette.screenshot({path:join(out,'sudari-windows.png')});
  expect(result.geometry).toEqual({width:360,height:456,scroll:0});
  expect(result.buttons).toEqual(['오늘의 업무','문서 작성','공문 정리','할 일 등록']);
  result.compact='PASS';
} catch(error) {
  result.error=error.message.split('\n')[0].slice(0,250);
  process.exitCode=1;
} finally {
  await writeFile(join(out,'ONBOARDING.json'),JSON.stringify(result,null,2));
  if(app)await app.close();
}
