// Actual approved ~411 MB bundle. No large buffers, plaintext artifact upload, product execution or external auth.
import assert from 'node:assert/strict';
import {open,readFile,copyFile,readdir,lstat,writeFile} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {decryptStream} from './google-oauth-stream-decrypt-01.mjs';
const root=process.env.STREAM_PRIVATE_ROOT,cipher=join(root,'envelope/candidates.zip.bogc');
const expected=process.env.STREAM_CIPHER_SHA256,password=process.env.BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE;
delete process.env.BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE;
const report={controllerSha:process.env.GITHUB_SHA,sourceSha:'1d2069bd7d5379e16b2c6305d06d95e5f049dae2',checks:[],productBuild:'NOT RUN',gui:'NOT RUN'};
const hashFile=async path=>{const h=createHash('sha256');for await(const b of createReadStream(path,{highWaterMark:65536}))h.update(b);return h.digest('hex');};
const noOutput=async path=>{try{await lstat(path);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}};
async function noTemps(){return !(await readdir(root)).some(p=>p.startsWith('.bogc-auth-'));}
async function flipLast(path){const h=await open(path,'r+');try{const {size}=await h.stat();const b=Buffer.alloc(1);await h.read(b,0,1,size-1);b[0]^=1;await h.write(b,0,1,size-1);}finally{await h.close();}}
async function negative(name,path,mutator,expectedCode){
 const output=join(root,name+'.zip');let code;
 try{await decryptStream({input:path,output,passphrase:password,expectedSha256:expected,...mutator});}catch(e){code=e.code;}
 assert.equal(code,expectedCode);assert.ok(await noOutput(output));assert.ok(await noTemps());
 report.checks.push({name,result:'PASS',code,finalOutputAbsent:true,privateTemporaryAbsent:true});
}
try{
 const size=(await lstat(cipher)).size;assert.ok(size>400_000_000);
 assert.equal(await hashFile(cipher),expected.toLowerCase());
 const valid=await decryptStream({input:cipher,output:join(root,'candidates-verified.zip'),passphrase:password,expectedSha256:expected});
 assert.equal(valid.authenticatedPasses,2);assert.equal(await hashFile(join(root,'candidates-verified.zip')),valid.plaintextSha256);assert.ok(await noTemps());
 report.actualBundle=valid;report.checks.push({name:'actual 411 MB legacy bundle: two GCM passes, streaming ZIP hash',result:'PASS'});
 const tampered=join(root,'tampered.bogc');await copyFile(cipher,tampered);await flipLast(tampered);
 await negative('tamper-before-pass1',tampered,{},'AUTH_FAILED_PASS1');
 const between=join(root,'between.bogc');await copyFile(cipher,between);
 await negative('input-change-between-passes',between,{onPassOneVerified:()=>flipLast(between)},'INPUT_CHANGED');
 const second=join(root,'second.bogc');await copyFile(cipher,second);let flipped=false;
 await negative('tamper-during-pass2',second,{onProgress:async p=>{if(p.pass===2&&!flipped){flipped=true;await flipLast(second);}}},'AUTH_FAILED_PASS2');
 assert.ok(flipped);assert.equal(await hashFile(cipher),expected.toLowerCase());
 report.originalCipherUnchanged=true;report.nodePeakRssBytes=process.resourceUsage().maxRSS*1024;
 assert.ok(report.nodePeakRssBytes>0&&report.nodePeakRssBytes<256*1024*1024,'Node peak RSS must stay below 256 MiB for the actual 411 MB workload');
 report.memoryBudgetBytes=256*1024*1024;report.privateTemporaryCount=(await readdir(root)).filter(p=>p.startsWith('.bogc-auth-')).length;
 report.status='PASS';
}catch(error){report.status='FAIL';report.failureCode=error.code??'ASSERTION_FAILED';process.exitCode=1;}
await writeFile(join(process.env.STREAM_EVIDENCE_ROOT,'LARGE-STREAM-RESULT.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report));
