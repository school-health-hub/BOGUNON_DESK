import {extractFile,listPackage} from '@electron/asar';
import {writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
const root='release-electron-p0/win-unpacked/resources',asar=join(root,'app.asar');
const entries=listPackage(asar);
const meta=JSON.parse(extractFile(asar,'build-meta.json').toString());
if(meta.sourceSha!==(process.env.RC_PRODUCT_SHA||process.env.GITHUB_SHA)||meta.dirty)throw Error('Source provenance mismatch');
if(entries.some(p=>/google-calendar-(product-)?oauth.json$/i.test(p)))throw Error('Excluded OAuth configuration present');
if(!extractFile(asar,'calendar-release.js').toString().includes('GOOGLE_CALENDAR_ENABLED = false'))throw Error('Google public capability changed');
for(const name of ['main/finance-ipc.js','main/bogunon-calendar-ipc.js','preload/preload.cjs'])extractFile(asar,name);
const account=JSON.parse(extractFile(asar,'account-config.json').toString());
if(!account.origin||!account.publishableKey)throw Error('BOGUNON public configuration missing');
const cfg=JSON.parse(extractFile(asar,'update-config.json').toString());
const staged=JSON.parse(await readFile('config/production-electron-update.json','utf8'));
if(JSON.stringify(cfg)!==JSON.stringify(staged))throw Error('Existing update config altered');
const nativeHashes={};
for(const cli of ['my-finance-cli','purchase-excel-cli','official-document-cli','chatgpt-auth-cli','record-helper-cli']){
 const packaged=await readFile(join(root,cli,cli+'.exe')),staged=await readFile(join('build',cli,cli+'.exe'));
 const digest=b=>createHash('sha256').update(b).digest('hex');
 if(digest(packaged)!==digest(staged))throw Error('Packaged native input mismatch: '+cli);
 nativeHashes[cli]=digest(packaged);
}
const {verifyOcrRuntime}=await import('../../build/electron-p0-app/main/purchase-image-ocr.js');
await verifyOcrRuntime(resolve(root,'purchase-ocr'));
await writeFile(join(process.env.RC_EVIDENCE,'ASAR.json'),JSON.stringify({status:'PASS',...meta,generalFinance:true,bogunonAccountConfigured:true,googleCalendarEnabled:false,googleOAuthConfigPresent:false,nativeCliCount:5,nativeHashes,packagedOcrVerified:true,configValuesLogged:false,updateFeedUnchanged:true},null,2));
console.log('General ASAR capability, Finance, BOGUNON and source verified; configuration values withheld');
