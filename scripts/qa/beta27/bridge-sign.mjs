import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readFile,stat,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {verifyBackup} from '../../electron-p0/beta18-signing.mjs';
import {validateUpdateFeed,verifyUpdateManifest} from '../../../electron-p0/main/update-contract.ts';

const repo='school-health-hub/BOGUNON_DESK';
const tag='v2.0.0-beta.28';
const nsis='BOGUNON-DESK-Setup-2.0.0-beta.28-x64.exe';
const expected={
  [nsis]:'3c92f6fa98858433b47bdf524fc81eb2eb2a9a0e5efd0e0a55cdefeebc552866',
};
const base=`https://github.com/${repo}/releases/download/${tag}/`;
const feed=validateUpdateFeed(JSON.parse(await readFile('config/production-electron-update.json','utf8')));
assert.equal(feed?.manifestUrl,`https://api.github.com/repos/${repo}/releases`);
const digest=async iterable=>{
  const hash=createHash('sha256');
  for await(const part of iterable)hash.update(part);
  return hash.digest('hex');
};
const mode=process.argv[2];
if(mode==='stage'){
  const root=process.argv[3],backup=await readFile(process.argv[4]),notes=process.argv[5];
  for(const [file,hash] of Object.entries(expected))assert.equal(await digest(createReadStream(join(root,file))),hash);
  const keyInfo=JSON.parse(await readFile('config/beta18-update-key.json','utf8'));
  assert.equal(await digest([backup]),keyInfo.encryptedBackupSha256);
  assert.equal(keyInfo.publicKeyPem.trim(),feed.publicKeyPem.trim());
  const key=verifyBackup(JSON.parse(backup),process.env.BOGUNON_BETA18_KEY_RECOVERY_PASSPHRASE,keyInfo.fingerprint);
  const result=spawnSync(process.execPath,['scripts/electron-p0/sign-update-manifest.mjs',join(root,nsis),base,notes,join(root,'bogunon-update.json')],{env:{...process.env,BOGUNON_UPDATE_SIGN_KEY:key},stdio:'ignore',timeout:120000});
  assert.equal(result.status,0,'Protected manifest signing failed');
  const manifest=JSON.parse(await readFile(join(root,'bogunon-update.json')));
  const parsed=verifyUpdateManifest(manifest,feed,'2.0.0-beta.27');
  assert.equal(parsed.channel,'beta');assert.equal(parsed.size,248231544);assert.equal(parsed.version,tag.slice(1));
  assert.equal(parsed.sha256,expected[nsis]);
  assert.equal(parsed.size,(await stat(join(root,nsis))).size);
  assert.throws(()=>verifyUpdateManifest({...manifest,notes:'tampered'},feed,'2.0.0-beta.27'));
  await writeFile(join(root,'SHA256SUMS.txt'),Object.entries(expected).map(([name,hash])=>hash+'  '+name).join('\n')+'\n',{flag:'wx'});
  console.log('Frozen files, production signature, version, size and tamper rejection PASS');
}
