import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';

it('keeps the legacy dashboard source but removes ordinary dashboard mode entry points',()=>{
  const main=readFileSync('electron-p0/main/main.mts','utf8');
  expect(main).not.toContain("label:'일반 창으로 복구'");
  expect(main).not.toContain("label:'업무 창 열기'");
  expect(main).toContain("mode!=='palette'");
  expect(main).toContain("desktopSurface.restorePaletteVisibility()");
  expect(readFileSync('electron-p0/renderer/P0App.tsx','utf8')).toContain('function P0Dashboard');
});

it('migrates only the legacy surface mode and provides retry or guarded exit on startup failure',()=>{
  const controller=readFileSync('electron-p0/main/desktop-surface-controller.ts','utf8');
  const main=readFileSync('electron-p0/main/main.mts','utf8');
  expect(controller).toContain("if(this.document.mode==='window'){const next={...this.document,mode:'palette' as const}");
  expect(main).toContain("buttons:['다시 시도','종료']");
  const activation = controller.slice(controller.indexOf('private async activatePalette'), controller.indexOf('private activateWindow'));
  expect(activation).not.toContain('workspace.show()');
  expect(activation).toContain('entry.lifecycle.beginQuit()');
  expect(main).toContain('requestQuit();break;');
});

it('keeps Palette preload authority narrow while adding no workspace preload bridge',()=>{
  const palette=readFileSync('electron-p0/preload/palette-preload.cts','utf8');
  expect(palette).not.toContain("exposeInMainWorld('electronP0'");
  expect(palette).not.toContain("exposeInMainWorld('electronWork'");
  expect(palette).toContain("exposeInMainWorld('electronPalette'");
});
