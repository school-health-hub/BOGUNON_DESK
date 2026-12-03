import {join} from 'node:path';
import {BACKUP_MODULES,checkedRead,digest,exact,exportEncrypted,externalPath,passwordValid,restoreOne,unsealBackup,type BackupEntry} from './store-backup.js';
import type {BackupPreview,BackupResult} from '../store-backup-protocol.js';
import {randomUUID} from 'node:crypto';
type Ports={root:string;protectedRoots:string[];chooseExport():Promise<string|undefined>;chooseImport():Promise<string|undefined>;confirm(label:string):Promise<boolean>;requestShutdown():void;restart():void;notifyFailure():Promise<void>};
export class StoreBackupService{
 private generation=0;private busy=false;private review:{token:string;expires:number;entries:BackupEntry[];hashes:Map<string,string|null>}|null=null;
 private pending:{entry:BackupEntry;expected:string|null}|null=null;private message='암호화 백업은 선택한 모듈의 문서를 보존합니다.';
 constructor(private ports:Ports){}
 cancel(){this.generation++;this.review=null;return {ok:true as const,data:null};}
 status(){return {ok:true as const,data:{message:this.message}};}
 private async run<T>(action:(epoch:number)=>Promise<T>):Promise<BackupResult<T>>{
  if(this.busy||this.pending)return {ok:false,message:'백업·복원 작업이 진행 중입니다.'};
  this.busy=true;const epoch=++this.generation;
  try{return {ok:true,data:await action(epoch)};}catch{return {ok:false,message:'암호·파일 형식·무결성 또는 저장 위치를 확인해 주세요. 기존 데이터는 변경하지 않았습니다.'};}finally{this.busy=false;}
 }
 private current(epoch:number){if(epoch!==this.generation)throw Error('CANCELLED');}
 exportBackup(input:unknown){return this.run(async epoch=>{
  if(!exact(input,['password'])||!passwordValid(input.password))throw Error('PASSWORD');
  const path=await this.ports.chooseExport();this.current(epoch);if(!path)throw Error('CANCELLED');
  const count=await exportEncrypted(this.ports.root,path,input.password,this.ports.protectedRoots,()=>this.current(epoch));return {modules:count};
 });}
 prepare(input:unknown){return this.run(async epoch=>{
  this.review=null;
  if(!exact(input,['password'])||!passwordValid(input.password))throw Error('PASSWORD');
  const path=await this.ports.chooseImport();this.current(epoch);if(!path)throw Error('CANCELLED');
  await externalPath(path,this.ports.protectedRoots,true);
  const bytes=await checkedRead(path,32*1024*1024+50);if(!bytes)throw Error('MISSING');
  const doc=await unsealBackup(bytes,input.password);this.current(epoch);
  const hashes=new Map<string,string|null>();
  for(const entry of doc.entries){const module=BACKUP_MODULES.find(m=>m.id===entry.id)!;const current=await checkedRead(join(this.ports.root,module.path),module.max);if(current)module.validate(JSON.parse(current.toString('utf8')));hashes.set(entry.id,current?digest(current):null);}
  this.current(epoch);const token=randomUUID();this.review={token,expires:Date.now()+5*60000,entries:doc.entries,hashes};
  const result:BackupPreview={token,createdAt:doc.createdAt,modules:doc.entries.map(entry=>({id:entry.id,label:BACKUP_MODULES.find(m=>m.id===entry.id)!.label,bytes:Buffer.byteLength(entry.json)}))};
  return result;
 });}
 restore(input:unknown){return this.run(async epoch=>{
  const review=this.review;
  if(!exact(input,['token','moduleId'])||typeof input.token!=='string'||typeof input.moduleId!=='string'||!review||input.token!==review.token||Date.now()>review.expires)throw Error('STALE_REVIEW');
  const entry=review.entries.find(e=>e.id===input.moduleId);if(!entry)throw Error('MODULE');
  const label=BACKUP_MODULES.find(m=>m.id===entry.id)!.label;
  if(!await this.ports.confirm(label))throw Error('CANCELLED');this.current(epoch);
  if(this.review!==review||Date.now()>review.expires)throw Error('STALE_REVIEW');
  this.pending={entry,expected:review.hashes.get(entry.id)??null};this.review=null;
  setTimeout(()=>this.ports.requestShutdown(),150);
  return {restarting:true as const};
 });}
 hasPending(){return this.pending!==null;}
 async finish(flushOk:boolean){
  const pending=this.pending;if(!pending)return;
  this.pending=null;
  try{if(!flushOk)throw Error('FLUSH_FAILED');await restoreOne(this.ports.root,pending.entry,pending.expected);this.message='선택한 모듈 복원을 완료했습니다.';}
  catch{this.message='복원을 완료하지 못했습니다. 기존 데이터를 유지합니다.';await this.ports.notifyFailure().catch(()=>{});}
  this.ports.restart();
 }
}
