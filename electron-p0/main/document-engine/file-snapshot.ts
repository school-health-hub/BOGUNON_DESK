import {createHash} from 'node:crypto';
import {constants, type BigIntStats} from 'node:fs';
import {lstat,open} from 'node:fs/promises';

export type DirectoryIdentity=Pick<BigIntStats,'dev'|'ino'>;
type Metadata=DirectoryIdentity & Pick<BigIntStats,'size'|'mtimeNs'|'ctimeNs'>;
export type FileIdentity=Metadata & {sha256:string};
export const sameNode=(a:DirectoryIdentity,b:DirectoryIdentity)=>a.dev===b.dev&&a.ino===b.ino;
const stable=(a:Metadata,b:Metadata)=>sameNode(a,b)&&a.size===b.size&&a.mtimeNs===b.mtimeNs&&a.ctimeNs===b.ctimeNs;

// Carry Main's authority with this request only. No renderer fields or reusable path cache.
type Approval={input?:FileIdentity|undefined;parent?:DirectoryIdentity|undefined};
const approvals=new WeakMap<object,Approval>();
export function approved<T extends object>(request:T,authority:Approval){
 approvals.set(request,authority);
 return request;
}
export function approval(request:unknown){
 return typeof request==='object'&&request?approvals.get(request):undefined;
}

export async function snapshotFile(path:string,limit:number,expected?:FileIdentity){
 const before=await lstat(path,{bigint:true});
 if(!before.isFile())throw Error('PATH_FORBIDDEN');
 if(expected&&!stable(expected,before))throw Error('GRANT_CHANGED');
 const handle=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
 try{
  const first=await handle.stat({bigint:true});
  if(!first.isFile()||!stable(before,first))throw Error('GRANT_CHANGED');
  if(first.size>BigInt(limit))throw Error('FILE_TOO_LARGE');
  const bytes=Buffer.alloc(Number(first.size));
  for(let offset=0;offset<bytes.length;){
   const {bytesRead}=await handle.read(bytes,offset,bytes.length-offset,offset);
   if(!bytesRead)throw Error('GRANT_CHANGED');
   offset+=bytesRead;
  }
  const after=await handle.stat({bigint:true}),named=await lstat(path,{bigint:true});
  if(!stable(first,after)||!named.isFile()||!stable(after,named))throw Error('GRANT_CHANGED');
  const sha256=createHash('sha256').update(bytes).digest('hex');
  if(expected&&expected.sha256!==sha256)throw Error('GRANT_CHANGED');
  const {dev,ino,size,mtimeNs,ctimeNs}=after;
  return {bytes,identity:{dev,ino,size,mtimeNs,ctimeNs,sha256}};
 }finally{await handle.close();}
}
