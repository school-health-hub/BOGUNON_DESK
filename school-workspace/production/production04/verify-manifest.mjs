import{readFile}from'node:fs/promises';import{resolve,relative}from'node:path';import{createHash}from'node:crypto';
const root=resolve(process.argv[2]??'.'),file=resolve(root,'school-workspace/production/production04/MANIFEST_SHA256.json');const files=JSON.parse(await readFile(file,'utf8'));
for(const[name,hash]of Object.entries(files)){const p=resolve(root,name);if(relative(root,p).startsWith('..'))throw Error('unsafe_path');if(createHash('sha256').update(await readFile(p)).digest('hex')!==hash)throw Error('hash_mismatch:'+name);}
console.log('SHA-256 verified: '+Object.keys(files).length+' files');
