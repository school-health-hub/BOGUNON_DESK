import {createReadStream} from 'node:fs';
import {readFile,readdir,unlink,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import assert from 'node:assert/strict';
import {UpdateService} from '../../../build/electron-p0-app/main/update-service.js';

// Offline transport, real release metadata/signature and actual Windows cache.
const tmp=join(process.env.RUNNER_TEMP,'engine-rc');
const feed=JSON.parse(await readFile('config/production-electron-update.json','utf8'));
const manifest=JSON.parse(await readFile(join(tmp,'beta24.json'),'utf8'));
const catalog=JSON.parse(await readFile('scripts/qa/engine-rc/beta24-catalog.json','utf8'));
const cacheDir=join(tmp,'update-recovery');
let attempts=0,launches=0;
const service=new UpdateService({currentVersion:'2.0.0-beta.23',cacheDir,feed,enabled:true,emit:()=>{},
 fetcher:async url=>{
  if(url===feed.manifestUrl+'?per_page=100')return Response.json([catalog]);
  if(url===new URL('bogunon-update.json',manifest.url).href)return Response.json(manifest);
  assert.equal(url,manifest.url);
  if(++attempts===1)return new Response('incomplete');
  return new Response(Readable.toWeb(createReadStream(join(tmp,'prior.exe'))));
 },
 confirmClose:async()=>true,launchInstaller:async()=>{launches++;throw Error('installer must not run');}
});
assert.equal((await service.check()).phase,'available');
assert.equal((await service.download()).phase,'failed');
assert(!(await readdir(cacheDir)).some(f=>f.endsWith('.partial')));
assert.equal((await service.download()).phase,'ready');
const file=join(cacheDir,(await readdir(cacheDir)).find(f=>f.endsWith('.exe')));
await writeFile(file,'invalid');
assert.equal((await service.install()).phase,'available');
assert.equal((await service.download()).phase,'ready');
await unlink(file);
assert.equal((await service.install()).phase,'available');
assert.equal((await service.download()).phase,'ready');
assert.equal(launches,0);
console.log('PASS real signed beta.24 payload, simulated incomplete transfer, changed and missing cache, verified redownload, zero launches');
