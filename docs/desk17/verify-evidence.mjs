import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
const root=resolve(process.argv[2]??'');
if(!process.argv[2])throw Error('Usage: node docs/desk17/verify-evidence.mjs <evidence-directory>');
const manifest=JSON.parse(await readFile(join(root,'manifest.json'),'utf8'));
if(!Array.isArray(manifest)||manifest.length!==3||new Set(manifest.map(entry=>entry.file)).size!==3)throw Error('Unexpected original artifact manifest');
for(const entry of manifest){
 if(!['electron-task-panel.png','mobile-contract-browser.png','results.json'].includes(entry.file)||!/^[a-f0-9]{64}$/.test(entry.sha256))throw Error('Unsafe or invalid manifest entry');
 const actual=createHash('sha256').update(await readFile(join(root,entry.file))).digest('hex');
 if(actual!==entry.sha256)throw Error('Evidence hash mismatch: '+entry.file);
}
const results=JSON.parse(await readFile(join(root,'results.json'),'utf8'));
if(!/^[a-f0-9]{40}$/.test(results.source)||results.checks.filter(check=>check.status==='PASS').length!==16||results.checks.filter(check=>check.status==='BLOCKED').length!==1||results.checks.some(check=>check.status==='FAIL'))throw Error('Unexpected transport verification result');
console.log('PASS: original evidence hashes; 16 independent transport checks; private mobile product gate remains BLOCKED. Source '+results.source);
