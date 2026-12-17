import {randomUUID} from 'node:crypto';
import {lstat,realpath,stat} from 'node:fs/promises';
import {basename,dirname,extname,isAbsolute,parse,resolve,win32} from 'node:path';
import type {ProductDocumentConsumer,ProductDocumentGrantInfo,ProductDocumentInputOperation,ProductDocumentOutputOperation} from '../../product-document-protocol.js';

import {snapshotFile,type FileIdentity,type DirectoryIdentity} from './file-snapshot.js';
import {DocumentPathPolicy,forbiddenWindowsPath,rejectLinks} from './path-policy.js';
export type DocumentOwner=object;
type Grant=Readonly<{id:string;owner:DocumentOwner;consumer:ProductDocumentConsumer;operation:ProductDocumentInputOperation|ProductDocumentOutputOperation;path:string;name:string;format:'hwp'|'hwpx';expiresAt:number;input?:FileIdentity;parent?:DirectoryIdentity}>;
const MAX_INPUT_BYTES=25*1024*1024;
const key=(path:string)=>process.platform==='win32'?path.toLowerCase():path;

async function canonical(path:string){
 if(!isAbsolute(path)||path.includes('\0')||forbiddenWindowsPath(path)||win32.basename(path).includes(':'))throw Error('PATH_FORBIDDEN');
 const absolute=resolve(path);await rejectLinks(absolute,parse(absolute).root,false);const actual=await realpath(absolute);if(key(actual)!==key(absolute))throw Error('PATH_FORBIDDEN');return actual;
}
const fileIdentity=async(path:string)=>(await snapshotFile(path,MAX_INPUT_BYTES)).identity;
const sameDirectory=(a:DirectoryIdentity,b:DirectoryIdentity)=>a.dev===b.dev&&a.ino===b.ino;

/** Main-owned, one-shot file authority. It stores paths only in memory and never logs them. */
export class DocumentGrantStore{
 private readonly grants=new Map<string,Grant>();private disposed=false;
 constructor(private readonly ttlMs=60_000,private readonly now=()=>Date.now(),private readonly policy?:DocumentPathPolicy){}
 private prune(){const now=this.now();for(const [id,grant] of this.grants)if(grant.expiresAt<=now)this.grants.delete(id);}
 private info(grant:Grant):ProductDocumentGrantInfo{return {grantId:grant.id,name:grant.name,format:grant.format,operation:grant.operation,expiresAt:grant.expiresAt};}
 async issueInput(owner:DocumentOwner,path:string,consumer:ProductDocumentConsumer,operation:ProductDocumentInputOperation){
  if(this.disposed)throw Error('ENGINE_UNAVAILABLE');this.prune();if(this.policy)await (await this.policy.ready()).input(path);const actual=await canonical(path),extension=extname(actual).toLowerCase();
  if(operation==='read-document'?!['.hwp','.hwpx'].includes(extension):extension!=='.hwpx')throw Error('INPUT_INVALID');
  const id=randomUUID(),grant:Grant={id,owner,consumer,operation,path:actual,name:basename(actual),format:extension==='.hwp'?'hwp':'hwpx',expiresAt:this.now()+this.ttlMs,input:await fileIdentity(actual)};this.grants.set(id,grant);return this.info(grant);
 }
 async issueOutput(owner:DocumentOwner,path:string,consumer:ProductDocumentConsumer,operation:ProductDocumentOutputOperation){
  if(this.disposed)throw Error('ENGINE_UNAVAILABLE');this.prune();if(extname(path).toLowerCase()!=='.hwpx')throw Error('INPUT_INVALID');
  if(forbiddenWindowsPath(path))throw Error("PATH_FORBIDDEN");
  if(this.policy){
   try{await (await this.policy.ready()).output(path);}
   catch(error){if(error instanceof Error&&error.message==='output exists')throw Error('OUTPUT_EXISTS');throw error;}
  }
  const parent=await canonical(dirname(path)),target=resolve(parent,basename(path));if(key(target)!==key(resolve(path)))throw Error('PATH_FORBIDDEN');
  await lstat(target).then(()=>{throw Error('OUTPUT_EXISTS');},error=>{if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;});
  const info=await stat(parent,{bigint:true});if(!info.isDirectory())throw Error('PATH_FORBIDDEN');const id=randomUUID(),grant:Grant={id,owner,consumer,operation,path:target,name:basename(target),format:'hwpx',expiresAt:this.now()+this.ttlMs,parent:{dev:info.dev,ino:info.ino}};this.grants.set(id,grant);return this.info(grant);
 }
 async consume(owner:DocumentOwner,id:string,consumer:ProductDocumentConsumer,operation:ProductDocumentInputOperation|ProductDocumentOutputOperation){
  this.prune();const grant=this.grants.get(id);if(!grant)throw Error('GRANT_NOT_FOUND');this.grants.delete(id);
  if(grant.owner!==owner||grant.consumer!==consumer||grant.operation!==operation||grant.expiresAt<=this.now())throw Error('GRANT_FORBIDDEN');
  if(grant.input){const actual=await canonical(grant.path);await snapshotFile(actual,MAX_INPUT_BYTES,grant.input);}
  else{const parent=await canonical(dirname(grant.path)),info=await stat(parent,{bigint:true});if(!grant.parent||!sameDirectory(grant.parent,{dev:info.dev,ino:info.ino}))throw Error('GRANT_CHANGED');await lstat(grant.path).then(()=>{throw Error('OUTPUT_EXISTS');},error=>{if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;});}
  return {input:grant.input,parent:grant.parent,path:grant.path,name:grant.name,format:grant.format};
 }
 revokeOwner(owner:DocumentOwner){for(const [id,grant] of this.grants)if(grant.owner===owner)this.grants.delete(id);}
 dispose(){this.disposed=true;this.grants.clear();}
 get count(){this.prune();return this.grants.size;}
}

export class DocumentOwnerRegistry{
 private readonly senders=new WeakMap<object,WeakMap<object,DocumentOwner>>();private readonly owned=new WeakMap<object,Set<DocumentOwner>>();
 owner(sender:object,frame:object){let frames=this.senders.get(sender);if(!frames){frames=new WeakMap();this.senders.set(sender,frames);}let owner=frames.get(frame);if(!owner){owner=Object.freeze({});frames.set(frame,owner);let values=this.owned.get(sender);if(!values){values=new Set();this.owned.set(sender,values);}values.add(owner);}return owner;}
 revokeSender(sender:object,cleanup:(owner:DocumentOwner)=>void){const values=this.owned.get(sender);if(values)for(const owner of values)cleanup(owner);this.owned.delete(sender);this.senders.delete(sender);}
}
