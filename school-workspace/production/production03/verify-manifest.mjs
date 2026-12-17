import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
const root=resolve(process.argv[2]??'.');
const file=resolve(root,'school-workspace/production/production03/MANIFEST_SHA256.json');
const entries=JSON.parse(await readFile(file,'utf8'));
for(const [name,expected]of Object.entries(entries)){
 const path=resolve(root,name);if(relative(root,path).startsWith('..'))throw Error('manifest_path');
 const actual=createHash('sha256').update(await readFile(path)).digest('hex');if(actual!==expected)throw Error('hash_mismatch:'+name);
}
console.log('SHA-256 verified: '+Object.keys(entries).length+' files');
