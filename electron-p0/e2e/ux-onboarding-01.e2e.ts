import { expect, test, _electron as electron } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

test('first-run guide, account review, and repeat launch stay within an isolated profile', async () => {
  const base = process.env.UX_ONBOARDING_QA_TEMP;
  if (!base) throw Error('Set UX_ONBOARDING_QA_TEMP to an isolated temporary directory');
  await mkdir(base, { recursive: true });
  const root = await mkdtemp(join(base, 'profile-'));
  const evidence = join(base, 'evidence');
  await mkdir(evidence, { recursive: true });
  const id = randomUUID();
  const launch = (runId = id) => electron.launch({
    chromiumSandbox: true,
    args: [join(process.cwd(), 'build/electron-p0-app')],
    env: { ...process.env, RUNNER_TEMP: base, ELECTRON_P0_QA_PROFILE: '1', ELECTRON_P0_QA_ROOT: root, ELECTRON_P0_TEST_RUN: runId, ELECTRON_P0_DEV_URL: '' },
  });
  let app = await launch();
  try {
    let page = await app.firstWindow();
    const pageErrors: string[] = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    const guide = page.getByRole('dialog', { name: 'BOGUNON DESK 시작 안내' });
    await expect(guide).toBeVisible({ timeout: 20_000 });
    expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().filter(window => window.isVisible()).length)).toBe(1);
    await expect(page.getByRole('navigation', { name: '주요 기능' })).toHaveCount(0);
    await page.screenshot({ path: join(evidence, 'first-run-welcome.png') });
    await guide.getByRole('button', { name: '다음' }).click();
    await guide.getByRole('button', { name: '다음' }).click();
    await guide.getByRole('button', { name: /설정에서 계정 연결하기/ }).click();
    await page.screenshot({ path: join(evidence, 'first-run-account.png') });
    await guide.getByRole('button', { name: '다음' }).click();
    await expect(guide.getByText(/준비가 끝났습니다/)).toBeVisible();
    expect(await guide.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
    await guide.getByRole('button', { name: 'BOGUNON DESK 시작하기' }).click();
    await expect(guide).toHaveCount(0);
    const marker = join(root, 'test-runs', id, 'user-data', 'poc-settings', 'onboarding.json');
    expect(JSON.parse(await readFile(marker, 'utf8'))).toEqual({ version: 1, completed: true });
    const settings = page.getByRole('dialog', { name: '설정' });
    await expect(settings.getByText(/이 PC에서 사용할 학교 정보를 설정합니다/)).toBeVisible();
    await page.screenshot({ path: join(evidence, 'school-settings-980x700.png') });
    await app.evaluate(({ BrowserWindow }) => {
      const workspace = BrowserWindow.getAllWindows().find(window => !window.webContents.getURL().includes('/palette/'));
      workspace?.webContents.send('p2:account:review', { id: 'synthetic-review', kind: 'signIn', message: 'internal', detail: 'internal' });
    });
    const review = page.getByRole('dialog', { name: 'BOGUNON 계정 연결' });
    await expect(review).toBeVisible();
    await expect(review.getByRole('button', { name: 'Google 계정으로 연결하기' })).toBeVisible();
    expect(await review.evaluate(element => { const rect = element.getBoundingClientRect(); return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight; })).toBe(true);
    await page.screenshot({ path: join(evidence, 'account-review-980x700.png') });
    await page.keyboard.press('Escape');
    await expect(review).toHaveCount(0);
    await app.close();
    app = await launch();
    page = await app.firstWindow();
    await expect(page.getByRole('dialog', { name: 'BOGUNON DESK 시작 안내' })).toHaveCount(0);
    await expect.poll(() => app.windows().some(window => window.url().includes('/palette/'))).toBe(true);
    const palettes = app.windows().filter(window => window.url().includes('/palette/'));
    const home = await Promise.any(palettes.map(async palette => {
      const button = palette.getByRole('navigation', { name: '주요 기능' }).getByRole('button', { name: '홈', exact: true });
      await button.waitFor({ timeout: 10_000 });
      return button;
    }));
    const workspaceState = () => app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()
        .filter(window => !window.webContents.getURL().includes('/palette/'))
        .map(window => ({ id: window.id, visible: window.isVisible(), minimized: window.isMinimized() })),
    );
    const [workspace] = await workspaceState();
    if (!workspace) throw Error('Expected the existing Workspace window');
    await expect.poll(workspaceState).toEqual([{ ...workspace, visible: false, minimized: false }]);
    await home.click();
    await expect.poll(workspaceState).toEqual([{ ...workspace, visible: true, minimized: false }]);
    await app.evaluate(({ BrowserWindow }, id) => BrowserWindow.fromId(id)?.minimize(), workspace.id);
    await expect.poll(async () => (await workspaceState())[0]?.minimized).toBe(true);
    await home.click();
    await expect.poll(workspaceState).toEqual([{ ...workspace, visible: true, minimized: false }]);
    const workspacePage = app.windows().find(window => !window.url().includes('/palette/'));
    if (!workspacePage) throw Error('Workspace renderer was not found');
    const start = workspacePage.getByRole('region', { name: '오늘 업무 시작' });
    await expect(start.getByRole('heading', { name: '오늘의 보건실' })).toBeVisible();
    const tools = workspacePage.getByRole('region', { name: '빠른 업무 시작' });
    await expect(tools.getByRole('button', { name: '전체 업무 도구' })).toBeVisible();
    await expect.poll(() => workspacePage.evaluate(async () =>
      (await window.electronGoogleCalendar?.status())?.phase,
    )).toBe('unavailable');
    await workspacePage.screenshot({ path: join(evidence, 'dock-home-workspace.png') });
    await tools.getByRole('button', { name: '빠른 메모', exact: true }).click();
    const memo = workspacePage.getByRole('dialog', { name: '빠른 메모' });
    await expect(memo).toBeVisible();
    await memo.getByRole('button', { name: '빠른 메모 닫기' }).click();
    await start.getByRole('button', { name: '일정 추가', exact: true }).click();
    await expect(workspacePage.getByRole('textbox', { name: '일정 제목' })).toBeVisible();
    await app.close();
    const legacyId = randomUUID();
    const existingSettings = await readFile(join(root, 'test-runs', id, 'user-data', 'poc-settings', 'layout.json'));
    const legacySettingsDir = join(root, 'test-runs', legacyId, 'user-data', 'poc-settings');
    await mkdir(legacySettingsDir, { recursive: true });
    await writeFile(join(legacySettingsDir, 'layout.json'), existingSettings);
    app = await launch(legacyId);
    page = await app.firstWindow();
    await expect(page.getByRole('dialog', { name: 'BOGUNON DESK 시작 안내' })).toHaveCount(0);
    await expect.poll(() => app.windows().some(window => window.url().includes('/palette/'))).toBe(true);
    expect(await readFile(join(legacySettingsDir, 'layout.json'))).toEqual(existingSettings);
    expect(JSON.parse(await readFile(join(legacySettingsDir, 'onboarding.json'), 'utf8'))).toEqual({ version: 1, completed: true });
    expect(pageErrors).toEqual([]);
  } finally { await app.close(); }
});
