import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {extractFile,listPackage} from '@electron/asar';
await import(pathToFileURL(resolve('scripts/release/beta16-final03-inspect.mjs')).href);
const expected=process.env.RC_PRODUCT_SHA;assert.match(expected,/^[0-9a-f]{40}$/);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const originalAsar=join('release-electron-p0/win-unpacked/resources','app.asar');
const checks=[];
for(const kind of ['PORTABLE','NSIS']){
 const asar=process.env['LINK_'+kind+'_ASAR'];assert.ok(asar);
 const meta=JSON.parse(extractFile(asar,'build-meta.json').toString());
 assert.equal(meta.sourceSha,expected);assert.equal(meta.dirty,false);
 assert.deepEqual(JSON.parse(extractFile(asar,'workspace-desktop.json').toString()),{version:1,enabled:true,origin:'https://bogunon.vercel.app'});
 const client=extractFile(asar,'main/workspace-desktop-client.js').toString(),gate=extractFile(asar,'main/workspace-desktop.js').toString();
 assert.ok(client.includes('https://bogunon.vercel.app'));
 assert.match(client,/redirect:\s*['"]error['"]/);
 assert.match(client,/credentials:\s*['"]omit['"]/);
 assert.ok(gate.includes('https://bogunon.vercel.app'));
 assert.equal(digest(await readFile(asar)),digest(await readFile(originalAsar)));
 extractFile(asar,'workspace-health-protocol.js');
 const healthModule=join(process.env.RC_PRIVATE,kind+'-health-validator.mjs');
 await writeFile(healthModule,extractFile(asar,'workspace-health-protocol.js'));
 const health=await import(pathToFileURL(healthModule).href);
 assert.equal(health.HEALTH_METHODS.length,10);
 assert.equal(health.healthInputs.status.safeParse({school:'10000000-0000-4000-8000-000000000001',role:'SCHOOL_ADMIN'}).success,false);
 assert.throws(()=>health.parseHealthResult('read',{kind:'event',canManage:true,events:[],prep:[]},'aed'));
 const preload=extractFile(asar,'preload/preload.cjs').toString();assert.ok(preload.includes('p2:desktop-workspace:health:'));
 const entries=listPackage(asar);assert.equal(entries.some(p=>/google-calendar-(product-)?oauth\.json$/i.test(p)),false);
 for(const p of ['workspace-desktop-protocol.js','main/finance-ipc.js','main/bogunon-calendar-ipc.js','preload/preload.cjs'])extractFile(asar,p);
 const resources=resolve(asar,'..'),native={};
 for(const cli of ['my-finance-cli','purchase-excel-cli','official-document-cli','chatgpt-auth-cli','record-helper-cli']){
  const bytes=await readFile(join(resources,cli,cli+'.exe'));
  assert.equal(digest(bytes),digest(await readFile(join('build',cli,cli+'.exe'))));native[cli]=digest(bytes);
 }
 checks.push({kind,status:'PASS',sourceSha:expected,dirty:false,workspaceGate:true,apiOrigin:'https://bogunon.vercel.app',redirect:'error',credentials:'omit',actualEmbeddedAsarMatchesStaged:true,googleCalendar:false,finance:true,native});
}
await writeFile(join(process.env.RC_EVIDENCE,'WORKSPACE-PACKAGE.json'),JSON.stringify({status:'PASS',checks,windowsGUI:'NOT RUN',liveAccount:'NOT RUN'},null,2));
console.log('Both embedded ASARs: exact Source/clean, active fixed Gate, redirect:error, native5 and protected package contents PASS');
