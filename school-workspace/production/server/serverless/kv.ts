import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
export type Namespace='flow'|'session';
export interface StoredRow {revision:number;expiresAt:number;ciphertext:string|null;revoked:boolean}
export interface LockedRecord {row:StoredRow|null;cas(expected:number,next:Omit<StoredRow,'revision'>):Promise<boolean>}
export interface RecordDatabase {locked<T>(namespace:Namespace,key:string,work:(record:LockedRecord)=>Promise<T>):Promise<T>}
export const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
export class RecordCipher {
 private key:Buffer;
 constructor(key:string){if(!/^[a-f0-9]{64}$/.test(key))throw Error('bff_key_required');this.key=Buffer.from(key,'hex');}
 seal(namespace:Namespace,key:string,value:unknown){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',this.key,iv);c.setAAD(Buffer.from(namespace+':'+key));const data=Buffer.concat([c.update(JSON.stringify(value),'utf8'),c.final()]);return JSON.stringify({v:1,iv:iv.toString('hex'),tag:c.getAuthTag().toString('hex'),data:data.toString('base64')});}
 open<T>(namespace:Namespace,key:string,raw:string):T{try{const x=JSON.parse(raw);if(x.v!==1)throw Error();const c=createDecipheriv('aes-256-gcm',this.key,Buffer.from(x.iv,'hex'));c.setAAD(Buffer.from(namespace+':'+key));c.setAuthTag(Buffer.from(x.tag,'hex'));return JSON.parse(Buffer.concat([c.update(Buffer.from(x.data,'base64')),c.final()]).toString());}catch{throw Error('bff_ciphertext_invalid');}}
}
