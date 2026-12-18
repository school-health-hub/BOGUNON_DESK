import {it,expect} from 'vitest';
import {mkdtemp,readFile,writeFile,rm,utimes} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {reconcileInstallResult} from '../main/update-outcome';

it('reconciles manual upgrades and repeated installs without consuming failures',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'install-history-'));
 try {
  const path=join(dir,'last-install-result.txt');
  const start=()=>reconcileInstallResult(path,'2.0.0-beta.27');
  expect(await start()).toBeUndefined();
  for(const n of [24,25,26,27]){
   const receipt='installed:2.0.0-beta.'+n;
   await writeFile(path,receipt);
   expect(await start()).toBe(n===27?'completed':undefined);
   expect(await start()).toBeUndefined();
   expect(await readFile(path,'utf8')).toBe(receipt);
  }
  await writeFile(path,'installed:2.0.0-beta.27');
  await utimes(path,1000,1000);
  expect(await start()).toBe('completed');
  for(const receipt of ['installed:2.0.0-beta.28','installed:bad','installer-running','installer-exit-failed']){
   await writeFile(path,receipt);
   for(let i=0;i<2;i++)expect(await start()).toBe(receipt.endsWith('failed')?'recovery':'uncertain');
  }
 } finally {await rm(dir,{recursive:true,force:true});}
});
