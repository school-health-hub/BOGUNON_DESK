import {describe,it,expect} from 'vitest';
import {mkdtemp,mkdir,writeFile,readFile,rm,link} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {BACKUP_MODULES,collectBackup,sealBackup,unsealBackup,digest,restoreOne,externalPath,exportEncrypted,validateBackup} from '../main/store-backup.js';
import {StoreBackupService} from '../main/store-backup-service.js';
const password='SYNTHETIC-backup-password-123';
async function fixture(fn:(root:string)=>Promise<void>){const root=await mkdtemp(join(tmpdir(),'store-backup-test-'));try{await fn(root);}finally{await rm(root,{recursive:true,force:true});}}
async function put(root:string,path:string,value:unknown){const {dirname}=await import('node:path');await mkdir(dirname(join(root,path)),{recursive:true});await writeFile(join(root,path),JSON.stringify(value));}
const memoPath='work-data/quick-memo/memo.json';
const entry=(text:string)=>{const json=JSON.stringify({version:1,text});return {id:'memo',json,sha256:digest(json)};};
const document=()=>({version:1,product:'BOGUNON-DESK-STORE',createdAt:new Date().toISOString(),entries:[entry('Synthetic private memo')]});
describe('Store encrypted backup security and atomic restore',()=>{
 it('collects canonical allowlisted documents without traversing credentials, Finance or extra files',()=>fixture(async root=>{
  await put(root,memoPath,{version:1,text:'Synthetic private memo'});
  for(const path of ['work-data/my-finance/finance.json','work-data/bogunon-account/vault.json','work-data/youtube-search/key.json','google-calendar-product-oauth.json','work-data/quick-memo/credentials.json'])await put(root,path,{secret:'EXCLUDED-MARKER'});
  const d=await collectBackup(root);expect(d.entries.map(x=>x.id)).toEqual(['memo']);expect(JSON.stringify(d)).not.toContain('EXCLUDED-MARKER');
 }));
 it('uses randomized authenticated ciphertext and preserves no plaintext marker',async()=>{
  const a=await sealBackup(document(),password),b=await sealBackup(document(),password);expect(a.equals(b)).toBe(false);expect(a.includes(Buffer.from('Synthetic private memo'))).toBe(false);expect((await unsealBackup(a,password)).entries[0]).toEqual(entry('Synthetic private memo'));
 });
 it('rejects wrong password, altered header/tag/body and truncation',async()=>{
  const sealed=await sealBackup(document(),password);
  await expect(unsealBackup(sealed,'WRONG-password-123')).rejects.toThrow();
  for(const index of [0,8,25,38,sealed.length-1]){const damaged=Buffer.from(sealed);damaged[index]^=1;await expect(unsealBackup(damaged,password)).rejects.toThrow();}
  await expect(unsealBackup(sealed.subarray(0,40),password)).rejects.toThrow();
 });
 it('rejects unsupported versions, unknown module IDs, duplicates, unknown envelope fields and bad hashes',()=>{
  for(const d of [{...document(),version:2},{...document(),secret:'x'},{...document(),entries:[{...entry('x'),id:'finance'}]},{...document(),entries:[entry('x'),entry('y')]},{...document(),entries:[{...entry('x'),sha256:'0'.repeat(64)}]}])expect(()=>validateBackup(d)).toThrow();
 });
 it('blocks private app destinations and overwrite, supports explicit external output',()=>fixture(async root=>{
  const data=join(root,'profile'),dest=join(root,'backup.bogbackup');await mkdir(data);
  await put(data,memoPath,{version:1,text:'x'});
  await expect(externalPath(join(data,'inside.bogbackup'),[data],false)).rejects.toThrow();
  await exportEncrypted(data,dest,password,[data]);expect((await unsealBackup(await readFile(dest),password)).entries.length).toBe(1);
  await expect(exportEncrypted(data,dest,password,[data])).rejects.toThrow();
 }));
 it('blocks hard-linked source files and recovery-only primary loss',()=>fixture(async root=>{
  await put(root,memoPath,{version:1,text:'original'});await link(join(root,memoPath),join(root,'alias.json'));
  await expect(collectBackup(root)).rejects.toThrow();
  await rm(join(root,'alias.json'));await rm(join(root,memoPath));
  await put(root,'work-data/quick-memo/memo.backup.json',{version:1,text:'recover'});await expect(collectBackup(root)).rejects.toThrow();
 }));
 it('atomically restores one selected document and leaves other modules intact',()=>fixture(async root=>{
  await put(root,memoPath,{version:1,text:'before'});await put(root,'work-data/local-tasks/tasks.json',{version:1,revision:0,tasks:[]});
  const before=await readFile(join(root,memoPath)),other=await readFile(join(root,'work-data/local-tasks/tasks.json'));
  await restoreOne(root,entry('after'),digest(before));
  expect(JSON.parse(await readFile(join(root,memoPath),'utf8')).text).toBe('after');expect((await readFile(join(root,'work-data/local-tasks/tasks.json'))).equals(other)).toBe(true);
 }));
 it('keeps original bytes on write failure, conflict and malformed current data',()=>fixture(async root=>{
  await put(root,memoPath,{version:1,text:'before'});const bytes=await readFile(join(root,memoPath));
  await expect(restoreOne(root,entry('after'),digest(bytes),async()=>{throw Error('disk failure');})).rejects.toThrow();expect((await readFile(join(root,memoPath))).equals(bytes)).toBe(true);
  await expect(restoreOne(root,entry('after'),'0'.repeat(64))).rejects.toThrow();
  await writeFile(join(root,memoPath),'damaged');await expect(restoreOne(root,entry('after'),digest('damaged'))).rejects.toThrow();expect(await readFile(join(root,memoPath),'utf8')).toBe('damaged');
 }));
 it('requires review token and explicit consent; late consent after cancel cannot queue a restore',()=>fixture(async root=>{
  const profile=join(root,'profile');await mkdir(profile);const path=join(root,'file.bogbackup');await writeFile(path,await sealBackup(document(),password));
  let release:(v:boolean)=>void=()=>{};let shutdown=0;
  const service=new StoreBackupService({root:profile,protectedRoots:[profile],chooseExport:async()=>undefined,chooseImport:async()=>path,confirm:()=>new Promise<boolean>(r=>{release=r;}),requestShutdown:()=>{shutdown++;},restart:()=>{},notifyFailure:async()=>{}});
  expect((await service.restore({token:'unknown',moduleId:'memo'})).ok).toBe(false);
  const review=await service.prepare({password});if(!review.ok)throw Error('review');
  const action=service.restore({token:review.data.token,moduleId:'memo'});await Promise.resolve();service.cancel();release(true);expect((await action).ok).toBe(false);expect(service.hasPending()).toBe(false);expect(shutdown).toBe(0);
 }));
 it('rejects corrupt import without modifying current data',()=>fixture(async root=>{
  const profile=join(root,'profile');await put(profile,memoPath,{version:1,text:'keep'});
  const path=join(root,'damaged.bogbackup'),cipher=await sealBackup(document(),password);cipher[cipher.length-1]^=1;await writeFile(path,cipher);
  const s=new StoreBackupService({root:profile,protectedRoots:[profile],chooseExport:async()=>undefined,chooseImport:async()=>path,confirm:async()=>true,requestShutdown:()=>{},restart:()=>{},notifyFailure:async()=>{}});
  expect((await s.prepare({password})).ok).toBe(false);expect(JSON.parse(await readFile(join(profile,memoPath),'utf8')).text).toBe('keep');
 }));
 it('aborts a reviewed restore on shutdown flush failure and keeps existing bytes',()=>fixture(async root=>{
  const profile=join(root,'profile');await put(profile,memoPath,{version:1,text:'preserve'});
  const path=join(root,'review.bogbackup');await writeFile(path,await sealBackup(document(),password));
  let restarted=0,notified=0;
  const service=new StoreBackupService({root:profile,protectedRoots:[profile],chooseExport:async()=>undefined,chooseImport:async()=>path,confirm:async()=>true,requestShutdown:()=>{},restart:()=>{restarted++;},notifyFailure:async()=>{notified++;}});
  const preview=await service.prepare({password});if(!preview.ok)throw Error('preview');
  expect((await service.restore({token:preview.data.token,moduleId:'memo'})).ok).toBe(true);
  const before=await readFile(join(profile,memoPath));await service.finish(false);
  expect((await readFile(join(profile,memoPath))).equals(before)).toBe(true);expect(restarted).toBe(1);expect(notified).toBe(1);expect(service.hasPending()).toBe(false);
 }));
 it('does not publish an encrypted output after the owner cancels before publication',()=>fixture(async root=>{
  const profile=join(root,'profile');await put(profile,memoPath,{version:1,text:'preserve'});
  const path=join(root,'cancelled.bogbackup');
  await expect(exportEncrypted(profile,path,password,[profile],()=>{throw Error('cancelled');})).rejects.toThrow();
  await expect(readFile(path)).rejects.toThrow();
 }));
 it('has no credential or Finance destinations in its immutable catalog',()=>{
  expect(BACKUP_MODULES).toHaveLength(10);expect(BACKUP_MODULES.map(m=>m.path).join(' ')).not.toMatch(/finance|vault|oauth|credential|token|google-calendar|bogunon-account|youtube-search|chromium/i);
 });
});
