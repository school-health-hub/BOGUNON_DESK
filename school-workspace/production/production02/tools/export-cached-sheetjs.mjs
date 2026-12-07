/** Run on the approved Cloud B/Windows cache owner. Read-only cache; no build/test rerun. */
import {readFile,writeFile} from 'node:fs/promises';import {join} from 'node:path';import {createHash} from 'node:crypto';
import {verifyBytes} from './sheetjs-integrity.mjs';
const cache=process.argv[2],out=process.argv[3];if(!cache||!out)throw Error('approved_cache_and_new_output_required');
const lock=JSON.parse(await readFile('package-lock.json','utf8')),entry=lock.packages['node_modules/xlsx'];
if(entry.version!=='0.20.3'||entry.resolved!=='https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz')throw Error('original_lock_required');
const hex=Buffer.from(entry.integrity.replace(/^sha512-/,''),'base64').toString('hex');
const file=join(cache,'_cacache','content-v2','sha512',hex.slice(0,2),hex.slice(2,4),hex.slice(4));
const bytes=await readFile(file);verifyBytes(bytes,entry.integrity);await writeFile(out,bytes,{flag:'wx',mode:0o600});
console.log(JSON.stringify({version:entry.version,integrity:entry.integrity,sha256:createHash('sha256').update(bytes).digest('hex'),exported:true}));
