import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {stripTypeScriptTypes} from 'node:module';
import {validateUpdateFeed,verifyUpdateManifest} from '../../electron-p0/main/update-contract.ts';

const [manifestPath,releasePath,websitePath]=process.argv.slice(2);
assert.ok(manifestPath&&releasePath&&websitePath,'Pass the exact signed draft manifest, draft metadata and website releases.js URL');
const bytes=await readFile(manifestPath);
assert.equal(createHash('sha256').update(bytes).digest('hex'),'3c8d2abe8d59bca9ebc5566124388af7b8975e1f2b96ec38de689590e763db63');
const manifest=JSON.parse(bytes),draft=JSON.parse(await readFile(releasePath));
const feed=validateUpdateFeed(JSON.parse(await readFile('config/production-electron-update.json')));
const contract=new URL('../../electron-p0/main/update-contract.ts',import.meta.url);
const serviceSource=(await readFile(new URL('../../electron-p0/main/update-service.ts',import.meta.url),'utf8'))
  .replace("'./update-contract.js'",JSON.stringify(contract.href));
const {UpdateService}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(serviceSource,{mode:'transform'})).toString('base64'));
const {getPublicRelease}=await import(websitePath);
const actualNow=Date.now,actualFetch=globalThis.fetch;
const scratch=await mkdtemp(join(tmpdir(),'beta23-lifecycle-'));
const version=manifest.version;
const base=manifest.url.slice(0,manifest.url.lastIndexOf('/')+1);
assert.ok(draft.draft&&draft.prerelease&&draft.tag_name==='v'+version);
const published={...draft,draft:false,immutable:true,published_at:manifest.issuedAt,
  assets:draft.assets.map(asset=>({...asset,browser_download_url:base+asset.name}))};
const expired=Date.parse(manifest.expiresAt);
try{
  Date.now=()=>expired-1000;
  assert.equal(verifyUpdateManifest(manifest,feed,'2.0.0-beta.22').version,version);
  Date.now=()=>expired;
  assert.throws(()=>verifyUpdateManifest(manifest,feed,'2.0.0-beta.22'),/만료/);
  const service=(activeFeed,fetcher)=>new UpdateService({currentVersion:version,enabled:true,emit:()=>{},cacheDir:scratch,feed:activeFeed,fetcher});
  const catalog=feed.manifestUrl+'?per_page=100';
  const check=service(feed,async url=>{
    assert.equal(url,catalog,'same-version expired manifest must not be fetched');
    return Response.json([published]);
  });
  assert.equal((await check.check()).phase,'current');

  globalThis.fetch=async url=>{
    assert.equal(url,catalog,'website first-official downloads must not depend on the manifest');
    return Response.json([published]);
  };
  const files=await getPublicRelease();
  assert.equal(files.version,version);
  assert.equal(files.sha256,manifest.sha256);
  assert.equal(files.portable.sha256,'59aba1addda4c56328565ee60e7facb316cdcfe3e7ca6f4fb0c06233e5e01976');

  const {privateKey,publicKey}=generateKeyPairSync('ed25519');
  const nextVer='2.0.0-beta.24';
  const nextBase=base.replace('/v'+version+'/','/v'+nextVer+'/');
  const next={...manifest,version:nextVer,url:nextBase+'BOGUNON-DESK-Setup-'+nextVer+'-x64.exe',
    issuedAt:new Date(expired).toISOString(),expiresAt:new Date(expired+86400000).toISOString()};
  next.signature=sign(null,Buffer.from(JSON.stringify([2,next.channel,next.version,next.notes,next.url,next.size,next.sha256,next.issuedAt,next.expiresAt])),privateKey).toString('base64');
  const fixture={...published,tag_name:'v'+nextVer,assets:[next.url,nextBase+'bogunon-update.json'].map(url=>({
    name:url.slice(url.lastIndexOf('/')+1),state:'uploaded',browser_download_url:url,
  }))};
  const isolated={...feed,publicKeyPem:publicKey.export({type:'spki',format:'pem'}).toString()};
  const client=service(isolated,async url=>{
    if(url===catalog)return Response.json([published,fixture]);
    assert.equal(url,nextBase+'bogunon-update.json');
    return Response.json(next);
  });
  assert.equal((await client.check()).nextVersion,nextVer);
  console.log('PASS: actual draft signature before expiry; expiry rejection at boundary; same installed version ignored; pinned website binaries available at expiry; later signed fixture discovered by the current client.');
}finally{
  Date.now=actualNow;
  globalThis.fetch=actualFetch;
  await rm(scratch,{recursive:true,force:true});
}
