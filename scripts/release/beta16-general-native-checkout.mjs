// Reproduce only Git-equivalent line endings recorded by approved Windows native manifests.
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {verifyRecordPackage} from '../electron-p0/record-package.mjs';
import {verifyChatGptPackage} from '../electron-p0/chatgpt-package.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const record=JSON.parse(await readFile('build/record-helper-cli/manifest.json','utf8'));
const chat=JSON.parse(await readFile('build/chatgpt-auth-cli/manifest.json','utf8'));
const expected={...record.sources,...Object.fromEntries(Object.entries(chat.coreSha256).map(([p,h])=>['src-tauri/src/chatgpt/'+p,h])),...Object.fromEntries(Object.entries(chat.adapterSha256).map(([p,h])=>[p==='image-capabilities.json'?'electron-p0/ai-image-capabilities.json':'tools/chatgpt-auth-cli/'+p,h]))};
let corrected=0;
for(const [path,digest] of Object.entries(expected)){
 if(!/^(src-tauri\/src\/(record_helper_import|chatgpt)\/|tools\/(record-helper-cli|chatgpt-auth-cli|official-document-cli)\/|electron-p0\/ai-image-capabilities\.json$)/.test(path)||path.includes('..')||!/\.(rs|toml|lock|json)$/.test(path))throw Error('Unexpected native source path');
 if(hash(await readFile(path))===digest)continue;
 const blob=execFileSync('git',['show','HEAD:'+path]);
 const lf=Buffer.from(blob.toString('utf8').replace(/\r\n/g,'\n'));
 const crlf=Buffer.from(lf.toString('utf8').replace(/\n/g,'\r\n'));
 const bytes=[blob,lf,crlf].find(b=>hash(b)===digest);
 if(!bytes)throw Error('Approved native source genuinely differs: '+path);
 await writeFile(path,bytes);corrected++;
}
await verifyRecordPackage('build/record-helper-cli','win32');
await verifyChatGptPackage('build/chatgpt-auth-cli','win32');
execFileSync('git',['add','--renormalize','--',...Object.keys(expected)],{stdio:'inherit'});
execFileSync('git',['diff','--cached','--exit-code','HEAD'],{stdio:'inherit'});
execFileSync('git',['diff','--exit-code','HEAD','--','tools','src-tauri','electron-p0/ai-image-capabilities.json'],{stdio:'inherit'});
const state=execFileSync('git',['status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim();
if(state){console.log('Tracked source state: '+state);throw Error('Checkout source is not clean');}
await writeFile(process.env.RC_EVIDENCE+'/NATIVE-CHECKOUT.json',JSON.stringify({status:'PASS',correctedLineEndings:corrected,contentChanges:false,recordNativeProvenanceVerified:true,chatgptNativeProvenanceVerified:true,validationWeakened:false}));
console.log('Approved native source/executable provenance PASS; Git-equivalent line endings corrected: '+corrected);
