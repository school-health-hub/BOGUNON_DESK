// Check the actual Windows builder selectors without creating an ASAR or installer.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, readdir, rm, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve, sep} from 'node:path';
import {copyFiles, getFileMatchers, getMainFileMatchers} from 'app-builder-lib/out/fileMatcher.js';
import {verifyDocumentEngine} from '../../build/electron-p0-app/main/document-engine/manifest.js';

const read = file => readFile(file, 'utf8');
const config = JSON.parse(await read('electron-p0/builder.json'));
const contract = JSON.parse(await read('electron-p0/resources/document-engine/package-contract.json'));
const lines = async name => (await read('electron-p0/packaging/' + name)).trimEnd().split(/\r?\n/);
const sha = async file => createHash('sha256').update(await readFile(file)).digest('hex');

async function files(root) {
  const result = [];
  for (const file of await readdir(root, {recursive:true})) {
    if ((await stat(join(root, file))).isFile()) result.push(file.split(sep).join('/'));
  }
  return result.sort();
}

export async function checkWindowsResources(runtime = 'node_modules/electron/dist') {
  const projectDir = process.cwd();
  const app = resolve(config.directories.app);
  const globalOutDir = resolve(config.directories.output);
  const dest = await mkdtemp(join(tmpdir(), 'beta25-select-'));
  try {
    const resources = join(dest, 'resources');
    const info = {config, projectDir, buildResourcesDir:'build', isPrepackedAppAsar:false, debugLogger:{isEnabled:false}};
    const matchers = getMainFileMatchers(app, join(resources,'app'), x=>x, config.win, {info}, globalOutDir, false);
    assert.equal(matchers.length, 1);
    const include = matchers[0].createFilter();
    const selected = new Map();
    for (const file of await files(app)) {
      const src = join(app,file);
      if (include(src,await stat(src))) selected.set('resources/app.asar/'+file,src);
    }
    const excluded = await lines('exclude.txt');
    assert.equal(new Set(excluded).size,7);
    for (const name of excluded) {
      assert(config.files.includes('!'+name.slice('resources/app.asar/'.length)),name);
      assert(!selected.has(name),name);
    }
    for (const name of selected.keys()) assert(!/(?:-harness|\.test|\.spec)\.[cm]?js$/i.test(name),name);
    for (const name of ['main/main.mjs','preload/preload.cjs','main/document-engine/product-adapter.js']) {
      assert(selected.has('resources/app.asar/'+name),name);
    }

    const engine = contract.destination;
    assert.deepEqual(config.win.extraResources.find(x=>x.to===engine),contract.electronBuilderContract);
    const extra = getFileMatchers(config,'extraResources',resources,{
      defaultSrc:projectDir,customBuildOptions:config.win,macroExpander:x=>x,globalOutDir
    });
    const roots = [engine,'notices','purchase-ocr'].map(x=>join(resources,x));
    const relevant = extra.filter(m=>roots.some(r=>m.to===r || m.to.startsWith(r+sep)));
    await verifyDocumentEngine(resolve(contract.source));
    await copyFiles(relevant,null,false);
    const target = join(resources,engine);
    const {manifest} = await verifyDocumentEngine(target);
    assert.deepEqual(await files(target),['manifest.json',...manifest.files.map(x=>x.path)].sort());
    for (const file of await files(resources)) selected.set('resources/'+file,join(resources,file));
    selected.set('LICENSE.electron.txt',join(runtime,'LICENSE'));
    selected.set('LICENSES.chromium.html',join(runtime,'LICENSES.chromium.html'));
    const notices = (await lines('install-notices.tsv')).slice(1).map(x=>x.split('\t'));
    assert.equal(new Set(notices.map(x=>x[3])).size,76);
    for (const [,,digest,name] of notices) {
      assert(selected.has(name),name);
      assert.equal(await sha(selected.get(name)),digest,name);
    }
    assert((await read(selected.get('resources/notices/THIRD_PARTY_NOTICES.md'))).includes(
      '본 제품은 한컴의 HWP 문서 파일(.hwp) 공개 문서를 참고하여 개발하였습니다.'));
    return {engineFiles:manifest.files.length,notices:notices.length,excluded,selected:[...selected.keys()].sort()};
  } finally {
    await rm(dest,{recursive:true,force:true});
  }
}
