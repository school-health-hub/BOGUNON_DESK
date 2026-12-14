import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { _electron, expect } from '@playwright/test';

const out = resolve('artifacts/beta19-final');
const root = await mkdtemp(join(tmpdir(), 'b19-workspace-'));
const id = randomUUID();
const profile = join(root, 'profile');
const settings = join(profile, 'test-runs', id, 'user-data', 'poc-settings');
await mkdir(settings, { recursive: true });
await mkdir(out, { recursive: true });
await writeFile(join(settings, 'onboarding.json'), JSON.stringify({ version: 1, completed: true }));
await writeFile(join(settings, 'desktop-surface.json'), JSON.stringify({
  version: 2, mode: 'window', profiles: {}, dockProfileKey: null,
  boardPlacement: { preset: 'shared', target: null, iconSpace: 25 },
}));
const app = await _electron.launch({
  executablePath: process.env.SUDARI_QA_ELECTRON,
  chromiumSandbox: true,
  args: [resolve('build/electron-p0-app')],
  env: {
    ...process.env, RUNNER_TEMP: root, ELECTRON_P0_QA_PROFILE: '1',
    ELECTRON_P0_QA_ROOT: profile, ELECTRON_P0_TEST_RUN: id, ELECTRON_P0_DEV_URL: '',
  },
});
try {
  await expect.poll(() => app.windows().some(page => page.url().endsWith('/palette/index.html'))).toBe(true);
  const palette = app.windows().find(page => page.url().endsWith('/palette/index.html'));
  const workspace = app.windows().find(page => page !== palette);
  const grid = palette.locator('main.modern-rose-grid');
  await expect(grid).toBeVisible();
  const initial = await workspace.evaluate(() => window.electronP0.desktopSurface.read());
  assert.equal(initial.mode, 'palette');
  assert.equal(initial.workspaceWidth, undefined);
  const sizes = [];
  const area = await app.evaluate(({ screen }) => screen.getPrimaryDisplay().workArea);
  for (const [preset, ratio] of [['compact', .4], ['standard', .55], ['wide', .75], ['full', .75]]) {
    const state = await workspace.evaluate(preset => window.electronP0.desktopSurface.setWorkspaceWidth(preset), preset);
    assert.deepEqual(state.profiles, initial.profiles);
    await expect.poll(() => palette.evaluate(() => innerWidth)).toBe(Math.round(area.width * ratio));
    await expect.poll(() => grid.evaluate(node => parseFloat(node.style.getPropertyValue('--mrc-grid-width'))))
      .toBe(Math.round(area.width * ratio) - 32);
    sizes.push({ preset, windowWidth: await palette.evaluate(() => innerWidth), gridWidth: await grid.evaluate(node => node.style.getPropertyValue('--mrc-grid-width')) });
    await palette.screenshot({ path: join(out, `workspace-${preset}.png`) });
  }
  await workspace.evaluate(() => window.electronP0.desktopSurface.setWorkspaceWidth(null));
  assert.deepEqual(await workspace.evaluate(() => window.electronP0.desktopSurface.read()), initial);
  await palette.evaluate(() => window.electronPalette.openWorkspace());
  assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => !w.webContents.getURL().includes('/palette/')).isVisible()), false);
  await writeFile(join(out, 'workspace-measurements.json'), JSON.stringify({ area, sizes, mode: initial.mode }, null, 2));
} finally {
  await app.close();
}
