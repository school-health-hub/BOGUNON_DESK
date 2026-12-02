// BOGC01 two-pass streaming decryption. Built-ins only; no whole-file buffering.
import {createHash,createDecipheriv,scryptSync,randomUUID} from 'node:crypto';
import {open,lstat,realpath,mkdtemp,link,unlink,rmdir} from 'node:fs/promises';
import {constants} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const HEADER_BYTES=50,CHUNK_BYTES=64*1024,AAD=Buffer.from('BOGUNON-OAUTH-PRODUCT-1');
class SafeError extends Error{constructor(code){super(code);this.code=code;}}
const fail=code=>{throw new SafeError(code);};
const same=(a,b)=>['dev','ino','size','mtimeNs','ctimeNs'].every(k=>a[k]===b[k]);
async function missing(path){try{await lstat(path);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}}
async function header(handle){
 const buffer=Buffer.alloc(HEADER_BYTES);let offset=0;
 while(offset<buffer.length){const r=await handle.read(buffer,offset,buffer.length-offset,offset);if(!r.bytesRead)fail('INVALID_HEADER');offset+=r.bytesRead;}
 if(buffer.subarray(0,6).toString()!=='BOGC01')fail('INVALID_HEADER');
 return buffer;
}
export async function decryptStream({input,output,passphrase,expectedSha256,signal,onProgress,onPassOneVerified}){
 input=resolve(input);output=resolve(output);
 const started=performance.now();let source,key,tempDir,tempHandle,tempFile,outputIdentity,linked=false,committed=false;
 const abort=()=>{if(signal?.aborted)fail('ABORTED');};
 try{
  abort();
  if(input===output)fail('INPUT_OUTPUT_COLLISION');
  if(expectedSha256!==undefined&&!/^[a-f0-9]{64}$/i.test(expectedSha256))fail('INVALID_CHECKSUM');
  if(typeof passphrase!=='string'||passphrase.length<32)fail('PASSPHRASE_REQUIRED');
  if(!await missing(output))fail('OUTPUT_EXISTS');
  const targetParent=await lstat(dirname(output));
  if(!targetParent.isDirectory()||targetParent.isSymbolicLink())fail('PRIVATE_DIRECTORY_REQUIRED');
  const before=await lstat(input,{bigint:true});
  if(!before.isFile()||before.isSymbolicLink()||before.size<BigInt(HEADER_BYTES)||before.size>BigInt(Number.MAX_SAFE_INTEGER))fail('INVALID_INPUT');
  source=await open(input,constants.O_RDONLY|(process.platform==='win32'?0:constants.O_NOFOLLOW));
  const baseline=await source.stat({bigint:true});
  const canonical=await realpath(input);
  if(!same(before,baseline))fail('INPUT_CHANGED');
  const stable=async()=>{
   const a=await source.stat({bigint:true}),b=await lstat(input,{bigint:true});
   if(!b.isFile()||b.isSymbolicLink()||!same(a,baseline)||!same(b,baseline)||await realpath(input)!==canonical)fail('INPUT_CHANGED');
  };
  const originalHeader=await header(source),size=Number(baseline.size);
  key=scryptSync(passphrase,originalHeader.subarray(6,22),32,{N:32768,r:8,p:1,maxmem:64*1024*1024});
  passphrase=undefined;
  async function pass(number,sink){
   await stable();abort();
   const currentHeader=await header(source);
   if(!currentHeader.equals(originalHeader))fail('INPUT_CHANGED');
   const cipherHash=createHash('sha256').update(currentHeader),plainHash=createHash('sha256');
   const decipher=createDecipheriv('aes-256-gcm',key,currentHeader.subarray(22,34));
   decipher.setAAD(AAD);decipher.setAuthTag(currentHeader.subarray(34,50));
   const buffer=Buffer.alloc(CHUNK_BYTES);let offset=HEADER_BYTES,plainBytes=0;
   async function consume(plain){
    try{
     plainHash.update(plain);plainBytes+=plain.length;
     if(sink){let written=0;while(written<plain.length){abort();const result=await sink.write(plain,written,plain.length-written,null);if(!result.bytesWritten)fail('WRITE_FAILED');written+=result.bytesWritten;}}
    }finally{plain.fill(0);}
   }
   try{
    while(offset<size){
     abort();const {bytesRead}=await source.read(buffer,0,Math.min(buffer.length,size-offset),offset);
     if(!bytesRead)fail('INPUT_CHANGED');
     const chunk=buffer.subarray(0,bytesRead);cipherHash.update(chunk);
     await consume(decipher.update(chunk));offset+=bytesRead;
     if(onProgress)await onProgress({pass:number,ciphertextBytes:offset});
    }
    let tail;try{tail=decipher.final();}catch{fail(number===1?'AUTH_FAILED_PASS1':'AUTH_FAILED_PASS2');}
    await consume(tail);await stable();abort();
    return {cipherSha256:cipherHash.digest('hex'),plainSha256:plainHash.digest('hex'),plainBytes};
   }finally{buffer.fill(0);}
  }
  const one=await pass(1,null);
  if(expectedSha256&&one.cipherSha256!==expectedSha256.toLowerCase())fail('CHECKSUM_MISMATCH');
  if(onPassOneVerified)await onPassOneVerified(); // observer used by focused race tests, never exposed by CLI
  await stable();abort();
  tempDir=await mkdtemp(join(dirname(output),'.bogc-auth-'));
  tempFile=join(tempDir,randomUUID()+'.partial');
  tempHandle=await open(tempFile,'wx',0o600);
  const two=await pass(2,tempHandle);
  if(two.cipherSha256!==one.cipherSha256||two.plainSha256!==one.plainSha256||two.plainBytes!==one.plainBytes)fail('INPUT_CHANGED');
  await tempHandle.sync();outputIdentity=await tempHandle.stat({bigint:true});await tempHandle.close();tempHandle=null;
  await stable();abort();
  // A same-volume hardlink publishes atomically and fails if output already exists. Never use overwrite-rename.
  await link(tempFile,output);linked=true;
  await stable();abort();
  committed=true;
  return {status:'PASS',format:'BOGC01',authenticatedPasses:2,chunkBytes:CHUNK_BYTES,ciphertextBytes:size,plaintextBytes:two.plainBytes,ciphertextSha256:two.cipherSha256,plaintextSha256:two.plainSha256,committed:true,inputUnchanged:true,durationMs:Math.round(performance.now()-started),nodePeakRssBytes:process.resourceUsage().maxRSS*1024};
 }catch(error){
  if(error instanceof SafeError)throw error;
  if(error?.code==='EEXIST')fail('OUTPUT_EXISTS');
  if(['ENOENT','ESTALE'].includes(error?.code)&&source)fail('INPUT_CHANGED');
  fail('IO_FAILED');
 }finally{
  let cleanupFailed=false;
  if(tempHandle)try{await tempHandle.close();}catch{cleanupFailed=true;}
  if(linked&&!committed&&outputIdentity){
   try{const actual=await lstat(output,{bigint:true});if(actual.dev===outputIdentity.dev&&actual.ino===outputIdentity.ino)await unlink(output);}catch(e){if(e.code!=='ENOENT')cleanupFailed=true;}
  }
  if(tempFile)try{await unlink(tempFile);}catch(e){if(e.code!=='ENOENT')cleanupFailed=true;}
  if(tempDir)try{await rmdir(tempDir);}catch(e){if(e.code!=='ENOENT')cleanupFailed=true;}
  if(key)key.fill(0);
  if(source)try{await source.close();}catch{cleanupFailed=true;}
  if(cleanupFailed)throw new SafeError('TEMP_CLEANUP_FAILED');
 }
}
async function runCli(){
 const args=process.argv.slice(2),input=args[0],output=args[1];
 const expectedSha256=args.find(a=>a.startsWith('--expected-sha256='))?.slice('--expected-sha256='.length);
 if(!input||!output||!expectedSha256)fail('USAGE_EXPECTED_CHECKSUM_REQUIRED');
 let passphrase;
 if(args.includes('--password-stdin')){
  const chunks=[];let size=0;
  for await(const c of process.stdin){size+=c.length;if(size>4096)fail('PASSPHRASE_INPUT_TOO_LARGE');chunks.push(c);}
  passphrase=Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/,'');for(const c of chunks)c.fill(0);
 }else{passphrase=process.env.BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE;delete process.env.BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE;}
 const controller=new AbortController(),stop=()=>controller.abort();
 process.once('SIGINT',stop);process.once('SIGTERM',stop);
 try{const result=await decryptStream({input,output,passphrase,expectedSha256,signal:controller.signal});console.log(JSON.stringify(result));}
 finally{passphrase=undefined;process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);}
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(fileURLToPath(import.meta.url))){
 runCli().catch(error=>{console.error(JSON.stringify({status:'FAIL',code:error instanceof SafeError?error.code:'IO_FAILED',committed:false,nodePeakRssBytes:process.resourceUsage().maxRSS*1024}));process.exitCode=1;});
}
