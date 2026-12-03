// Inspect only the exact existing package. Never print embedded OAuth settings.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {join,normalize,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [tools,unpacked,output]=process.argv.slice(2);
const {extractFile,listPackage}=await import(pathToFileURL(join(resolve(tools),'node_modules/@electron/asar/lib/asar.js')).href);
const asar=join(unpacked,'app/resources/app.asar');
const files=listPackage(asar).map(p=>p.replaceAll('\\','/').replace(/^\//,''));
const read=p=>extractFile(asar,normalize(p)).toString('utf8');
const meta=JSON.parse(read('build-meta.json')),channel=JSON.parse(read('distribution.json')),update=JSON.parse(read('update-config.json'));
assert.equal(meta.sourceSha,'19816a6f13ff3e0659b0ce8f301ee0f93a5ce522');assert.equal(meta.dirty,false);
assert.equal(channel.channel,'store');assert.equal(channel.finance,false);assert.equal(channel.automaticMigration,false);assert.equal(channel.profileSuffix,'-STORE');assert.equal(update.enabled,false);
const financeFiles=files.filter(p=>/(?:^|\/)finance(?:-|\/)|FinanceHost|\/my-finance\//i.test(p));
assert.equal(financeFiles.length,0);
assert(!read('preload/preload.cjs').includes('p2:finance:'));
const resources=await readdir(join(unpacked,'app/resources'));
assert(!resources.includes('my-finance-cli'));
for(const cli of ['purchase-excel-cli','official-document-cli','chatgpt-auth-cli','record-helper-cli'])await readFile(join(unpacked,'app/resources',cli,cli+'.exe')).then(b=>assert(b.length>0));
assert(resources.includes('purchase-ocr'));
assert(files.includes('google-calendar-product-oauth.json'));assert(files.includes('account-config.json'));
assert(!files.includes('google-calendar-oauth.json'));
const result={status:'PASS',scope:'EXISTING MSIX STATIC CONTENT, NOT INSTALLED RUNTIME',sourceSha:meta.sourceSha,dirty:false,channel:channel.channel,
 financePayloadFiles:financeFiles.length,financePreloadChannelReferences:0,financeNativeExcluded:true,nativeCliCount:4,ocrIncluded:true,
 nsisUpdateConfigEnabled:false,profileSuffix:channel.profileSuffix,automaticMigration:false,googleProductConfigPresent:true,bogunonConfigPresent:true,
 embeddedConfigurationValuesExported:false,actualInstalledRuntime:'NOT RUN'};
await writeFile(output,JSON.stringify(result,null,2),{flag:'wx'});console.log(JSON.stringify(result));
