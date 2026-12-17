import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import { _electron } from 'playwright';
import assert from 'node:assert/strict';
import {verifyUpdateManifest} from '../../../build/electron-p0-app/main/update-contract.js';

assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
const tmp=join(process.env.RUNNER_TEMP,'engine-rc');
const app=await _electron.launch({executablePath:process.argv[2],chromiumSandbox:true,timeout:60000});
try{
 const page=await app.firstWindow({timeout:45000});
 await page.waitForFunction(()=>window.electronWork!==undefined,undefined,{timeout:30000});
 const info=await page.evaluate(()=>window.electronP0.info());
 assert.equal(info.version,'2.0.0-beta.24');
 console.log('PASS installed beta.24 launch');
 let settings;
 for(let i=0;i<40&&!settings;i++){
  await page.waitForTimeout(250);
  settings=await page.evaluate(()=>window.electronP0.readSettings());
 }
 assert(settings?.dashboard?.appearance);
 settings.dashboard.appearance.background='lavender';
 await page.evaluate(x=>window.electronP0.writeSettings(x),settings);
 const tasks=await page.evaluate(x=>window.electronWork.tasks.save(x,0),{version:1,revision:0,tasks:[{id:'6134a2e5-353b-483d-af05-28ebf3d00feb',title:'합성 검수 업무',scheduledDate:'2026-10-08',dueDate:null,priority:'normal',category:'교육',completed:false,dday:false}]});
 assert(tasks.ok);
 const first=await page.evaluate(()=>window.electronWork.finance.load());
 assert(first.ok&&first.data.income.length===0);
 const entry={id:crypto.randomUUID(),sourceName:'예시 교육연구소',incomeKind:'lecture',contractLabel:'보건교육 강의',taxCategory:'unverified',taxCategoryVerified:false,earnedOn:'2026-05-08',paidOn:'2026-05-15',grossKrw:250000,deductions:[{kind:'income_tax',amountKrw:7500}],netKrw:242500,notes:'합성 예시'}
 const created=await page.evaluate(x=>window.electronWork.finance.createIncome(x),{expected:first.data.identity,entry});
 assert(created.ok);
 assert.deepEqual(created.data.income,[entry]);
 const legacy={settings,document:tasks.data.document,finance:created.data};
 writeFileSync(join(tmp,'legacy.json'),JSON.stringify(legacy));
 const release=JSON.parse(readFileSync(join(tmp,'beta24.json')));
 const feed=JSON.parse(readFileSync('config/production-electron-update.json'));
 assert.equal(verifyUpdateManifest(release,feed,info.version).sha256,process.env.PREVIOUS_SHA);
 assert.throws(()=>verifyUpdateManifest({...release,sha256:'0'.repeat(64)},feed,info.version),/서명/);
 assert.deepEqual(await page.evaluate(()=>window.electronP0.readSettings()),settings);
 assert.deepEqual((await page.evaluate(()=>window.electronWork.tasks.load())).data.document,legacy.document);
 assert.deepEqual((await page.evaluate(()=>window.electronWork.finance.load())).data,legacy.finance);
 console.log('PASS signed beta.24 metadata, altered digest rejected and data unchanged');
}finally{await app.close();}
