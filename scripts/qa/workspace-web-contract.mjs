import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const receipt=JSON.parse(await readFile('docs/qa/evidence/workspace-web-link/WEB-SOURCE-CONTRACT.json','utf8'));
assert.equal(receipt.reviewedSource,'c6bbb0e529dcf8de8f90a93f62c973c261f090bf');assert.equal(receipt.canonicalOrigin,'https://app.bogunon.com');
assert.equal(receipt.files.length,6);for(const file of receipt.files)assert.match(file.gitBlobSha,/^[a-f0-9]{40}$/);
const main=await readFile('electron-p0/main/main.mts','utf8');
assert.ok(!main.includes('workspaceProduction!.createDesktopProduction'));assert.ok(!main.includes('production:workspaceDeployment'));assert.match(main,/registerWorkspaceWeb\(ipcMain/);
const preload=await readFile('electron-p0/preload/preload.cts','utf8');assert.match(preload,/electronWorkspaceWeb/);
const protectedPaths=['electron-p0/calendar-release.ts','electron-p0/main/account-service.ts','electron-p0/main/account-vault.ts','electron-p0/main/google-calendar','electron-p0/main/local-events.ts','electron-p0/main/local-tasks.ts','electron-p0/main/finance-ipc.ts','electron-p0/main/inventory-store.ts','electron-p0/main/memo-ipc.ts','src/dashboard','src/dock','school-workspace/production/production04/sql','package-lock.json'];
for(const path of protectedPaths){const diff=execFileSync('git',['diff','2264a8d9f1c429d3fe4c8d6cce1de0f4a29427ce','HEAD','--',path],{encoding:'utf8'});assert.equal(diff,'','Protected file changed: '+path);}
await mkdir('artifacts/workspace-web-link',{recursive:true});
await writeFile('artifacts/workspace-web-link/CONTRACT.json',JSON.stringify({source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),webSource:receipt.reviewedSource,status:'PASS',scope:'STATIC connector source-review receipt + DESK protected boundary; no live WEB/Auth/DB requests',protectedPaths},null,2));
console.log('WEB source-review receipt / legacy path CLOSED / protected personal stores: PASS');
