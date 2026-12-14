import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { _electron as electron, expect } from '@playwright/test';

const profileId = randomUUID();
const app = await electron.launch({
  chromiumSandbox: true,
  args: [resolve('build/electron-p0-app')],
  env: { ...process.env, ELECTRON_P0_TEST_RUN: profileId, ELECTRON_P0_DEV_URL: '' },
});
try {
  const page = await app.firstWindow();
  await page.screenshot({path: 'artifacts/beta19/desktop-first-window.png'});
  const dock = page.getByRole('navigation', { name: '주요 기능' });
  await expect(dock).toBeVisible();
  assert.ok((await page.evaluate(() => window.electronP0.info())).userData.includes(profileId));
  const schoolSetup = page.getByRole('dialog', {name:'학교 초기 설정', exact:true});
  await expect(schoolSetup).toBeVisible();
  await page.screenshot({path: 'artifacts/beta19/desktop-initial-school-setup.png'});
  await schoolSetup.getByRole('button', {name:'나중에 설정', exact:true}).click();
  await expect(schoolSetup).toHaveCount(0);
  await expect(page.getByRole('region', {name:'오늘 업무 시작'})).toBeVisible();
  await expect(page.getByRole('heading', {name:'오늘 일정', exact:true})).toBeVisible();
  await expect(page.getByRole('region', {name:'오늘 할 일', exact:true})).toBeVisible();
  const bounds = await dock.boundingBox();
  const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  assert.ok(bounds && bounds.width > 0 && bounds.height > 0);
  assert.ok(bounds.x >= -1 && bounds.y >= -1 &&
    bounds.x + bounds.width <= viewport.width + 1 && bounds.y + bounds.height <= viewport.height + 1);
  await page.screenshot({path: 'artifacts/beta19/desktop-dock.png'});
  await writeFile('artifacts/beta19/desktop-geometry.json', JSON.stringify({viewport, dock: bounds}));
  await page.getByRole('button', {name:'전체 업무 도구', exact:true}).click();
  await expect(page.getByRole('dialog', {name:'업무 도구', exact:true})).toBeVisible();
  await page.screenshot({path: 'artifacts/beta19/desktop-tools.png'});
  await page.getByRole('dialog', {name:'업무 도구', exact:true})
    .getByRole('button', {name:'공문작업실', exact:true}).click();
  await expect(page.getByRole('heading', {name:'공문작업실', exact:true})).toBeVisible();
  await page.screenshot({path: 'artifacts/beta19/desktop-official-workspace.png'});
} finally {
  await app.close();
}
