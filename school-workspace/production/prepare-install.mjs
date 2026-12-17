/** Offline packaging only. Never opens a DB connection or executes SQL. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
const root=resolve(import.meta.dirname,'../..');
const lock=JSON.parse(await readFile(resolve(import.meta.dirname,'install-lock.json'),'utf8'));
const out=process.argv[2];if(!out)throw Error('output_directory_required');
await mkdir(resolve(out),{recursive:true});
for(const entry of lock.files){
 const data=await readFile(resolve(root,entry.path));if(createHash('sha256').update(data).digest('hex')!==entry.sha256)throw Error('installation_source_hash_mismatch');
 const target=resolve(out,entry.path);await mkdir(dirname(target),{recursive:true});await writeFile(target,data,{flag:'wx'});
}
await writeFile(resolve(out,'INSTALL_PLAN.json'),JSON.stringify(lock,null,2),{flag:'wx'});
console.log('CLOSED review package prepared. No database action performed.');
