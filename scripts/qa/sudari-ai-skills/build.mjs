import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','-p','electron-p0/tsconfig.json'],{stdio:'inherit'});
await build({entryPoints:['scripts/qa/sudari-ai-skills/main.ts'],outfile:'artifacts/sudari-ai-skills/main.mjs',bundle:true,platform:'node',format:'esm',external:['electron']});
execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build','--config','scripts/qa/sudari-ai-skills/vite.config.ts'],{stdio:'inherit'});
// Reuse the approved Host's composition: exact product SUDARI binding from Palette preload.
const {readFile,writeFile}=await import('node:fs/promises');
const base=await readFile('build/electron-p0-app/preload/preload.cjs','utf8');
const palette=await readFile('build/electron-p0-app/preload/palette-preload.cjs','utf8');
const binding=/(?:[\w$]+\.)?contextBridge\.exposeInMainWorld\(['\"]electronSudari['\"]/.exec(palette);
const start=binding?.index??-1,end=palette.indexOf('\n}));',start);
if(start<0||end<0)throw Error('Production SUDARI preload binding missing');
const alias=/^([\w$]+)\.contextBridge/.exec(binding[0])?.[1];
await writeFile('artifacts/sudari-ai-skills/preload.cjs',base+'\n;(()=>{const {contextBridge,ipcRenderer}=require("electron");const call=(channel,...args)=>ipcRenderer.invoke(channel,...args);'+(alias?`const ${alias}=require("electron");`:'')+palette.slice(start,end+5)+'})();');
