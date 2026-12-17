import {mkdir,readFile} from 'node:fs/promises';
import {dirname,isAbsolute,join,parse,relative,resolve} from 'node:path';
import {forbiddenWindowsPath,rejectLinks} from './path-policy.js';

export type InternalDocuments = Readonly<{hwp:string;hwpx:string;markdown:string;official:string;newsletter:string;find:string;replace:string}>;
export function internalDocuments(value:unknown):InternalDocuments|undefined {
 if(!value || typeof value!=='object')return;
 const data=value as Record<string,unknown>;
 const keys=['find','hwp','hwpx','markdown','newsletter','official','replace'];
 if(Object.keys(data).sort().join()!==keys.join()||!keys.every(k=>typeof data[k]==='string'&&/^[a-f0-9]{64}$/.test(data[k])))return;
 return Object.freeze({...data}) as InternalDocuments;
}

export async function installedDocuments(appPath:string,userData:string,documents:string,isolated:boolean){
 const env=process.env;
 if(process.platform!=='win32'||isolated||env.PORTABLE_EXECUTABLE_FILE||env.PORTABLE_EXECUTABLE_DIR||
    env.DESK22_C1_DOCUMENT_ENGINE_ROOT||env.DESK22_C1_DOCUMENT_ENGINE||env.ELECTRON_P0_DEV_URL)return;
 const install=dirname(process.execPath);
 if(appPath!==join(install,'resources','app.asar')||process.resourcesPath!==join(install,'resources'))return;
 try{
  // Only the internal NSIS build supplies the approved content digests in ASAR.
  const policy=internalDocuments(JSON.parse(await readFile(join(appPath,'package.json'),'utf8')).internalDocumentDigests);
  if(!policy)return;
  const root=join(documents,'BOGUNON DESK RC');
  const paths=[root,userData,install];
  for(const path of paths){
   if(!isAbsolute(path)||forbiddenWindowsPath(path))return;
   for(const other of paths){
    if(other===path)continue;
    const rel=relative(path,other);
    if(!rel||(!isAbsolute(rel)&&rel.split(/[\\/]/)[0]!=='..'))return;
   }
   await rejectLinks(path,parse(path).root,path===root);
  }
  if(new Set(paths.map(p=>resolve(p).toLowerCase())).size!==3)return;
  await mkdir(root,{recursive:true,mode:0o700});
  await rejectLinks(root,parse(root).root,false);
  return {root,policy,resourcesRoot:join(process.resourcesPath,'document-engine')};
 }catch{return;}
}
