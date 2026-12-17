import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('Palette Dock has explicit routes and no implicit Workspace fallback', () => {
  const source = readFileSync('electron-p0/renderer/palette/PaletteApp.tsx', 'utf8');
  const handler = source.slice(source.indexOf(' const runAction='), source.indexOf(' const edit='));
  for (const id of ['home', 'bogunon', 'work-folder', 'quick-memo', 'toolbox', 'settings']) {
    assert.ok(handler.includes(`'${id}'`), id);
  }
  assert.doesNotMatch(handler, /openWorkspace/);
});
