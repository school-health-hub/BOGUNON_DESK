import {build} from 'vite';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import ts from 'typescript';

const out='artifacts/sudari-ux-03';
await mkdir(out,{recursive:true});
const preload=await readFile('electron-p0/preload/low-writer-preload.cts','utf8');
await writeFile(out+'/preload.cjs',ts.transpileModule(preload,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
await build({configFile:false,publicDir:false,build:{ssr:'scripts/qa/sudari-ux-03/host.ts',target:'node24',outDir:out,emptyOutDir:false,
  rollupOptions:{external:['electron',/^node:/],output:{entryFileNames:'host.mjs',format:'es',codeSplitting:false}}}});
