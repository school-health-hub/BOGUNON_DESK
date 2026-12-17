import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createPublicKey} from 'node:crypto';
const require=createRequire(resolve(process.argv[2],'package.json'));
const {extractFile,listPackage}=require('@electron/asar');
const asar=process.argv[3],out=process.argv[4];
const entries=listPackage(asar).map(x=>x.replaceAll('\\','/'));
const read=p=>JSON.parse(extractFile(asar,p).toString());
const meta=read('build-meta.json'),pkg=read('package.json');
if(meta.sourceSha!=='0d3082963fa3914cfc605220a832f189cab0fbf4'||meta.dirty||pkg.version!=='2.0.0-beta.16')throw Error('SOURCE_REJECTED');
if(entries.some(x=>/google-calendar-oauth\.json$/i.test(x)))throw Error('QA_OAUTH_REJECTED');
if(entries.some(x=>/(^|\/)(\.env(?:\..*)?|[^/]+\.(?:pfx|pem|sqlite|db|log))$/i.test(x)))throw Error('UNEXPECTED_CREDENTIAL_OR_DATA_FILE');
if(!entries.some(x=>/\/main\/finance-(?:ipc|process)\.js$/.test(x)))throw Error('STANDARD_FINANCE_MISSING');
const oauth=read('google-calendar-product-oauth.json');
if(Object.keys(oauth).sort().join(',')!=='channel,clientId,clientSecret,version'||oauth.version!==1||oauth.channel!=='product')throw Error('OAUTH_SCHEMA_REJECTED');
if(!/^[0-9]{3,24}-[a-z0-9]{8,100}\.apps\.googleusercontent\.com$/.test(oauth.clientId)||!/^[A-Za-z0-9_-]{12,256}$/.test(oauth.clientSecret))throw Error('DESKTOP_CLIENT_REJECTED');
const account=read('account-config.json');
if(account.origin!=='https://xxownwxxajzrviuvvfiu.supabase.co'||typeof account.publishableKey!=='string')throw Error('PUBLIC_ACCOUNT_CONFIG_REJECTED');
const key=account.publishableKey;
if(!key.startsWith('sb_publishable_')){
 let role;try{role=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString()).role}catch{}
 if(role!=='anon')throw Error('SERVER_KEY_REJECTED');
}
const feed=read('update-config.json');
if(feed.manifestUrl!=='https://api.github.com/repos/school-health-hub/BOGUNON_DESK/releases'||createPublicKey(feed.publicKeyPem).asymmetricKeyType!=='ed25519')throw Error('FEED_REJECTED');
writeFileSync(out,JSON.stringify({status:'VERIFIED EXISTING CANDIDATE',sourceSha:meta.sourceSha,dirty:false,version:pkg.version,standardFinanceIncluded:true,qaOAuthExcluded:true,productDesktopOAuthIncluded:true,oauthPublicAudience:'NOT VERIFIED',publicSupabaseOnly:true,unexpectedDataFileNames:false,updateFeedEnabled:feed.enabled,updatePublisherConfigured:!!feed.publisherSubject,updateManifestPrepared:false,configValuesLogged:false,productRebuilt:false,scope:'hash/configuration inspection; no product execution or repeated QA'},null,2));
console.log('Existing ASAR source/standard Finance/public config boundary verified; values withheld');
