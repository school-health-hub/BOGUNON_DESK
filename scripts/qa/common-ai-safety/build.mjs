import {build} from 'esbuild';import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','-p','electron-p0/tsconfig.json'],{stdio:'inherit'});
await build({entryPoints:['scripts/qa/common-ai-safety/main.ts'],outfile:'artifacts/common-ai-safety/main.mjs',bundle:true,platform:'node',format:'esm',external:['electron']});
execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build','--config','scripts/qa/common-ai-safety/vite.config.ts'],{stdio:'inherit'});
