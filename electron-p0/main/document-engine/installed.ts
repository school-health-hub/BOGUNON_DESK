import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {snapshotFile} from './file-snapshot.js';
import {dirname,isAbsolute,join,parse,relative,resolve} from 'node:path';
import {forbiddenWindowsPath,rejectLinks} from './path-policy.js';

type Protection=Pick<typeof import('electron').safeStorage,'isEncryptionAvailable'|'encryptString'|'decryptString'>;
type Approve=(name:string,preview:string,read?:boolean)=>Promise<boolean>;
export type InternalDocuments=Readonly<{
 approve:Approve;
 accepts:(ext:string,hash:string)=>Promise<boolean>;
 record:(hash:string)=>Promise<void>;
}>;

// No remote resources, raw HTML, controls, hidden direction changes or common identifiers.
// This is an additional filter, not a substitute for the native non-sensitive review.
export function localDraft(text:string){
 const normalized=text.normalize('NFKC');
 return Buffer.byteLength(text)<=128*1024 &&
 !/[\p{Cf}\u0000-\u0008\u000b-\u001f\u007f-\u009f<>\\@]/u.test(normalized.replace(/\r\n/g,'\n')) &&
 !/(?:!\s*\[|\]\s*\(|\]\s*\[|\]\s*:|[a-z][\w+.-]*:\/{1,2}|file:|data:|blob:|\/\/|\d{6}[ -]?[1-8]\d{6}|01[016789][ .-]?\d{3,4}[ .-]?\d{4}|(?:\d[ -]?){13,}|주민등록번호|진단명|환자명|학생명|계좌번호|비밀번호)/iu.test(normalized);
}

export function internalDocuments(value:unknown,profile:string,vault:Protection,approve:Approve):InternalDocuments|undefined {
 if(!value||typeof value!=='object'||!vault.isEncryptionAvailable())return;
 const pins=value as Record<string,unknown>;
 if(Object.keys(pins).sort().join()!=='hwp,hwpx,mode'||pins.mode!=='reviewed-local-v1'||
    ![pins.hwp,pins.hwpx].every(h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)))return;
 const directory=join(profile,'work-data','document-provenance-v1');
 const proof=(hash:string)=>JSON.stringify(['desk-hwpx-v1',profile,hash]);
 const file=(hash:string)=>join(directory,createHash('sha256').update(proof(hash)).digest('hex')+'.bin');
 async function known(hash:string){
  try{
   const path=file(hash);
   await rejectLinks(path,parse(path).root,false);
   const {bytes}=await snapshotFile(path,16384);
   return vault.decryptString(bytes)===proof(hash);
  }catch{return false;}
 }
 return {
  approve,
  async accepts(ext,hash){
   return ext==='.hwp'?hash===pins.hwp:ext==='.hwpx'&&(hash===pins.hwpx||await known(hash));
  },
  async record(hash){
   if(await known(hash))return;
   await rejectLinks(directory,parse(directory).root,false,true);
   await mkdir(directory,{recursive:true,mode:0o700});
   await rejectLinks(directory,parse(directory).root,false);
   await writeFile(file(hash),vault.encryptString(proof(hash)),{flag:'wx',mode:0o600});
   if(!await known(hash))throw Error('ENGINE_UNAVAILABLE');
  }
 };
}

export async function installedDocuments(appPath:string,userData:string,documents:string,isolated:boolean,vault:Protection,approve:Approve){
 const env=process.env;
 if(process.platform!=='win32'||isolated||env.PORTABLE_EXECUTABLE_FILE||env.PORTABLE_EXECUTABLE_DIR||
    env.DESK22_C1_DOCUMENT_ENGINE_ROOT||env.DESK22_C1_DOCUMENT_ENGINE||env.ELECTRON_P0_DEV_URL)return;
 const install=dirname(process.execPath);
 if(appPath!==join(install,'resources','app.asar')||process.resourcesPath!==join(install,'resources'))return;
 try{
  // Only the internal NSIS build supplies the approved content digests in ASAR.
  const policy=internalDocuments(JSON.parse(await readFile(join(appPath,'package.json'),'utf8')).internalDocumentDigests,userData,vault,approve);
  if(!policy)return;
  const root=join(documents,'BOGUNON DESK RC');
  if(parse(documents).root===resolve(documents)||parse(documents).root.toLowerCase()!==parse(userData).root.toLowerCase())return;
  const paths=[documents,userData,install];
  for(const path of paths){
   if(!isAbsolute(path)||forbiddenWindowsPath(path))return;
   for(const other of paths){
    if(other===path)continue;
    const rel=relative(path,other);
    if(!rel||(!isAbsolute(rel)&&rel.split(/[\\/]/)[0]!=='..'))return;
   }
   await rejectLinks(path,parse(path).root,path===documents);
  }
  if(new Set(paths.map(p=>resolve(p).toLowerCase())).size!==3)return;
  await rejectLinks(root,parse(root).root,false,true);
  await mkdir(root,{recursive:true,mode:0o700});
  await rejectLinks(root,parse(root).root,false);
  return {root,documents,policy,resourcesRoot:join(process.resourcesPath,'document-engine')};
 }catch{return;}
}
