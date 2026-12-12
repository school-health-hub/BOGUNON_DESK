import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {UpdateService} from '../main/update-service';
import {compareUpdateVersions} from '../main/update-contract';
import {UpdateWorkRegistry} from '../../src/components/workspace/UpdateWorkGuard';
const {privateKey,publicKey}=generateKeyPairSync('ed25519');
const feed={enabled:true as const,channel:'beta' as const,manifestUrl:'https://updates.example.org/beta/latest.json',publicKeyPem:publicKey.export({type:'spki',format:'pem'}).toString()};
const bytes=Buffer.from('synthetic installer: never executable');
const metadata=(overrides:Record<string,unknown>={},wrongKey=false)=>{
 const p={schema:2,channel:'beta',version:'2.0.0-beta.17',notes:'합성 beta.17 검수',url:'https://updates.example.org/beta/setup.exe',size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),issuedAt:new Date(Date.now()-1000).toISOString(),expiresAt:new Date(Date.now()+3600000).toISOString(),...overrides};
 const signature=sign(null,Buffer.from(JSON.stringify([p.schema,p.channel,p.version,p.notes,p.url,p.size,p.sha256,p.issuedAt,p.expiresAt])),wrongKey?generateKeyPairSync('ed25519').privateKey:privateKey).toString('base64');return {...p,signature};
};
let root:string;
afterEach(async()=>{if(root)await rm(root,{recursive:true,force:true});});
async function setup(options:{badBytes?:boolean;expired?:boolean;wrongKey?:boolean}={}){
 const base=process.env.UPDATE_QA_TEMP;if(!base)throw Error('isolated UPDATE_QA_TEMP required');
 await mkdir(base,{recursive:true});root=await mkdtemp(join(base,'beta17-'));
 const profile=join(root,'synthetic-profile.txt');await writeFile(profile,'unchanged synthetic settings/task/memo fixture');
 const work=new UpdateWorkRegistry(),launch=vi.fn(async()=>{}),states:string[]=[];
 const service=new UpdateService({currentVersion:'2.0.0-beta.16',feed,cacheDir:join(root,'cache'),enabled:true,emit:s=>states.push(s.phase),confirmClose:async()=>work.pending().length===0,launchInstaller:launch,fetcher:(async(url:string)=>new Response(url===feed.manifestUrl?JSON.stringify(metadata(options.expired?{expiresAt:new Date(Date.now()-1).toISOString()}:{},options.wrongKey)):options.badBytes?Buffer.from('bad'):bytes)) as typeof fetch});
 return {service,work,launch,states,profile};
}
describe('beta.17 isolated signed handoff; no real NSIS',()=>{
 it('orders the approved next version above both old baselines',()=>{
  expect(compareUpdateVersions('2.0.0-beta.17','2.0.0-beta.16')).toBe(1);
  expect(compareUpdateVersions('2.0.0-beta.17','2.0.0-beta.15')).toBe(1);
 });
 it('blocks dirty/saving work, preserves data, allows handoff only after explicit module cleanup',async()=>{
  const {service,work,launch,states,profile}=await setup();const owner=Symbol();
  expect((await service.check()).nextVersion).toBe('2.0.0-beta.17');
  expect(service.status().notes).toContain('beta.17');
  expect((await service.download()).phase).toBe('ready');
  work.set(owner,'합성 공문',true);
  expect((await service.install()).phase).toBe('ready');expect(launch).not.toHaveBeenCalled();
  expect(service.status().message).toContain('자동 복원되지 않습니다');
  expect(await readFile(profile,'utf8')).toBe('unchanged synthetic settings/task/memo fixture');
  work.set(owner,'합성 공문',false);
  expect((await service.install()).phase).toBe('installing');expect(launch).toHaveBeenCalledTimes(1);
  expect(states).toContain('downloading');
 });
 it.each([{expired:true},{wrongKey:true}])('rejects untrusted metadata %j without launching',async options=>{
  const {service,launch,profile}=await setup(options);
  expect((await service.check()).phase).toBe('failed');expect(launch).not.toHaveBeenCalled();
  expect(await readFile(profile,'utf8')).toContain('unchanged');
 });
 it('rejects damaged installer bytes without touching profile',async()=>{
  const {service,launch,profile}=await setup({badBytes:true});
  await service.check();expect((await service.download()).phase).toBe('failed');
  expect(launch).not.toHaveBeenCalled();expect(await readFile(profile,'utf8')).toContain('unchanged');
 });
});
