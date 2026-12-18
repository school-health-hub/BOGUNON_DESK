import {open,readFile,writeFile,rename} from 'node:fs/promises';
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
  if (receipt.startsWith('installed:')) {
    try {
      const order=compareUpdateVersions(receipt.slice('installed:'.length),runningVersion);
      return order<0 ? undefined : order===0 ? 'completed' : 'uncertain';
    } catch { return 'uncertain'; }
  }
  if (pending.has(receipt)) return 'uncertain';
  if (recovery.has(receipt)) return 'recovery';
  return undefined;
}

// A manual installation leaves the helper's receipt untouched. Keep the
// original evidence and acknowledge only this particular successful write.
export async function reconcileInstallResult(path:string,runningVersion:string):Promise<UpdateOutcome|undefined>{
  const file=await open(path,'r').catch(()=>undefined);
  if(!file)return undefined;
  try {
    const info=await file.stat({bigint:true});
    const receipt=(await file.readFile('utf8')).trim();
    const outcome=updateOutcome(receipt,runningVersion);
    if(outcome!=='completed' && !(receipt.startsWith('installed:') && !outcome))return outcome;
    const key=JSON.stringify([receipt,String(info.ino),String(info.birthtimeNs),String(info.mtimeNs)]);
    const marker=path+'.resolved';
    if(await readFile(marker,'utf8').catch(()=>'')===key)return undefined;
    const temp=marker+'.'+process.pid+'.tmp';
    await writeFile(temp,key).then(()=>rename(temp,marker)).catch(()=>{});
    return outcome;
  } finally {await file.close();}
}
