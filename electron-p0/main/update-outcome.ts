import {readFile,rename,stat} from 'node:fs/promises';
import {compareUpdateVersions} from './update-contract.js';

import type {UpdateOutcome} from '../update-protocol.js';

const recovery = new Set([
  'launch-failed','parent-timeout','parent-wait-failed','installer-open-failed',
  'installer-start-failed','installer-exit-failed','installer-observation-failed',
  'version-verification-failed','rejected-hash','restart-failed',
  'installer-timeout','duplicate-update',
]);
const pending = new Set(['armed','parent-wait','installer-open','installer-start','installer-running','version-verification']);

// Completion is tied to the actual running version. An interrupted receipt
// cannot establish either success or rollback.
export function updateOutcome(receipt:string, runningVersion:string):UpdateOutcome|undefined {
  if (receipt === 'installed:'+runningVersion) return 'completed';
  if (receipt.startsWith('installed:') || pending.has(receipt)) return 'uncertain';
  if (recovery.has(receipt)) return 'recovery';
  return undefined;
}

const installerLimit = 20 * 60_000; // same observation bound as the Windows helper

// Keep the last receipt for support, but never replay it as an active installation.
// A newer manual install supersedes an older receipt. A pending receipt is not
// proof of success, even if this version was installed by another route.
export async function consumeInstallResult(path:string, runningVersion:string):Promise<UpdateOutcome|undefined> {
  const raw=await readFile(path,'utf8').catch(()=>undefined);
  if(!raw)return;
  const receipt=raw.trim();
  const outcome=updateOutcome(receipt,runningVersion);
  if(!outcome)return;
  const detail=await readFile(path+'.diagnostics.txt','utf8').catch(()=>'');
  const field=(name:string)=>detail.split(/\r?\n/).find(line=>line.startsWith(name+'='))?.slice(name.length+1);
  const target=receipt.startsWith('installed:') ? receipt.slice('installed:'.length) : field('nextVersion');
  let result:UpdateOutcome|undefined=outcome;
  if(target){
    try{
      const comparison=compareUpdateVersions(runningVersion,target);
      if(comparison>0 || (comparison===0 && pending.has(receipt)))result=undefined;
      if(comparison<0 && receipt.startsWith('installed:'))result='recovery';
    }catch{/* Unrecognized legacy receipt: keep the conservative outcome. */}
  }
  if(pending.has(receipt)){
    const modified=(await stat(path).catch(()=>null))?.mtimeMs;
    const pid=Number(field('installerPid'));
    if(modified && Date.now()-modified<installerLimit && Number.isSafeInteger(pid) && pid>0){
      try{process.kill(pid,0);return;}catch{/* Installer has exited. */}
    }
  }
  // The helper may have advanced while the application was starting.
  if(await readFile(path,'utf8').catch(()=>undefined)!==raw)return;
  try{await rename(path,path+'.handled');}
  catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return;}
  return result;
}
