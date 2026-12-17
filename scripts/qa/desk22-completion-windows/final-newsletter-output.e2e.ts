import { expect, test, _electron as electron } from '@playwright/test';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { createNewsletterProject } from '../../src/newsletter/project';
import { createNewsletterDesignState } from '../../src/newsletter/rendering/designSchema';
import { upgradeNewsletterDesignStateV2 } from '../../src/newsletter/rendering/designState';

test('synthetic newsletter creates actual A4 PNG and PDF', async () => {
  test.setTimeout(240000);
  const evidence = process.env.UX_CLEANUP_EVIDENCE;
  if (!evidence) throw Error('UX_CLEANUP_EVIDENCE is required');
  await mkdir(evidence, { recursive: true });
  const root = await mkdtemp(join(tmpdir(), 'bogunon-ux-cleanup-03-'));
  const runId = randomUUID();
  const settings = join(root, 'test-runs', runId, 'user-data', 'poc-settings');
  await mkdir(settings, { recursive: true });
  await writeFile(join(settings, 'onboarding.json'), JSON.stringify({ version: 1, completed: true }));
  const launch = () => electron.launch({
    ...(process.platform === 'win32' ? {
      executablePath: createRequire(import.meta.url).resolve('electron/package.json').replace(/package\.json$/u, 'dist/electron.exe'),
    } : {}),
    chromiumSandbox: true,
    args: [join(process.cwd(), 'build/electron-p0-app')],
    env: { ...process.env, ELECTRON_P0_QA_PROFILE: '1', ELECTRON_P0_QA_ROOT: root, ELECTRON_P0_TEST_RUN: runId, ELECTRON_P0_DEV_URL: '' },
  });
  // The native close and save/leave behavior are asserted below. Stop the isolated
  // instance explicitly between the two launches so hidden Palette windows cannot hold it open.
  type App = Awaited<ReturnType<typeof launch>>;
  const children = new WeakMap<App, ReturnType<App['process']>>();
  const start = async () => {
    const instance = await launch();
    children.set(instance, instance.process());
    return instance;
  };
  const stop = async (instance: App) => {
    const child = children.get(instance);
    if (!child) throw Error('Synthetic child was not registered');
    if (child.exitCode !== null || child.signalCode !== null) return;
    await Promise.all([
      new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('Synthetic instance did not exit')), 10_000);
        child.once('exit', () => { clearTimeout(timer); resolve(); });
      }),
      instance.evaluate(({app}) => app.exit(0)).catch(() => {}),
    ]);
  };
  const app = await start();
  app.context().setDefaultTimeout(15000);
  app.process().stderr?.on("data",bytes=>{void writeFile(join(evidence,"output-main-stderr.log"),bytes,{flag:"a"})});
  const progress=async(name:string)=>writeFile(join(evidence,"output-progress.log"),name+"\n",{flag:"a"});
  await progress("launched");
  try {
    await expect.poll(() => app.windows().some(page => page.url().includes('/palette/'))).toBe(true);
    const findDockPalette = async () => {
      for (const page of app.windows()) {
        if (page.url().includes('/palette/') && await page.locator('.palette-dock-region [data-dock-item="toolbox"]').count()) return page;
      }
      return undefined;
    };
    await expect.poll(async () => Boolean(await findDockPalette())).toBe(true);
    const palette = await findDockPalette();
    const workspace = app.windows().find(page => !page.url().includes('/palette/'));
    if (!palette || !workspace) throw Error('Expected Palette and Workspace windows');
    await palette.locator('.palette-dock-region [data-dock-item="toolbox"]').evaluate(button => (button as HTMLElement).click());
    await palette.getByRole('button', { name: '보건소식지 제작소 열기' }).evaluate(button => (button as HTMLElement).click());
    await workspace.getByRole('button',{name:'템플릿에서 직접 편집',exact:true}).click();
    await expect(workspace.getByRole('region', { name: '보건소식지 제작소' })).toBeVisible();
    await progress('template-open');await workspace.screenshot({path:join(evidence,'output-template.png')});
    const contentSize=await app.evaluate(({BrowserWindow},url)=>{const owner=BrowserWindow.getAllWindows().find(window=>window.webContents.getURL()===url);owner?.setContentSize(900,680);return owner?.getContentSize();},workspace.url());
    expect(contentSize).toEqual([900,680]);

    const now = '2026-11-25T00:00:00.000Z';
    const project = await createNewsletterProject({ projectId: 'ux-cleanup-03-output', title: '합성 보건소식지', now });
    const design = upgradeNewsletterDesignStateV2(createNewsletterDesignState({ projectId: project.projectId, canonicalProjectRevision: 1, now }), now);
    const pngBase64 = await workspace.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 2; canvas.height = 2;
      const context = canvas.getContext('2d');
      if (!context) throw Error('Canvas unavailable');
      context.fillStyle = '#286c60'; context.fillRect(0, 0, 2, 2);
      return canvas.toDataURL('image/png').split(',')[1] ?? '';
    });
    const png = Buffer.from(pngBase64, 'base64');
    const sha = createHash('sha256').update(png).digest('hex');
    const asset = { id: 'synthetic-approved', sha256: sha, mediaType: 'image/png' as const, approvalStatus: 'approved' as const, exportApproval: 'approved' as const, originalName: 'synthetic-approved.png', localReference: `asset:${sha}`, registry: { classification: 'USER_CREATED' as const, purpose: 'illustration' as const, usageScope: 'newsletter-output' as const } };
    const cardLayouts = design.cardLayouts.map((card, index) => index === 0 ? { ...card, image: { ...card.image, assetId: asset.id } } : card);
    const approved = { ...design, assetManifest: [asset], cardLayouts, revisionHistory: design.revisionHistory.map(entry => entry.revision === design.designRevision ? { ...entry, snapshot: { ...entry.snapshot, assetManifest: [asset], cardLayouts } } : entry) };
    await workspace.getByLabel('원고·디자인 작업 파일 열기').setInputFiles({ name: 'synthetic-approved.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ project, design: approved })) });
    await progress('synthetic-json-loaded');
    await workspace.getByLabel('이미지 원본 연결').setInputFiles({ name: 'synthetic-approved.png', mimeType: 'image/png', buffer: png });
    await progress('synthetic-image-linked');await workspace.screenshot({path:join(evidence,'output-fixture-loaded.png')});
    const exportButton = workspace.getByRole('button', { name: '출력 위치 선택·저장' });
    await expect(exportButton).toBeEnabled();
    const canceledDestination=join(evidence,`newsletter-canceled-${runId}.png`);
    await app.evaluate(({dialog},path)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:path});},canceledDestination);
    const confirmation = async () => {
      await expect.poll(() => app.windows().some(page => page.url().startsWith('data:text/html')),{timeout:120000}).toBe(true);
      const page=app.windows().find(page => page.url().startsWith('data:text/html'));
      if (!page) throw Error('Expected Main-owned confirmation window');
      await expect(page.getByRole('dialog',{name:'보건소식지 저장'})).toBeVisible();
      await expect(page.locator('body')).not.toContainText(/synthetic-approved|SHA|revision|scene/i);
      return page;
    };
    await workspace.getByLabel('출력 형식').selectOption('a4-png');
    await exportButton.click();
    await progress('export-requested');
    const canceled=await confirmation();
    await canceled.screenshot({path:join(evidence,'newsletter-confirmation-before-save.png')});
    await expect(canceled.getByRole('button',{name:'취소'})).toBeFocused();
    await canceled.keyboard.press('Shift+Tab');
    await expect(canceled.locator('#description')).toBeFocused();
    await canceled.keyboard.press('Shift+Tab');
    await expect(canceled.getByRole('button',{name:'닫기'})).toBeFocused();
    await canceled.keyboard.press('Shift+Tab');
    await expect(canceled.getByRole('button',{name:'저장하기'})).toBeFocused();
    await canceled.keyboard.press('Tab');
    await expect(canceled.getByRole('button',{name:'닫기'})).toBeFocused();
    await canceled.keyboard.press('Tab');
    await expect(canceled.locator('#description')).toBeFocused();
    await canceled.keyboard.press('Tab');
    await expect(canceled.getByRole('button',{name:'취소'})).toBeFocused();
    await canceled.keyboard.press('Escape').catch(error=>{if(!canceled.isClosed())throw error;});
    await expect.poll(async()=>app.windows().some(page=>page.url().startsWith('data:text/html'))).toBe(false);
    expect(await stat(canceledDestination).then(()=>true,()=>false)).toBe(false);
    await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getFocusedWindow()?.webContents.getURL())).toBe(workspace.url());
    await exportButton.click();
    const closed=await confirmation();
    await closed.getByRole('button',{name:'닫기'}).click();
    await expect.poll(async()=>app.windows().some(page=>page.url().startsWith('data:text/html'))).toBe(false);
    expect(await stat(canceledDestination).then(()=>true,()=>false)).toBe(false);
    for (const selection of ['a4-png', 'a4-pdf'] as const) {
      const destination = join(evidence, selection === 'a4-png' ? `newsletter-output-${runId}.png` : `newsletter-output-${runId}.pdf`);
      await app.evaluate(({ dialog }, path) => {
        dialog.showSaveDialog = async () => ({ canceled: false, filePath: path });
      }, destination);
      await workspace.getByLabel('출력 형식').selectOption(selection);
      await exportButton.click();
      const review=await confirmation();
      await review.getByRole('button',{name:'저장하기'}).focus();
      await review.keyboard.press('Enter').catch(error=>{if(!review.isClosed())throw error;});
      await expect(workspace.locator('[data-export-status]')).toContainText('출력물을 저장했습니다.', { timeout: 120000 });
      const bytes = await readFile(destination);
      if (selection === 'a4-png') {
        expect(bytes.readUInt32BE(16)).toBe(2480);
        expect(bytes.readUInt32BE(20)).toBe(3508);
      } else {
        const pdf = await PDFDocument.load(bytes);
        expect(pdf.getPageCount()).toBe(1);
      }
      const sha256 = createHash('sha256').update(bytes).digest('hex');
      console.log('Synthetic A4 output verified', { format: selection, bytes: bytes.length, sha256 });
      await writeFile(join(evidence, `${selection}-sha256.txt`), `${selection} ${bytes.length} ${sha256}\n`);
    }
    const title = workspace.getByLabel('원고 제목', { exact: true }).first();
    const edited = '미저장 보호 검증용 원고';
    const leave = workspace.getByRole('button', { name: '보건 업무로' });
    const guard = workspace.getByRole('dialog', { name: '저장하지 않은 원고', exact: true });
    const studio = workspace.getByRole('region', { name: '보건소식지 제작소' });
    const reopen = async () => {
      await palette.locator('.palette-dock-region [data-dock-item="toolbox"]').evaluate(button => (button as HTMLElement).click());
      await palette.getByRole('button', { name: '보건소식지 제작소 열기' }).evaluate(button => (button as HTMLElement).click());
      await expect(studio).toBeVisible();
    };
    await title.fill(edited);
    await leave.click();
    await expect(guard.getByRole('button', { name: '저장 후 나가기' })).toBeDisabled();
    await guard.screenshot({ path: join(evidence, 'unapplied-close.png') });
    await guard.getByRole('button', { name: '계속 편집' }).click();
    await expect(title).toHaveValue(edited);
    await app.evaluate(({ BrowserWindow }, url) => {
      BrowserWindow.getAllWindows().find(candidate => candidate.webContents.getURL() === url)?.close();
    }, workspace.url());
    await expect(guard).toBeVisible();
    await guard.getByRole('button', { name: '저장하지 않고 나가기' }).click();
    await expect(studio).toBeHidden();
    await reopen();
    await expect(title).toHaveValue(edited);
    await workspace.getByRole('button', { name: '원고 반영', exact: true }).click();
    await expect(workspace.getByRole('button', { name: '작업 파일 저장', exact: true })).toBeEnabled();
    await leave.click();
    const saveAndLeave = guard.getByRole('button', { name: '저장 후 나가기' });
    await app.evaluate(({ dialog }) => { dialog.showSaveDialog = async () => ({ canceled: true, filePath: '' }); });
    await saveAndLeave.click();
    await expect(guard.getByRole('alert')).toContainText('저장을 취소했습니다', { timeout: 30_000 });
    await app.evaluate(({ dialog }, path) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: path }); }, join(evidence, 'nonexistent', 'draft.json'));
    await saveAndLeave.click();
    await expect(guard.getByRole('alert')).toBeVisible({ timeout: 30_000 });
    await expect(guard.getByRole('alert')).not.toContainText('저장을 취소했습니다');
    const savedPath = join(evidence, `save-and-leave-${runId}.json`);
    await app.evaluate(({ dialog }, path) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: path }); }, savedPath);
    await saveAndLeave.click();
    await expect(studio).toBeHidden({ timeout: 30_000 });
    expect(await readFile(savedPath, 'utf8')).toContain(edited);
    await expect(palette.locator('.palette-dock-region')).toBeVisible();
    console.log("Newsletter native close and save/leave verified");
    await stop(app);
    const restarted = await start();
    try {
      const first = await restarted.firstWindow();
      await expect.poll(async () => {
        for (const candidate of restarted.windows()) {
          if (!candidate.url().includes('/palette/')) continue;
          if (await candidate.locator('.palette-dock-region [data-dock-item="toolbox"]').count()) return true;
        }
        return false;
      }).toBe(true);
      for (const candidate of restarted.windows()) {
        if (!candidate.url().includes('/palette/')) continue;
        const toolbox = candidate.locator('.palette-dock-region [data-dock-item="toolbox"]');
        if (!await toolbox.count()) continue;
        await toolbox.evaluate(button => (button as HTMLElement).click());
        await candidate.getByRole('button', { name: '보건소식지 제작소 열기' }).evaluate(button => (button as HTMLElement).click());
        break;
      }
      const reopenedWorkspace = restarted.windows().find(candidate => candidate.url().endsWith('/renderer/index.html')) ?? first;
      const projectInput = reopenedWorkspace.getByLabel('원고·디자인 작업 파일 열기');
      const templateEntry = reopenedWorkspace.getByRole('button', { name: '템플릿에서 직접 편집', exact: true });
      await expect(projectInput.or(templateEntry).first()).toBeAttached();
      if (await templateEntry.isVisible()) await templateEntry.click();
      await projectInput.setInputFiles(savedPath);
      await expect(reopenedWorkspace.getByLabel('원고 제목', { exact: true }).first()).toHaveValue(edited);
      await reopenedWorkspace.getByRole('button', { name: '보건 업무로' }).click();
      await expect(reopenedWorkspace.getByRole('region', { name: '보건소식지 제작소' })).toBeHidden();
      await expect(reopenedWorkspace.getByRole('dialog', { name: '저장하지 않은 원고' })).toHaveCount(0);
      const restoredPalette=restarted.windows().find(page=>page.url().includes('/palette/'));
      await expect(restoredPalette!.locator('.palette-dock-region')).toBeVisible();
      console.log('Synthetic newsletter project reopened and returned to Palette');
    } finally {
      await stop(restarted);
    }
  } catch(error) {
    await progress('failure-captured');await writeFile(join(evidence,'output-original-error.txt'),String(error instanceof Error?error.stack:error));
    for(const [index,view]of app.windows().entries())try{await view.screenshot({path:join(evidence,'output-failure-'+index+'.png'),timeout:6000});await writeFile(join(evidence,'output-failure-'+index+'.txt'),await view.locator('body').innerText({timeout:6000}));}catch{}
    throw error;
  } finally {
    // Only synthetic fixture cleanup, as in the approved R5 harness. Not normal-quit evidence.
    await stop(app);
    await rm(root, { recursive: true, force: true, maxRetries:20, retryDelay:100 });
  }
});
