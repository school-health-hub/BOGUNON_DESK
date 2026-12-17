import {mkdtemp,writeFile,readFile,rm,utimes} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach,beforeEach,expect,it} from 'vitest';
import {consumeInstallResult} from '../main/update-outcome';

let root:string,path:string;
const version='2.0.0-beta.27', old='2.0.0-beta.26';
beforeEach(async()=>{root=await mkdtemp(join(tmpdir(),'update-result-'));path=join(root,'last-install-result.txt');});
afterEach(async()=>{await rm(root,{recursive:true,force:true});});
it.each([
  ['installed:'+old,old,undefined],
  ['installed:'+version,version,'completed'],
  ['installed:2.0.0-beta.28','2.0.0-beta.28','recovery'],
  ['installer-running',version,undefined],
  ['parent-wait',old,undefined],
  ['installer-running','2.0.0-beta.28','uncertain'],
  ['installer-exit-failed','2.0.0-beta.28','recovery'],
  ['rejected-hash',version,'recovery'],
  ['restart-failed',version,'recovery'],
  ['version-verification-failed',old,undefined],
] as const)('reconciles %s targeting %s once',async(state,target,result)=>{
  await writeFile(path,state+'\r\n');
  await writeFile(path+'.diagnostics.txt','nextVersion='+target+'\r\n');
  expect(await consumeInstallResult(path,version)).toBe(result);
  expect(await readFile(path+'.handled','utf8')).toBe(state+'\r\n');
  expect(await consumeInstallResult(path,version)).toBeUndefined();
});
it('leaves live handoff alone but bounds a stale PID and permits the next installation',async()=>{
  await writeFile(path,'installer-running');
  await writeFile(path+'.diagnostics.txt','installerPid='+process.pid);
  expect(await consumeInstallResult(path,version)).toBeUndefined();
  expect(await readFile(path,'utf8')).toBe('installer-running');
  await utimes(path,0,0);
  expect(await consumeInstallResult(path,version)).toBe('uncertain');
  await writeFile(path,'installed:'+version);
  expect(await consumeInstallResult(path,version)).toBe('completed');
});
