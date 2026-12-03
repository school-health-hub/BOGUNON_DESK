import {createCipheriv,createDecipheriv,createHash,randomBytes,scrypt} from 'node:crypto';
import {lstat,readFile,realpath,open,unlink} from 'node:fs/promises';
import {dirname,join,relative,isAbsolute,parse,sep,basename} from 'node:path';
import {SettingsStore,validateSettings} from './settings.js';
import {validateEvents} from '../local-events.js';
import {validateLocalTasks} from '../local-tasks.js';
import {validateMemo} from './memo-ipc.js';
import {validatePurchaseSettings} from './purchase-settings.js';
import {validateInventoryDocument} from './inventory-store.js';
import {validateEducationVideoLibrary} from './education-video-library.js';
import {validateLibraryV2} from './finder-v2/validate.js';
import {validateSchoolDocument} from '../school-protocol.js';
import {validateAdminDocument} from '../admin-protocol.js';
import {randomUUID} from 'node:crypto';
type Validator=(value:unknown)=>unknown;
export const BACKUP_MODULES:ReadonlyArray<{id:string;label:string;path:string;validate:Validator;max:number}>=[
 {id:'events',label:'DESK 로컬 일정',path:'work-data/local-events/events.json',validate:validateEvents,max:2*1024*1024},
 {id:'tasks',label:'개인 할 일',path:'work-data/local-tasks/tasks.json',validate:validateLocalTasks,max:2*1024*1024},
 {id:'memo',label:'빠른 메모',path:'work-data/quick-memo/memo.json',validate:validateMemo,max:65536},
 {id:'layout',label:'위젯·Dock 화면 설정',path:'poc-settings/layout.json',validate:validateSettings,max:65536},
 {id:'purchase',label:'Purchase 템플릿·출력 설정',path:'work-data/purchase-settings/settings.json',validate:validatePurchaseSettings,max:128*1024},
 {id:'inventory',label:'개인 Inventory',path:'work-data/inventory/inventory.json',validate:validateInventoryDocument,max:2*1024*1024},
 {id:'finder-v1',label:'Finder V1 보관함·메모',path:'work-data/education-video/library.json',validate:validateEducationVideoLibrary,max:8*1024*1024},
 {id:'finder-v2',label:'Finder V2 보관함·확인 기록',path:'work-data/education-video/library-v2.json',validate:v=>validateLibraryV2(v),max:8*1024*1024},
 {id:'school',label:'학교 프로필',path:'work-data/school-profile/school.json',validate:validateSchoolDocument,max:16384},
 {id:'addresses',label:'학교 주소·행정 설정',path:'work-data/school-admin/admin.json',validate:validateAdminDocument,max:2*1024*1024},
];
const LIMIT=32*1024*1024,MAGIC=Buffer.from('BDSB01'),AAD=Buffer.from('BOGUNON-STORE-DATA-BACKUP-1');
const derive=(password:string,salt:Buffer)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,32,{N:32768,r:8,p:1,maxmem:64*1024*1024},(e,key)=>e?reject(e):resolve(key)));
export const digest=(value:Buffer|string)=>createHash('sha256').update(value).digest('hex');
export function passwordValid(value:unknown):value is string{return typeof value==='string'&&value.length>=12&&value.length<=256;}
export function exact(value:unknown,keys:string[]):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join(',')===[...keys].sort().join(',');}
export type BackupEntry={id:string;json:string;sha256:string};
export type BackupDocument={version:1;product:'BOGUNON-DESK-STORE';createdAt:string;entries:BackupEntry[]};
export function validateBackup(value:unknown):BackupDocument{
 if(!exact(value,['version','product','createdAt','entries'])||value.version!==1||value.product!=='BOGUNON-DESK-STORE'||typeof value.createdAt!=='string'||!Number.isFinite(Date.parse(value.createdAt))||!Array.isArray(value.entries)||value.entries.length<1||value.entries.length>BACKUP_MODULES.length)throw Error('BACKUP_FORMAT');
 const seen=new Set<string>();
 for(const row of value.entries){
  if(!exact(row,['id','json','sha256'])||typeof row.id!=='string'||seen.has(row.id)||typeof row.json!=='string'||typeof row.sha256!=='string')throw Error('BACKUP_ENTRY');
  const module=BACKUP_MODULES.find(m=>m.id===row.id);if(!module||Buffer.byteLength(row.json)>module.max||digest(row.json)!==row.sha256)throw Error('BACKUP_INTEGRITY');
  module.validate(JSON.parse(row.json));seen.add(row.id);
 }
 if(Buffer.byteLength(JSON.stringify(value))>LIMIT)throw Error('BACKUP_LIMIT');
 return value as unknown as BackupDocument;
}
export async function sealBackup(value:unknown,password:string):Promise<Buffer>{
 if(!passwordValid(password))throw Error('PASSWORD');
 const data=Buffer.from(JSON.stringify(validateBackup(value))),salt=randomBytes(16),iv=randomBytes(12),key=await derive(password,salt);
 try{const cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(AAD);return Buffer.concat([MAGIC,salt,iv,...encrypt(cipher,data)]);}
 finally{key.fill(0);data.fill(0);}
}
function encrypt(cipher:ReturnType<typeof createCipheriv>,data:Buffer):Buffer[]{const encrypted=Buffer.concat([cipher.update(data),cipher.final()]);return [(cipher as import('node:crypto').CipherGCM).getAuthTag(),encrypted];}
export async function unsealBackup(bytes:Buffer,password:string):Promise<BackupDocument>{
 if(!passwordValid(password)||bytes.length<51||bytes.length>LIMIT+50||!bytes.subarray(0,6).equals(MAGIC))throw Error('BACKUP_FORMAT');
 const key=await derive(password,bytes.subarray(6,22));let plain:Buffer|undefined;
 try{const d=createDecipheriv('aes-256-gcm',key,bytes.subarray(22,34));d.setAAD(AAD);d.setAuthTag(bytes.subarray(34,50));plain=Buffer.concat([d.update(bytes.subarray(50)),d.final()]);return validateBackup(JSON.parse(plain.toString('utf8')));}
 finally{key.fill(0);plain?.fill(0);}
}
export async function safePath(path:string,allowMissing=true){
 if(!isAbsolute(path)||path.startsWith('\\\\'))throw Error('UNSAFE_PATH');
 for(let p=path;p!==parse(p).root;p=dirname(p)){
  try{const s=await lstat(p);if(s.isSymbolicLink()||(p===path?!s.isFile()||s.nlink!==1:!s.isDirectory()))throw Error('UNSAFE_PATH');}
  catch(e){if(!allowMissing||(e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
 }
}
export async function checkedRead(path:string,max:number):Promise<Buffer|null>{
 await safePath(path);let before;
 try{before=await lstat(path);}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e;}
 if(before.size>max)throw Error('LIMIT');const bytes=await readFile(path),after=await lstat(path);
 if(before.size!==after.size||before.mtimeMs!==after.mtimeMs||before.ino!==after.ino||bytes.length!==after.size)throw Error('FILE_CHANGED');return bytes;
}
export async function collectBackup(root:string):Promise<BackupDocument>{
 const entries:BackupEntry[]=[];
 for(const module of BACKUP_MODULES){const bytes=await checkedRead(join(root,module.path),module.max);if(!bytes){if(await checkedRead(join(root,module.path.replace(/\.json$/,'.backup.json')),module.max))throw Error('RECOVERY_PENDING');continue;}const json=JSON.stringify(module.validate(JSON.parse(bytes.toString('utf8'))));entries.push({id:module.id,json,sha256:digest(json)});}
 return validateBackup({version:1,product:'BOGUNON-DESK-STORE',createdAt:new Date().toISOString(),entries});
}
export async function externalPath(path:string,protectedRoots:string[],mustExist:boolean){
 if(!isAbsolute(path)||!path.toLowerCase().endsWith('.bogbackup'))throw Error('BACKUP_EXTENSION');
 await safePath(path,!mustExist);
 const parent=await realpath(dirname(path));
 const canonical=join(parent,basename(path));
 // safePath already rejects junctions/symlinks; realpath may legitimately expand
 // Windows 8.3 names. Check both logical and canonical roots rather than rejecting aliases.
 for(const root of protectedRoots){const canonicalRoot=await realpath(root).catch(()=>root);for(const base of [root,canonicalRoot])for(const target of [path,canonical]){const rel=relative(base,target);if(!rel||!(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel)))throw Error('APP_DATA_DESTINATION');}}
 if(!mustExist){try{await lstat(path);throw Error('EXISTS');}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}}
}
export async function exportEncrypted(root:string,path:string,password:string,protectedRoots:string[],beforePublish:()=>void=()=>{}){
 await externalPath(path,protectedRoots,false);const doc=await collectBackup(root),bytes=await sealBackup(doc,password),temp=join(dirname(path),'.bogbackup-'+randomUUID()+'.tmp');
 try{const file=await open(temp,'wx',0o600);try{await file.writeFile(bytes);await file.sync();}finally{await file.close();}
  // link publishes without overwriting an existing destination; no cleartext temp.
  const {link}=await import('node:fs/promises');beforePublish();await link(temp,path);return doc.entries.length;
 }finally{bytes.fill(0);await unlink(temp).catch(()=>{});}
}
export async function restoreOne(root:string,entry:BackupEntry,expected:string|null,write?:(value:unknown)=>Promise<void>){
 const module=BACKUP_MODULES.find(m=>m.id===entry.id);if(!module||digest(entry.json)!==entry.sha256)throw Error('BACKUP_INTEGRITY');
 const value=module.validate(JSON.parse(entry.json)),target=join(root,module.path),current=await checkedRead(target,module.max);
 if((current?digest(current):null)!==expected)throw Error('CONFLICT');
 if(current)module.validate(JSON.parse(current.toString('utf8')));
 // Exactly one canonical document, via the same fsync + atomic replacement used by existing stores.
 if(write)await write(value);else await new SettingsStore(dirname(target),target.slice(dirname(target).length+1),module.validate,module.max).write(value);
}
