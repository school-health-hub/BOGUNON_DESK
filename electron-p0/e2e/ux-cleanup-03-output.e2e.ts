import { expect, test, _electron as electron } from '@playwright/test';
import { createHash, randomUUID } from 'node:crypto';
import { appendFileSync } from 'node:fs';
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
    env: { ...process.env, RUNNER_TEMP: tmpdir(), ELECTRON_P0_QA_PROFILE: '1', ELECTRON_P0_QA_ROOT: root, ELECTRON_P0_TEST_RUN: runId, ELECTRON_P0_DEV_URL: '' },
  });
  const app = await launch();
  const appChild = app.process();
  const stopElectron = async (instance: typeof app, child: typeof appChild) => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const stopped = new Promise<void>(resolve => child.once('exit', () => resolve()));
    const forceExit = setTimeout(() => child.kill(), 5_000);
    void instance.evaluate(({app}) => app.exit(0)).catch(() => {});
    try {
      await stopped;
    } finally {
      clearTimeout(forceExit);
    }
  };
  const clock = performance.now();
  const phase = (name: string) => {
    const event = { phase: name, elapsedMs: Math.round(performance.now() - clock) };
    appendFileSync(join(evidence, 'phases.jsonl'), JSON.stringify(event) + '\n');
  };
  phase('electron-launched');
  try {
    const workspace = await app.firstWindow();
    const nativeState = (instance: typeof app, page: typeof workspace) =>
      instance.evaluate(({BrowserWindow}, url) => {
        const window = BrowserWindow.getAllWindows().find(candidate => !candidate.isDestroyed() && !candidate.webContents.isDestroyed() && candidate.webContents.getURL() === url);
        return { visible: window?.isVisible() ?? false, title: window?.getTitle() ?? '' };
      }, page.url());
    const openNewsletter = async (instance: typeof app, page: typeof workspace) => {
      const setup = page.getByRole('dialog', { name: '학교 초기 설정' });
      if (await setup.isVisible()) {
        await setup.getByRole('button', { name: '나중에 설정' }).evaluate(button => (button as HTMLButtonElement).click());
        await expect(setup).toBeHidden();
        phase('school-setup-dismissed');
      }
      await expect.poll(async () => (await nativeState(instance, page)).visible).toBe(false);
      const dock = (palette: typeof workspace) => palette.locator('.palette-dock-region')
        .getByRole('button', { name: '업무 도구', exact: true });
      let palette: typeof workspace | undefined;
      await expect.poll(async () => {
        for (const candidate of instance.windows()) {
          if (candidate.url().includes('/palette/') && await dock(candidate).isVisible()) {
            palette = candidate;
            return true;
          }
        }
        return false;
      }).toBe(true);
      if (!palette) throw Error('Desktop Palette dock unavailable');
      const probe = '__desk22R4ToolHandoff';
      const readHandoff = () => page.evaluate(key => Reflect.get(window, key), probe);
      const nativeCallsKey = '__desk22R4NativeCalls';
      await instance.evaluate(({BrowserWindow}, {url, key}) => {
        const owner = BrowserWindow.getAllWindows().find(window => !window.isDestroyed() && !window.webContents.isDestroyed() && window.webContents.getURL() === url);
        if (!owner) throw Error('Newsletter owner unavailable');
        if (Reflect.has(owner, key)) return;
        const calls: string[] = [];
        Reflect.set(owner, key, calls);
        const show = owner.show.bind(owner);
        const hide = owner.hide.bind(owner);
        owner.show = () => { calls.push('show-called'); return show(); };
        owner.hide = () => { calls.push('hide-called'); return hide(); };
        owner.on('show', () => calls.push('shown'));
        owner.on('hide', () => calls.push('hidden'));
      }, {url: page.url(), key: nativeCallsKey});
      await page.evaluate(key => {
        const probe = {handoff: null as boolean | null, errors: [] as string[]};
        Reflect.set(window, key, probe);
        window.addEventListener('unhandledrejection', event => {
          const message = String(event.reason);
          probe.errors.push(message.includes('p0:tool:ready') ? 'tool-ready-rejected' : 'other-rejection');
        });
        const unsubscribe = window.electronP0.onOpenTool((tool, returnToPalette) => {
          if (tool !== 'newsletter') return;
          probe.handoff = returnToPalette;
          unsubscribe();
        });
      }, probe);
      await dock(palette).click();
      await palette.getByRole('button', { name: '보건소식지 제작소 열기', exact: true }).click();
      await expect(page.locator('[data-workspace="newsletter"]')).toBeVisible();
      const probeResult = await readHandoff();
      const state = await nativeState(instance, page);
      appendFileSync(join(evidence, 'native-close.jsonl'), JSON.stringify({
        stage: 'tool-entry', ...probeResult, ...state,
      }) + '\n');
      expect(probeResult.handoff).toBe(true);
      try {
        await expect.poll(() => nativeState(instance, page)).toEqual({
          visible: true, title: 'BOGUNON DESK · 보건소식지 제작소',
        });
      } finally {
        const calls = await instance.evaluate(({BrowserWindow}, {url, key}) => {
          const owner = BrowserWindow.getAllWindows().find(window => !window.isDestroyed() && !window.webContents.isDestroyed() && window.webContents.getURL() === url);
          return owner ? Reflect.get(owner, key) : [];
        }, {url: page.url(), key: nativeCallsKey});
        appendFileSync(join(evidence, 'native-close.jsonl'), JSON.stringify({
          stage: 'native-presentation', ...(await readHandoff()), calls, ...(await nativeState(instance, page)),
        }) + '\n');
      }
      phase('newsletter-tool-presented');
    };
    await openNewsletter(app, workspace);
    await workspace.getByRole('button', { name: '템플릿에서 직접 편집' }).click();
    phase('studio-ready');
    const observePhases = (page: typeof workspace) => page.on('console', message => {
      if (/^DESK22_R2:[a-z-]+$/.test(message.text())) phase(message.text().slice(10));
    });
    for (const page of app.windows()) observePhases(page);
    app.on('window', observePhases);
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
    await workspace.getByLabel('이미지 원본 연결').setInputFiles({ name: 'synthetic-approved.png', mimeType: 'image/png', buffer: png });
    const exportButton = workspace.getByRole('button', { name: '출력 위치 선택·저장' });
    await expect(exportButton).toBeEnabled();
    phase('fixture-ready');
    const renderTimings:Record<string,Record<string,number|string|boolean>>={};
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
    for (const selection of ['a4-png', 'a4-pdf'] as const) {
      if (process.env.DESK22_R2_FORMAT && selection !== process.env.DESK22_R2_FORMAT) continue;
      const started=Date.now();renderTimings[selection]={rendererReadyMs:started,requestStartedMs:started};
      const destination = join(evidence, selection === 'a4-png' ? `newsletter-output-${runId}.png` : `newsletter-output-${runId}.pdf`);
      await app.evaluate(({ dialog }, path) => {
        dialog.showSaveDialog = async () => ({ canceled: false, filePath: path });
      }, destination);
      await workspace.getByLabel('출력 형식').selectOption(selection);
      phase('request-start');
      await exportButton.click();
      const review=await confirmation();
      phase('confirmation-ready');
      renderTimings[selection].confirmationReadyMs=Date.now();
      await review.getByRole('button',{name:'저장하기'}).focus();
      await review.keyboard.press('Enter').catch(error=>{if(!review.isClosed())throw error;});
      phase('confirmation-dispatched');
      await expect(workspace.locator('[data-export-status]')).toContainText('출력물을 저장했습니다.', { timeout: 120000 });
      renderTimings[selection].completionResponseMs=Date.now();
      phase('completion-response');
      const bytes = await readFile(destination);
      phase('file-readable');
      renderTimings[selection].fileReadyMs=Date.now();renderTimings[selection].bytes=bytes.length;
      if (selection === 'a4-png') {
        expect(bytes.subarray(0,8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
        expect(bytes.readUInt32BE(16)).toBe(2480);
        expect(bytes.readUInt32BE(20)).toBe(3508);
        const pixels=await app.evaluate(({nativeImage},base64)=>{const image=nativeImage.createFromBuffer(Buffer.from(base64,'base64')),bitmap=image.resize({width:64,height:64,quality:'good'}).toBitmap();let nonWhite=0,min=255,max=0;for(let i=0;i<bitmap.length;i+=4){const light=(bitmap[i]+bitmap[i+1]+bitmap[i+2])/3;if(light<248)nonWhite++;min=Math.min(min,light);max=Math.max(max,light);}return {empty:image.isEmpty(),nonWhite,min,max};},bytes.toString('base64'));
        expect(pixels.empty).toBe(false);expect(pixels.nonWhite).toBeGreaterThan(128);expect(pixels.max-pixels.min).toBeGreaterThan(20);Object.assign(renderTimings[selection],pixels);
      } else {
        expect(bytes.subarray(0,8).toString('ascii')).toMatch(/^%PDF-1\./);expect(bytes.subarray(-1024).toString('ascii')).toContain('%%EOF');
        const pdf = await PDFDocument.load(bytes);
        expect(pdf.getPageCount()).toBe(1);
        const page=pdf.getPage(0),contents=page.node.Contents();expect(contents).toBeDefined();renderTimings[selection].pages=pdf.getPageCount();renderTimings[selection].contentStreamPresent=Boolean(contents);
      }
      renderTimings[selection].durationMs=Date.now()-started;
      await writeFile(join(evidence, `${selection}-sha256.txt`), `${selection} ${bytes.length} ${createHash('sha256').update(bytes).digest('hex')}\n`);
    }
    await writeFile(join(evidence,'newsletter-render-timings.json'),`${JSON.stringify(renderTimings,null,2)}\n`);
    await app.evaluate(({dialog}, path) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath: path });
    }, canceledDestination);
    await workspace.getByLabel('출력 형식').selectOption('a4-png');
    const foreground = () => app.evaluate(({BrowserWindow}, url) => {
      const owner = BrowserWindow.getAllWindows().find(window => !window.isDestroyed() && !window.webContents.isDestroyed() && window.webContents.getURL() === url);
      const focused = BrowserWindow.getFocusedWindow();
      return {
        ownerVisible: owner?.isVisible() ?? false,
        ownerMinimized: owner?.isMinimized() ?? false,
        focus: focused === owner && owner ? 'owner' : focused ? 'other' : 'none',
      };
    }, workspace.url());
    const recordForeground = async (stage: string) => {
      const state = await foreground();
      appendFileSync(join(evidence, 'focus.jsonl'), JSON.stringify({ stage, ...state }) + '\n');
      return state;
    };
    await recordForeground('before-owner-activation');
    await app.evaluate(({BrowserWindow}, url) => {
      const owner = BrowserWindow.getAllWindows().find(window => !window.isDestroyed() && !window.webContents.isDestroyed() && window.webContents.getURL() === url);
      owner?.focus();
    }, workspace.url());
    await expect.poll(async () => (await foreground()).focus).toBe('owner');
    await recordForeground('before-opening');
    await exportButton.click();
    const canceled=await confirmation();
    phase('cancel-review-ready');
    const focusSample = async (stage: string) => {
      const state = await canceled.evaluate(() => ({
        activeId: document.activeElement?.id,
        activeTag: document.activeElement?.tagName,
        hasFocus: document.hasFocus(),
        order: Array.from(document.querySelectorAll('button, [tabindex="0"]'), element => element.id),
      }));
      appendFileSync(join(evidence, 'focus.jsonl'), JSON.stringify({ stage, ...state }) + '\n');
    };
    await focusSample('dialog-visible');
    await canceled.evaluate(async () => {
      await Promise.allSettled(document.getAnimations().map(animation => animation.finished));
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });
    await focusSample('after-animation-and-paint');
    await canceled.screenshot({path:join(evidence,'newsletter-confirmation-before-save.png')});
    await expect(canceled.getByRole('button',{name:'취소'})).toBeFocused();
    await focusSample('stable-initial');
    const description = canceled.locator('#description[tabindex="0"]');
    await canceled.keyboard.press('Shift+Tab');
    await focusSample('first-reverse-tab');
    await expect(description).toBeFocused();
    await canceled.keyboard.press('Shift+Tab');
    await expect(canceled.getByRole('button',{name:'닫기'})).toBeFocused();
    await canceled.keyboard.press('Shift+Tab');
    await expect(canceled.getByRole('button',{name:'저장하기'})).toBeFocused();
    await canceled.keyboard.press('Tab');
    await expect(canceled.getByRole('button',{name:'닫기'})).toBeFocused();
    await canceled.keyboard.press('Tab');
    await expect(description).toBeFocused();
    await canceled.keyboard.press('Tab');
    await expect(canceled.getByRole('button',{name:'취소'})).toBeFocused();
    await canceled.keyboard.press('Escape').catch(error=>{if(!canceled.isClosed())throw error;});
    await expect.poll(async()=>app.windows().some(page=>page.url().startsWith('data:text/html'))).toBe(false);
    expect(await stat(canceledDestination).then(()=>true,()=>false)).toBe(false);
    await recordForeground('after-escape');
    await expect.poll(async () => (await recordForeground('focus-return')).focus).toBe('owner');
    await exportButton.click();
    const closed=await confirmation();
    await closed.getByRole('button',{name:'닫기'}).click();
    await expect.poll(async()=>app.windows().some(page=>page.url().startsWith('data:text/html'))).toBe(false);
    expect(await stat(canceledDestination).then(()=>true,()=>false)).toBe(false);
    const title = workspace.getByLabel('원고 제목', { exact: true }).first();
    const edited = '미저장 보호 검증용 원고';
    const leave = workspace.getByRole('button', { name: '보건 업무로' });
    const guard = workspace.getByRole('dialog', { name: '저장하지 않은 원고', exact: true });
    const studio = workspace.locator('[data-workspace="newsletter"]');
    const reopen = async () => {
      await openNewsletter(app, workspace);
      await expect(studio).toBeVisible();
    };
    await title.fill(edited);
    await leave.click();
    await expect(guard.getByRole('button', { name: '저장 후 나가기' })).toBeDisabled();
    await guard.screenshot({ path: join(evidence, 'unapplied-close.png') });
    await guard.getByRole('button', { name: '계속 편집' }).click();
    await expect(title).toHaveValue(edited);
    await app.evaluate(({ BrowserWindow }, url) => {
      BrowserWindow.getAllWindows().find(candidate => !candidate.isDestroyed() && !candidate.webContents.isDestroyed() && candidate.webContents.getURL() === url)?.close();
    }, workspace.url());
    await expect(guard).toBeVisible();
    phase('dirty-native-close-guard');
    await guard.getByRole('button', { name: '계속 편집' }).click();
    await expect(guard).toBeHidden();
    await expect(title).toHaveValue(edited);
    phase('dirty-native-close-cancel-preserved');
    await app.evaluate(({BrowserWindow}, url) => {
      BrowserWindow.getAllWindows().find(candidate => !candidate.isDestroyed() && !candidate.webContents.isDestroyed() && candidate.webContents.getURL() === url)?.close();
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
    await stopElectron(app, appChild);
    const restarted = await launch();
    const restartedChild = restarted.process();
    try {
      const first = await restarted.firstWindow();
      const reopenedWorkspace = first;
      await openNewsletter(restarted, reopenedWorkspace);
      await reopenedWorkspace.getByRole('button', { name: '템플릿에서 직접 편집' }).click();
      await reopenedWorkspace.getByLabel('원고·디자인 작업 파일 열기').setInputFiles(savedPath);
      await expect(reopenedWorkspace.getByLabel('원고 제목', { exact: true }).first()).toHaveValue(edited);
      // Clean leave hides the native window before a pointer acknowledgement can return.
      await reopenedWorkspace.getByRole('button', { name: '보건 업무로' })
        .evaluate(button => (button as HTMLButtonElement).click());
      // The surface stops painting after hide. Keep DOM and native assertions,
      // and read the hidden renderer synchronously instead of polling via RAF.
      await expect.poll(async () => (await nativeState(restarted, reopenedWorkspace)).visible).toBe(false);
      const readHiddenState = () => {
        const studio = document.querySelector('[data-workspace="newsletter"]');
        const visible = studio !== null
          && getComputedStyle(studio).visibility !== 'hidden' && studio.getClientRects().length > 0;
        const dirtyDialog = [...document.querySelectorAll('[role="dialog"], dialog')].some(dialog => {
          const label = dialog.getAttribute('aria-label') ?? '';
          const labelledBy = dialog.getAttribute('aria-labelledby') ?? '';
          const title = document.getElementById(labelledBy)?.textContent ?? '';
          return label === '저장하지 않은 원고' || title.trim() === '저장하지 않은 원고';
        });
        return { visible, dirtyDialog };
      };
      const hiddenState = () => restarted.evaluate(async ({ BrowserWindow }, { url, script }) => {
        const window = BrowserWindow.getAllWindows().find(candidate =>
          !candidate.isDestroyed() && !candidate.webContents.isDestroyed() && candidate.webContents.getURL() === url);
        if (!window) throw Error('Newsletter owner window no longer exists');
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          return await Promise.race([
            window.webContents.executeJavaScript(script),
            new Promise(resolve => { timer = setTimeout(() => resolve({ settled: false }), 1000); }),
          ]);
        } finally {
          clearTimeout(timer);
        }
      }, { url: reopenedWorkspace.url(), script: `(${readHiddenState.toString()})()` });
      await expect.poll(hiddenState).toEqual({ visible: false, dirtyDialog: false });
      phase('clean-in-app-leave-returned-to-palette');
      await openNewsletter(restarted, reopenedWorkspace);
      await restarted.evaluate(({BrowserWindow}, url) => {
        BrowserWindow.getAllWindows().find(candidate => !candidate.isDestroyed() && !candidate.webContents.isDestroyed() && candidate.webContents.getURL() === url)?.close();
      }, reopenedWorkspace.url());
      await expect.poll(async () => (await nativeState(restarted, reopenedWorkspace)).visible).toBe(false);
      await expect.poll(hiddenState).toEqual({ visible: false, dirtyDialog: false });
      phase('clean-native-close-returned-to-palette');
      // Exercise the application's normal quit policy after the clean tool has returned.
      const quitRequested = restarted.evaluate(({Menu}) => {
        const quit = Menu.getApplicationMenu()?.items
          .flatMap(item => item.submenu?.items ?? [])
          .find(item => item.label === '완전 종료');
        if (!quit) throw Error('Product quit menu unavailable');
        quit.click();
      }).catch(error => {
        if (restartedChild.exitCode === null) throw error;
      });
      await quitRequested;
      await expect.poll(() => restartedChild.exitCode, {timeout: 20_000}).toBe(0);
      phase('clean-product-quit-completed');
    } finally {
      await stopElectron(restarted, restartedChild);
    }
  } finally {
    await stopElectron(app, appChild);
    phase('electron-exited');
    await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    await expect.poll(() => stat(root).then(() => true, error => {
      if (error.code === 'ENOENT') return false;
      throw error;
    })).toBe(false);
    phase('qa-profile-removed');
  }
});
