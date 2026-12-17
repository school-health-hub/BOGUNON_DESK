import {writeFileSync} from "node:fs";
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {LocalTaskStore} from '../../../build/electron-p0-app/main/local-tasks.js';
import {OnboardingStore} from '../../../build/electron-p0-app/main/onboarding.js';

// Git blobs of v2.0.0-beta.24 (e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6).
// The same storage implementation is shipped by both versions.
const blobs={
 'local-tasks':'88b20695313ca4705a82c720e846f0a070806376',
 'main/local-tasks':'8dcb6145a044d4019bf8e24607b60c26a990bed6',
 'main/onboarding':'413cccaa748fc885d0fd26f053fefad145730b64',
 'main/policy':'7a2eee3c8f0af223df794e4c7ae96d25c1be1afa',
 'main/settings':'b050411fc7296f135be0346d1e6a6b6354003a62',
 'task-links':'4814bcbb058a6f6d710380cfa84cd97f713e8a00'
};
for(const [file,id] of Object.entries(blobs))assert.equal(execFileSync('git',['rev-parse','HEAD:electron-p0/'+file+'.ts'],{encoding:'utf8'}).trim(),id);
assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
const profile=join(process.env.APPDATA,'BOGUNON-DESK-ELECTRON-P0');
const store=new LocalTaskStore(join(profile,'work-data','local-tasks'));
await store.save({version:1,revision:0,tasks:[{id:'6134a2e5-353b-483d-af05-28ebf3d00feb',title:'합성 검수 업무',scheduledDate:'2026-10-08',dueDate:null,priority:'normal',category:'교육',completed:false,dday:false}]},0);
await new OnboardingStore(join(profile,'poc-settings')).write(false);
writeFileSync(join(process.env.RUNNER_TEMP,'engine-rc','legacy.json'),JSON.stringify((await store.load()).document));
