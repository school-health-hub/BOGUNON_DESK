import { build } from 'vite';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import ts from 'typescript';

const out = process.env.SUDARI_QA_ROOT;
if (!out) throw Error('Set an isolated SUDARI_QA_ROOT');
const assets = out + '/main/sudari-assets';
await mkdir(assets, { recursive: true });
for (const file of ['PretendardVariable.woff2', 'OFL-1.1.txt']) {
  await copyFile('src/newsletter/rendering/fonts/' + file, assets + '/' + file);
}
await copyFile('electron-p0/renderer/palette/sudari/assets/greeting.png', assets + '/greeting.png');
const preload = await readFile('electron-p0/preload/low-writer-preload.cts', 'utf8');
await writeFile(out + '/preload.cjs', ts.transpileModule(preload, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText);
await build({ configFile: false, publicDir: false, ssr: { noExternal: true }, build: {
  ssr: 'scripts/qa/sudari-ai-03/host.ts', target: 'node24', outDir: out, emptyOutDir: false,
  rollupOptions: { external: ['electron', /^node:/], output: { entryFileNames: 'host.mjs', format: 'es', codeSplitting: false } },
}});
