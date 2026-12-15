import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readFile,stat,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {verifyBackup} from '../electron-p0/beta18-signing.mjs';
import {validateUpdateFeed,verifyUpdateManifest} from '../../electron-p0/main/update-contract.ts';

const repo='school-health-hub/BOGUNON_DESK';
const tag='v2.0.0-beta.24';
const nsis='BOGUNON-DESK-Setup-2.0.0-beta.24-x64.exe';
const portable='BOGUNON-DESK-2.0.0-beta.24-win-x64.exe';
const expected={
  [nsis]:'aabf36193bcf1623dee58054fd842391377c3336b9e2a10d1e7eb6f193891bef',
  [portable]:'b944e9cf40e176c146bffff0cfa7006fb1873b28368255388e83998cd600e12b',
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
  const parsed=verifyUpdateManifest(manifest,feed,'2.0.0-beta.23');
  assert.equal(parsed.version,tag.slice(1));
  assert.equal(parsed.sha256,expected[nsis]);
  assert.equal(parsed.size,(await stat(join(root,nsis))).size);
  assert.throws(()=>verifyUpdateManifest({...manifest,notes:'tampered'},feed,'2.0.0-beta.23'));
  await writeFile(join(root,'SHA256SUMS.txt'),Object.entries(expected).map(([name,hash])=>hash+'  '+name).join('\n')+'\n',{flag:'wx'});
  console.log('Frozen files, production signature, version, size and tamper rejection PASS');
}else if(mode==='public'){
  const response=await fetch(`${feed.manifestUrl}?per_page=100`,{signal:AbortSignal.timeout(30000)});
  assert.ok(response.ok,'Anonymous catalog unavailable');
  const items=await response.json();
  const release=items.find(r=>r.tag_name===tag);
  assert.ok(release?.draft===false&&release.prerelease===true&&release.immutable===true,'Expected immutable public beta.24');
  const asset=(name)=>release.assets.find(a=>a.name===name&&a.state==='uploaded'&&a.browser_download_url===base+name);
  const manifestAsset=asset('bogunon-update.json');
  assert.ok(manifestAsset);
  const get=async url=>{
    const r=await fetch(url,{signal:AbortSignal.timeout(180000)});
    assert.ok(r.ok&&r.body,`Anonymous download failed with HTTP ${r.status}`);
    return r;
  };
  const manifest=verifyUpdateManifest(await(await get(manifestAsset.browser_download_url)).json(),feed,'2.0.0-beta.23');
  assert.equal(manifest.version,tag.slice(1));
  assert.equal(manifest.size,asset(nsis)?.size);
  assert.equal(manifest.sha256,expected[nsis]);
  for(const [name,hash] of Object.entries(expected)){
    assert.ok(asset(name),`Missing asset ${name}`);
    assert.equal(await digest((await get(base+name)).body),hash);
  }
  const homepage=new URL(process.argv[3]);
  assert.equal(homepage.protocol,'https:');
  console.log('::notice::Anonymous catalog, Ed25519 and both full installer checksums PASS');
  let html=await(await get(homepage)).text();
  const limit=Date.now()+17*60*1000;
  while(html.includes('2.0.0-beta.23') && !html.includes(base+nsis) && Date.now()<limit){
    await new Promise(resolve=>setTimeout(resolve,30000));
    html=await(await get(homepage)).text();
  }
  assert.ok(html.includes(tag.slice(1))&&html.includes(base+nsis)&&html.includes(base+portable),'Homepage links/version are not synchronized');
  console.log('Anonymous catalog, signature, installer and Portable SHA-256, and homepage links PASS');
}else{
  throw Error('Expected stage or public');
}
