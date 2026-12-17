import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { extractFile, listPackage } from '@electron/asar';

async function digest(file) {
  const hash=createHash('sha256');
  for await(const bytes of createReadStream(file)) hash.update(bytes);
  return hash.digest('hex');
}
const native=['my-finance-cli','purchase-excel-cli','official-document-cli','chatgpt-auth-cli','record-helper-cli'];
const original='release-electron-p0/win-unpacked/resources/app.asar';
const expectedDigest=await digest(original);
const oauth=JSON.parse(await readFile(process.env.BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG,'utf8'));
const report=[];
for(const kind of ['PORTABLE','NSIS']){
  const asar=process.env['LINK_'+kind+'_ASAR'];
  assert.equal(await digest(asar),expectedDigest,'Embedded ASAR differs from staged product');
  const json=name=>JSON.parse(extractFile(asar,name).toString('utf8'));
  const meta=json('build-meta.json');
  assert.equal(meta.sourceSha,process.env.RC_PRODUCT_SHA);
  assert.equal(meta.dirty,false);
  assert.equal(json('package.json').version,'2.0.0-beta.16');
  assert.deepEqual(json('workspace-desktop.json'),{version:1,enabled:true,origin:'https://bogunon.vercel.app'});
  assert.ok(json('account-config.json').publishableKey,'BOGUNON login configuration missing');
  assert.deepEqual(json('update-config.json'),JSON.parse(await readFile('config/production-electron-update.json','utf8')));
  assert.match(extractFile(asar,'calendar-release.js').toString(),/GOOGLE_CALENDAR_ENABLED\s*=\s*true/);
  const entries=listPackage(asar).map(path=>path.replaceAll('\\','/'));
  assert.equal(entries.filter(path=>path.endsWith('/google-calendar-product-oauth.json')).length,1);
  assert.equal(entries.some(path=>path.endsWith('/google-calendar-oauth.json')),false);
  // Never let assertion output contain OAuth credentials.
  if(JSON.stringify(json('google-calendar-product-oauth.json'))!==JSON.stringify(oauth))throw new Error('Approved OAuth identity mismatch');
  for(const cli of native){
    const executable=cli+'.exe';
    assert.equal(await digest(join(dirname(asar),cli,executable)),await digest(join('build',cli,executable)));
  }
  report.push({kind,sourceSha:meta.sourceSha,approvedClientMatches:true,workspaceGate:true,productOAuth:true,qaOAuth:false,nativeHelpers:native.length});
}
await writeFile(join(process.env.RC_EVIDENCE,'OAUTH-INTEGRATED-VERIFICATION.json'),JSON.stringify({status:'PASS',checks:report,liveOAuth:'NOT RUN'},null,2));
console.log('Both embedded payloads match fixed product, approved OAuth input, Workspace, feed and native helpers.');
