import {spawnSync} from 'node:child_process';import {readFileSync,writeFileSync} from 'node:fs';
const root='docs/qa/ai-safety-03',checks=[];
function run(name,args){const r=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:20e6});writeFileSync(`${root}/${name}.log`,(r.stdout??'')+(r.stderr??''));checks.push({name,exit:r.status});writeFileSync(`${root}/CHECKS.json`,JSON.stringify(checks,null,2));return r.status;}
for(const [name,file] of [['MAIN','electron-p0/tsconfig.json'],['RENDERER','electron-p0/tsconfig.renderer.json'],['TESTS','electron-p0/tsconfig.tests.json'],['HOST','scripts/qa/ai-safety-03/tsconfig.json']])if(run('TYPECHECK-'+name,['node_modules/typescript/bin/tsc','-p',file,'--noEmit']))process.exit(1);
const focused=JSON.parse(readFileSync(`${root}/FOCUSED.json`)).testResults.map(r=>r.name);
run('FOCUSED-FINAL',['node_modules/vitest/vitest.mjs','run',...focused,'--no-file-parallelism','--maxWorkers=1','--reporter=json',`--outputFile=${root}/FOCUSED-FINAL.json`]);
const expanded=JSON.parse(readFileSync('docs/qa/ai-safety-02/EXPANDED.json')).testResults.map(r=>r.name.replace('/workspace/worktrees/common-ai-safety-integration/',''));
run('EXPANDED',['node_modules/vitest/vitest.mjs','run',...expanded,'--no-file-parallelism','--maxWorkers=1','--reporter=json',`--outputFile=${root}/EXPANDED.json`]);
const regression=JSON.parse(readFileSync('docs/qa/ai-safety-02/FOCUSED.json')).testResults.map(r=>r.name.replace('/workspace/worktrees/common-ai-safety-integration/',''));
run('REGRESSION',['node_modules/vitest/vitest.mjs','run',...regression,'--no-file-parallelism','--maxWorkers=1','--reporter=json',`--outputFile=${root}/REGRESSION.json`]);
run('FINDER',['node_modules/vitest/vitest.mjs','run','electron-p0/tests/finder-search.test.ts','electron-p0/tests/finder-search-ui.test.tsx','electron-p0/tests/finder-youtube.test.ts','electron-p0/tests/finder-v2-ui.test.tsx','electron-p0/tests/finder-v2-compat.test.ts','electron-p0/tests/finder-vault.test.ts','--no-file-parallelism','--maxWorkers=1','--reporter=json',`--outputFile=${root}/FINDER.json`]);
