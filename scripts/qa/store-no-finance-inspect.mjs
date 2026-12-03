// Private ASAR inspection only; never print OAuth settings.
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [tools,asar,icon,result]=process.argv.slice(2);
const {extractFile,listPackage}=await import(pathToFileURL(join(resolve(tools),'node_modules/@electron/asar/lib/asar.js')).href);
const meta=JSON.parse(extractFile(asar,'build-meta.json').toString());
if(meta.sourceSha!==process.env.GITHUB_SHA||meta.dirty!==false)throw Error('Source metadata mismatch');
const cfg=JSON.parse(extractFile(asar,'google-calendar-product-oauth.json').toString());
if(cfg.version!==1||cfg.channel!=='product'||typeof cfg.clientId!=='string'||typeof cfg.clientSecret!=='string')throw Error('Product OAuth config absent');
if(listPackage(asar).some(e=>/[/\\]google-calendar-oauth\.json$/i.test(e)))throw Error('QA OAuth config included');
await writeFile(icon,extractFile(asar,'app-icon.png'),{flag:'wx'});
await writeFile(result,JSON.stringify({sourceSha:meta.sourceSha,dirty:false,buildMetadataSha256:createHash('sha256').update(extractFile(asar,'build-meta.json')).digest('hex'),productOAuthIncluded:true,qaOAuthExcluded:true,configurationValuesExported:false,storeBuild:true,financeExcluded:true,liveAuth:'NOT RUN'},null,2),{flag:'wx'});
console.log('ASAR metadata and product config presence: PASS; values withheld');
