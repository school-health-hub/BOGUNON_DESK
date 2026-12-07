import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export function verifyBytes(bytes,integrity){
 const match=/^sha512-([A-Za-z0-9+/]+={0,2})$/.exec(integrity??'');
 if(!match||createHash('sha512').update(bytes).digest('base64')!==match[1])throw Error('sheetjs_integrity_mismatch');
 return true;
}
export async function verifyArchive(path,lockPath='package-lock.json'){
 const lock=JSON.parse(await readFile(lockPath,'utf8')),p=lock.packages['node_modules/xlsx'];
 if(p.version!=='0.20.3'||p.resolved!=='https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz')throw Error('sheetjs_lock_mismatch');
 const bytes=await readFile(path);verifyBytes(bytes,p.integrity);
 return {version:p.version,source:p.resolved,integrity:p.integrity,sha256:createHash('sha256').update(bytes).digest('hex')};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const archive=process.argv[2];if(!archive)throw Error('approved_official_archive_required');
 console.log(JSON.stringify(await verifyArchive(archive),null,2));
 if(process.argv[3]){const r=spawnSync('npm',['cache','add',archive,'--ignore-scripts','--cache',process.argv[3]],{stdio:'inherit',shell:false});if(r.status!==0)process.exit(r.status??1);}
}
