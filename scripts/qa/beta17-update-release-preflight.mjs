// Read-only release inspection. Reuses the shipped updater; never signs, installs or downloads EXE bytes.
import {readFile,mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import * as crypto from 'node:crypto';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import ts from 'typescript';
const out=resolve('artifacts/update-readiness');await mkdir(out,{recursive:true});
function moduleFrom(source,deps){const exports={};const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;new Function('require','exports',js)(name=>{if(name in deps)return deps[name];throw Error('Unexpected inspection import');},exports);return exports;}
const contract=moduleFrom(await readFile('electron-p0/main/update-contract.ts','utf8'),{'node:crypto':crypto});
const updater=moduleFrom(await readFile('electron-p0/main/update-service.ts','utf8'),{'node:crypto':crypto,'node:fs':fs,'node:fs/promises':fsPromises,'node:path':{join},'./update-contract.js':contract});
const feed=contract.validateUpdateFeed(JSON.parse(await readFile('config/production-electron-update.json','utf8')));
if(!feed)throw Error('Invalid existing update configuration');
const builder=JSON.parse(await readFile('electron-p0/builder.json','utf8')),product=JSON.parse(await readFile('electron-p0/package.json','utf8'));
const temp=await mkdtemp(join(tmpdir(),'bogunon-update-readonly-'));
let phase='NOT RUN',candidate=null;
try{
 const service=new updater.UpdateService({currentVersion:'2.0.0-beta.14',feed,cacheDir:temp,enabled:true,emit:()=>{},fetcher:async(input,init)=>{
  const url=String(input);
  if(init?.method&&init.method!=='GET'||!url.startsWith('https://'))throw Error('Read-only inspection only');
  if(url.includes('/BOGUNON-DESK-Setup-')||url.endsWith('.exe'))throw Error('Installer download prohibited');
  return fetch(input,init);
 }});
 const state=await service.check();phase=state.phase;candidate=state.nextVersion??null;
 // available is emitted only after the existing signature/expiry/URL/catalog validation.
}finally{await rm(temp,{recursive:true,force:true});}
const files=(await import('node:fs/promises')).readdir;
const workflows=await files('.github/workflows');
let signerBindings=0;
for(const name of workflows.filter(n=>/\.ya?ml$/.test(n))){const body=await readFile(join('.github/workflows',name),'utf8');if(/secrets\s*\.\s*BOGUNON_UPDATE_SIGN_KEY/.test(body))signerBindings++;}
const result={source:process.env.GITHUB_SHA,scope:'READ-ONLY CURRENT PUBLIC FEED; NO EXE DOWNLOAD/INSTALL/SIGNING/PACKAGING',
 productVersion:product.version,beta17AboveBeta16:contract.compareUpdateVersions('2.0.0-beta.17','2.0.0-beta.16')>0,
 historicalPublicFeed:{baseline:'2.0.0-beta.14',phase,candidate,signatureAndExpiryAccepted:phase==='available',beta16To17:'NOT RUN'},
 signing:{productionKeyRead:false,secretValuesRead:false,secretExistence:'NOT VERIFIED',trackedElectronSecretBindings:signerBindings,publisherSubjectConfigured:!!feed.publisherSubject,signExecutable:builder.win.signExecutable},
 packaging:'HOLD',productionFeedChanged:false};
await writeFile(join(out,'READINESS.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
