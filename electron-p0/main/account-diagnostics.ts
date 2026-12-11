import {lstat,mkdir,readFile,open,unlink} from 'node:fs/promises';
import {dirname,join,parse} from 'node:path';
import {randomUUID} from 'node:crypto';
import {replaceSettingsFile} from './settings.js';
import type {AccountDiagnosticEvent} from '../account-protocol.js';
const stages=new Set(['idle','browser','callback','exchange','storage','verification','school','ready','refresh','grant','membership']);
const codes=new Set(['NONE','LOGIN_CANCELLED','CALLBACK_REJECTED','CALLBACK_TIMEOUT','SESSION_EXCHANGE_FAILED','SESSION_MISSING','SESSION_VERIFY_FAILED','SESSION_EXPIRED','NETWORK_UNAVAILABLE','SECURE_STORAGE_FAILED','SCHOOL_QUERY_FAILED','SIGNED_IN','GRANT_FAILED','SCHOOL_ACCESS_DENIED','WORKSPACE_READY']);
export function safeAccountDiagnostic(value:unknown):AccountDiagnosticEvent{
 const v=value as AccountDiagnosticEvent;
 if(!v||Object.keys(v).sort().join()!=='at,callbackReceived,code,sessionStored,stage,verified'||!stages.has(v.stage)||!codes.has(v.code)||typeof v.at!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v.at)||!['callbackReceived','sessionStored','verified'].every(k=>typeof v[k as keyof AccountDiagnosticEvent]==='boolean'))throw Error('Unsafe account diagnostic');
 return {at:v.at,stage:v.stage,code:v.code,callbackReceived:v.callbackReceived,sessionStored:v.sessionStored,verified:v.verified};
}
export function accountDiagnosticWriter(root:string){
 const file=join(root,'diagnostics.json');
 return async(event:AccountDiagnosticEvent)=>{
  const safe=safeAccountDiagnostic(event);
  for(let p=root;p!==parse(p).root;p=dirname(p))try{const s=await lstat(p);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Unsafe diagnostic directory');}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
  let rows:AccountDiagnosticEvent[]=[];
  try{
   const stat=await lstat(file);if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size>16384)throw Error('Original diagnostic preserved');
   const old=JSON.parse(await readFile(file,'utf8'));if(old.version!==1||!Array.isArray(old.events)||old.events.length>24||Object.keys(old).sort().join()!=='events,version')throw Error('Original diagnostic preserved');
   rows=old.events.map(safeAccountDiagnostic);
  }catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
  await mkdir(root,{recursive:true,mode:0o700});const temp=join(root,randomUUID()+'.diagnostic.tmp');
  try{const handle=await open(temp,'wx',0o600);try{await handle.writeFile(JSON.stringify({version:1,events:[...rows,safe].slice(-24)}));await handle.sync();}finally{await handle.close();}await replaceSettingsFile(temp,file);}catch(error){await unlink(temp).catch(()=>{});throw error;}
 };
}
