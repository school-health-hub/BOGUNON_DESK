// Actual candidate bytes, no product build or release publication.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash,createPrivateKey} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const root=process.env.GOOGLE_PRODUCT_ROOT,source=process.env.PRODUCT_SOURCE_SHA;
const password=process.env.BOGUNON_BETA18_KEY_RECOVERY_PASSPHRASE,artifactPassword=process.env.BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE;
if(!root||!password||password===artifactPassword)throw Error('Dedicated signing and artifact secrets are required.');
const registry=JSON.parse(await readFile('config/beta18-update-key.json','utf8'));
const {verifyBackup}=await import(pathToFileURL(resolve('scripts/electron-p0/beta18-signing.mjs')).href);
const encryptedPath=join(root,'recovery/ed25519-recovery.enc.json'),encrypted=await readFile(encryptedPath);
if(createHash('sha256').update(encrypted).digest('hex')!==registry.encryptedBackupSha256)throw Error('Recovery ciphertext hash mismatch');
const pem=verifyBackup(JSON.parse(encrypted.toString()),password,registry.fingerprint);
const privateDer=createPrivateKey(pem).export({type:'pkcs8',format:'der'});
// Scan both extracted payloads, never log matches or secret bytes.
const {readdir}=await import('node:fs/promises');
async function scan(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await scan(p);else{const b=await readFile(p);for(const needle of [Buffer.from(pem),privateDer,Buffer.from(password),Buffer.from(artifactPassword)])if(b.includes(needle))throw Error('Candidate secret exclusion check failed');}}}
await scan(join(root,'private/PORTABLE-payload'));await scan(join(root,'private/NSIS-payload'));
const file='BOGUNON-DESK-Setup-2.0.0-beta.18-x64.exe',installer=join('release-electron-p0',file),notes=join(root,'private/release-notes.txt'),out=join(root,'private/signed');
await writeFile(notes,'Internal beta.18 inspection candidate: SUDARI, finished newsletter images and approved beta.17 tools. Not a public release. Authenticode remains NotSigned.',{flag:'wx'});
const hash=createHash('sha256');for await(const chunk of createReadStream(installer))hash.update(chunk);const sha256=hash.digest('hex');
execFileSync(process.execPath,['scripts/electron-p0/beta18-signing.mjs','recover-sign',out,encryptedPath,registry.fingerprint,installer,'https://github.com/school-health-hub/BOGUNON_DESK/releases/download/v2.0.0-beta.18/',notes,sha256],{env:process.env,stdio:['ignore','pipe','pipe'],timeout:120000,maxBuffer:8192});
const {verifyUpdateManifest}=await import(pathToFileURL(resolve('build/electron-p0-app/main/update-contract.js')).href);
const config=JSON.parse(await readFile('config/production-electron-update.json','utf8'));
const manifest=JSON.parse(await readFile(join(out,'bogunon-update.json'),'utf8'));
const checked=verifyUpdateManifest(manifest,config,'2.0.0-beta.17');
const {stat}=await import('node:fs/promises');
if(checked.sha256!==sha256||checked.version!=='2.0.0-beta.18'||checked.size!==(await stat(installer)).size)throw Error('Actual installer manifest mismatch');
let tamperRejected=false;try{verifyUpdateManifest({...manifest,sha256:'0'.repeat(64)},config,'2.0.0-beta.17')}catch{tamperRejected=true;}if(!tamperRejected)throw Error('Tampered manifest accepted');
await writeFile(join(root,'export/bogunon-update.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
const result={status:'PASS',sourceSha:source,fingerprint:registry.fingerprint,file,sha256,bytes:checked.size,manifestVersion:checked.version,actualNsisBytes:true,recoveredOperationalKey:true,artifactPasswordDistinct:true,privateKeyAndPasswordsAbsentFromBothPayloads:true,productValidator:true,tamperRejected,authenticode:'NotSigned; separate publisher trust',publicRelease:false,feedChanged:false};
await writeFile(join(root,'export/MANIFEST-VERIFICATION.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log('NSIS_MANIFEST_RESULT '+JSON.stringify(result));
