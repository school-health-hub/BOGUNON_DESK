import {build} from 'vite';
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import ts from 'typescript';

const root=process.env.SUDARI_LIVE_APP;
if(!root)throw Error('Isolated SUDARI_LIVE_APP is required');
const assets=join(root,'main','sudari-assets');
await mkdir(assets,{recursive:true});
for(const file of ['PretendardVariable.woff2','OFL-1.1.txt'])
  await copyFile('src/newsletter/rendering/fonts/'+file,join(assets,file));
await copyFile('electron-p0/renderer/palette/sudari/assets/greeting.png',join(assets,'greeting.png'));
for(const [source,target] of [
  ['electron-p0/preload/low-writer-preload.cts','preload.cjs'],
  ['scripts/qa/sudari-live-01/settings-preload.cts','settings-preload.cjs'],
]){
  const result=ts.transpileModule(await readFile(source,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  await writeFile(join(root,target),result.outputText);
}
await writeFile(join(root,'package.json'),JSON.stringify({name:'bogunon-sudari-live-01',version:'1.0.0',main:'host.mjs'}));
await build({configFile:false,publicDir:false,ssr:{noExternal:true},build:{
  ssr:'scripts/qa/sudari-live-01/host.ts',target:'node24',outDir:root,emptyOutDir:false,minify:false,
  rollupOptions:{external:['electron',/^node:/],output:{entryFileNames:'host.mjs',format:'es',codeSplitting:false}},
}});
