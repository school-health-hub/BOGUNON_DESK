import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,readdir,rm,open,rename,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {seal,sha} from './google-oauth-product-final-01.mjs';
import {decryptStream} from './google-oauth-stream-decrypt-01.mjs';
const password='synthetic-stream-test-password-'.repeat(2);
async function fixture(fn){
 const root=await mkdtemp(join(tmpdir(),'bogc-stream-test-')),input=join(root,'cipher.bogc'),output=join(root,'output.zip');
 const plain=Buffer.alloc(256*1024,0x53),cipher=seal(plain,password);await writeFile(input,cipher);
 try{await fn({root,input,output,plain,cipher});}finally{await rm(root,{recursive:true,force:true});}
}
const noTemp=async root=>assert.equal((await readdir(root)).filter(p=>p.startsWith('.bogc-auth-')).length,0);
test('legacy BOGC01 decrypts in two bounded passes with correct hashes',()=>fixture(async f=>{
 const r=await decryptStream({...f,passphrase:password,expectedSha256:sha(f.cipher)});
 assert.equal(r.authenticatedPasses,2);assert.equal(r.chunkBytes,65536);assert.equal(r.plaintextSha256,sha(f.plain));assert.deepEqual(await readFile(f.output),f.plain);await noTemp(f.root);
}));
test('pass-one authentication failure never creates plaintext/temp output',()=>fixture(async f=>{
 await assert.rejects(decryptStream({...f,passphrase:password+'wrong'}),{code:'AUTH_FAILED_PASS1'});
 assert.deepEqual((await readdir(f.root)).sort(),['cipher.bogc']);await noTemp(f.root);
}));
test('wrong expected ciphertext SHA blocks promotion even with valid GCM',()=>fixture(async f=>{
 await assert.rejects(decryptStream({...f,passphrase:password,expectedSha256:'0'.repeat(64)}),{code:'CHECKSUM_MISMATCH'});await noTemp(f.root);
}));
test('input rewritten between passes is blocked before plaintext output',()=>fixture(async f=>{
 await assert.rejects(decryptStream({...f,passphrase:password,onPassOneVerified:()=>writeFile(f.input,seal(Buffer.alloc(f.plain.length,0x54),password))}),{code:'INPUT_CHANGED'});
 assert.ok(!(await readdir(f.root)).includes('output.zip'));await noTemp(f.root);
}));
test('path replacement between passes is blocked although held input fd is unchanged',()=>fixture(async f=>{
 await assert.rejects(decryptStream({...f,passphrase:password,onPassOneVerified:async()=>{await rename(f.input,f.input+'.old');await copyFile(f.input+'.old',f.input);}}),{code:'INPUT_CHANGED'});await noTemp(f.root);
}));
test('independent second-pass GCM failure removes partial plaintext',()=>fixture(async f=>{
 let changed=false;
 await assert.rejects(decryptStream({...f,passphrase:password,onProgress:async p=>{
  if(p.pass===2&&!changed){changed=true;const h=await open(f.input,'r+');try{const b=Buffer.from([f.cipher.at(-1)^1]);await h.write(b,0,1,f.cipher.length-1);}finally{await h.close();}}
 }}),{code:'AUTH_FAILED_PASS2'});
 assert.ok(changed);assert.ok(!(await readdir(f.root)).includes('output.zip'));await noTemp(f.root);
}));
test('abort during second pass cleans own private temporary output',()=>fixture(async f=>{
 const controller=new AbortController();
 await assert.rejects(decryptStream({...f,passphrase:password,signal:controller.signal,onProgress:p=>{if(p.pass===2)controller.abort();}}),{code:'ABORTED'});await noTemp(f.root);
}));
test('existing output and racing output are never overwritten',()=>fixture(async f=>{
 await writeFile(f.output,'existing');
 await assert.rejects(decryptStream({...f,passphrase:password}),{code:'OUTPUT_EXISTS'});
 assert.equal(await readFile(f.output,'utf8'),'existing');await rm(f.output);
 await assert.rejects(decryptStream({...f,passphrase:password,onPassOneVerified:()=>writeFile(f.output,'racing-output')}),{code:'OUTPUT_EXISTS'});
 assert.equal(await readFile(f.output,'utf8'),'racing-output');await noTemp(f.root);
}));
