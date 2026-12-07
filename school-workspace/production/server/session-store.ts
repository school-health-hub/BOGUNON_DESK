import {mkdir,readFile,writeFile,rename,rm,lstat,readdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {AsyncLocalStorage} from 'node:async_hooks';
import type {WebSessionStore,WebSessionRecord} from '../../auth/web/session-store.js';
/** One persistent, private POSIX volume. Cross-process lock; crashed locks fail CLOSED, never stolen. */
export class EncryptedFileSessionStore implements WebSessionStore {
  readonly testOnly=false;
  private held=new AsyncLocalStorage<string>();
  private constructor(private directory:string,private key:Buffer){}
  static async open(directory:string,keyHex:string){
    if(resolve(directory)!==directory || !/^[a-f0-9]{64}$/.test(keyHex))throw Error('invalid_session_store');
    await mkdir(directory,{recursive:true,mode:0o700});
    const stat=await lstat(directory);
    if(!stat.isDirectory()||stat.isSymbolicLink()||(stat.mode&0o077)!==0)throw Error('session_directory_not_private');
    return new EncryptedFileSessionStore(directory,Buffer.from(keyHex,'hex'));
  }
  private path(k:string){if(!/^[a-f0-9]{64}$/.test(k))throw Error('invalid_session_key');return join(this.directory,k+'.json');}
  private encrypt(k:string,r:WebSessionRecord){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',this.key,iv);cipher.setAAD(Buffer.from(k));
    const data=Buffer.concat([cipher.update(JSON.stringify(r),'utf8'),cipher.final()]);return JSON.stringify({v:1,iv:iv.toString('hex'),tag:cipher.getAuthTag().toString('hex'),data:data.toString('base64')});}
  async get(k:string):Promise<WebSessionRecord|null>{
    try{const file=this.path(k),s=await lstat(file);if(s.isSymbolicLink()||!s.isFile()||s.size>65536||(s.mode&0o077)!==0)throw Error();
      const x=JSON.parse(await readFile(file,'utf8'));if(x.v!==1)throw Error();
      const cipher=createDecipheriv('aes-256-gcm',this.key,Buffer.from(x.iv,'hex'));cipher.setAAD(Buffer.from(k));cipher.setAuthTag(Buffer.from(x.tag,'hex'));
      const r=JSON.parse(Buffer.concat([cipher.update(Buffer.from(x.data,'base64')),cipher.final()]).toString());
      if(!Number.isSafeInteger(r.revision)||!r.secret||typeof r.csrf!=='string'||!Number.isFinite(r.hardExpiresAt))throw Error();return r;
    }catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw Error('session_restore_failed');}
  }
  async create(k:string,r:WebSessionRecord){await writeFile(this.path(k),this.encrypt(k,r),{flag:'wx',mode:0o600});}
  async compareAndSwap(k:string,revision:number,next:WebSessionRecord){
    if(this.held.getStore()!==k)throw Error('session_lock_required');
    const old=await this.get(k);if(!old||old.revision!==revision)return false;
    if(next.revision!==revision+1)throw Error('invalid_session_revision');
    const tmp=this.path(k)+'.'+randomBytes(12).toString('hex');
    try{await writeFile(tmp,this.encrypt(k,next),{flag:'wx',mode:0o600});await rename(tmp,this.path(k));}finally{await rm(tmp,{force:true});}return true;
  }
  async revoke(k:string){const work=()=>rm(this.path(k),{force:true});if(this.held.getStore()===k)await work();else await this.withLock(k,work);}
  async pruneExpired(now=Date.now()){
    let removed=0;
    for(const name of await readdir(this.directory)){
      if(!/^[a-f0-9]{64}\.json$/.test(name))continue;
      const k=name.slice(0,-5);
      try{await this.withLock(k,async()=>{const r=await this.get(k);if(r&&r.hardExpiresAt<=now){await this.revoke(k);removed++;}});}catch{/* Corrupt/stale-lock files require operator review; never steal a lock. */}
    }
    return removed;
  }
  async withLock<T>(k:string,work:()=>Promise<T>):Promise<T>{
    if(this.held.getStore()===k)return work();const lock=this.path(k)+'.lock',deadline=Date.now()+5000;
    for(;;){try{await mkdir(lock,{mode:0o700});break;}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST'||Date.now()>deadline)throw Error('session_lock_unavailable');await new Promise(r=>setTimeout(r,10));}}
    try{return await this.held.run(k,work);}finally{await rm(lock,{recursive:true,force:true});}
  }
}
