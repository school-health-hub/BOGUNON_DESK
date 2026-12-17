import {snapshotFile} from './file-snapshot.js';
import {createHash} from 'node:crypto';
import {lstat,readdir} from 'node:fs/promises';
import {dirname,join,parse,relative,resolve,sep} from 'node:path';

export const DOCUMENT_ENGINE_VERSION='0.14.2';
export const DOCUMENT_ENGINE_SOURCE='bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91';
export const DOCUMENT_ENGINE_MANIFEST_SHA256='db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5';
export type EngineManifest=Readonly<{schema:1;engine:'ieumoffice-document-engine';version:typeof DOCUMENT_ENGINE_VERSION;sourceSha:typeof DOCUMENT_ENGINE_SOURCE;asset:Readonly<{id:number;name:string;size:number;createdAt:string;updatedAt:string;sha256:string}>;files:readonly Readonly<{path:string;bytes:number;sha256:string;license?:string}>[]}>;
const hash=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
const required=['cli/genoffice.cjs','wasm/pdfium.wasm','wasm/rhwp_bg.wasm','wasm/hwp5_bg.wasm','licenses/LICENSE.txt','licenses/NOTICE.txt','licenses/LICENSE-UNICODE.txt','licenses/THIRD-PARTY-NOTICES.txt'] as const;
const safeRelative=(path:string)=>!!path&&!path.includes('\\')&&!path.startsWith('/')&&!path.split('/').some(part=>!part||part==='.'||part==='..'||part.includes(':'));
const walk=async(root:string,base=root):Promise<string[]>=>{const result:string[]=[];for(const entry of await readdir(root,{withFileTypes:true})){const path=join(root,entry.name);if(entry.isSymbolicLink())throw Error('ENGINE_CORRUPT');if(entry.isDirectory())result.push(...await walk(path,base));else if(entry.isFile())result.push(relative(base,path).split(sep).join('/'));else throw Error('ENGINE_CORRUPT');}return result;};
const rejectLinkedAncestors=async(path:string)=>{let current=resolve(path);while(true){const info=await lstat(current).catch(()=>null);if(!info)throw Error('ENGINE_MISSING');if(info.isSymbolicLink())throw Error('ENGINE_CORRUPT');if(current===parse(current).root)return;current=dirname(current);}};

export async function verifyDocumentEngine(root:string):Promise<{manifest:EngineManifest;bytes:number;fileCount:number}> {
 const base=resolve(root),manifestPath=join(base,'manifest.json');await rejectLinkedAncestors(base);
 const info=await lstat(manifestPath).catch(()=>null);if(!info?.isFile()||info.isSymbolicLink())throw Error('ENGINE_MISSING');
 const manifestBytes=(await snapshotFile(manifestPath,1024*1024).catch(()=>{throw Error("ENGINE_CORRUPT");})).bytes;if(hash(manifestBytes)!==DOCUMENT_ENGINE_MANIFEST_SHA256)throw Error('ENGINE_CORRUPT');let value:unknown;try{value=JSON.parse(manifestBytes.toString('utf8'));}catch{throw Error('ENGINE_CORRUPT');}
 const manifest=value as EngineManifest;
 if(!manifest||manifest.schema!==1||manifest.engine!=='ieumoffice-document-engine'||manifest.version!==DOCUMENT_ENGINE_VERSION||manifest.sourceSha!==DOCUMENT_ENGINE_SOURCE||manifest.asset?.id!==879654545||manifest.asset.name!=='IeumOffice-Setup-0.14.2.exe'||manifest.asset.size!==292485126||manifest.asset.sha256!=='f5a19210d58f76b46543219b8f9fdc2943957b79ecd4998a829a297fd6e5a487'||!Array.isArray(manifest.files)||!manifest.files.length)throw Error('ENGINE_CORRUPT');
 const seen=new Set<string>();let bytes=0;
 for(const file of manifest.files){
  if(!file||!safeRelative(file.path)||seen.has(file.path)||!Number.isSafeInteger(file.bytes)||file.bytes<0||!/^[a-f0-9]{64}$/.test(file.sha256)||file.path.endsWith('.node')||/(^|\/)(electron|node)(\.exe)?$/i.test(file.path))throw Error('ENGINE_CORRUPT');seen.add(file.path);
  const path=resolve(base,...file.path.split('/'));if(relative(base,path).startsWith('..'+sep))throw Error('ENGINE_CORRUPT');
  await rejectLinkedAncestors(dirname(path));
  const stat=await lstat(path).catch(()=>null);if(!stat?.isFile()||stat.isSymbolicLink()||stat.size!==file.bytes)throw Error('ENGINE_CORRUPT');
  const content=await snapshotFile(path,file.bytes).catch(()=>{throw Error('ENGINE_CORRUPT');});
  if(content.identity.sha256!==file.sha256)throw Error('ENGINE_CORRUPT');bytes+=file.bytes;
 }
 if(required.some(path=>!seen.has(path)))throw Error('ENGINE_CORRUPT');
 const actual=(await walk(base)).filter(path=>!['manifest.json','package-contract.json'].includes(path));if(actual.length!==seen.size||actual.some(path=>!seen.has(path)))throw Error('ENGINE_CORRUPT');
 return {manifest,bytes,fileCount:seen.size};
}
