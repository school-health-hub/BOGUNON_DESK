// QA/build plumbing only. Never log configuration, tokens, or passphrases.
import {createHash,createCipheriv,createDecipheriv,randomBytes,scryptSync} from 'node:crypto';
import {readFile,writeFile,mkdir,lstat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const die=(safeCode='CONFIG_INVALID')=>{const error=Error('Approved GC-09 configuration is missing or invalid; values withheld');error.safeCode=safeCode;throw error;};
export function normalizeDesktop(input,expected){
 if(!/^[a-f0-9]{64}$/i.test(expected??''))die('FINGERPRINT_FORMAT');
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).join(',')!=='installed')die('DESKTOP_JSON_SHAPE');
 const d=input.installed,allowed=new Set(['client_id','client_secret','project_id','auth_uri','token_uri','auth_provider_x509_cert_url','redirect_uris']);
 if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).some(k=>!allowed.has(k)))die('DESKTOP_JSON_FIELDS');
 if(typeof d.client_id!=='string'||!/^[0-9]{3,24}-[a-z0-9]{8,100}\.apps\.googleusercontent\.com$/.test(d.client_id)||
 typeof d.client_secret!=='string'||!/^[A-Za-z0-9_-]{12,256}$/.test(d.client_secret))die('DESKTOP_CLIENT_FORMAT');
 if(createHash('sha256').update(d.client_id,'utf8').digest('hex')!==expected.toLowerCase())die('CLIENT_FINGERPRINT_MISMATCH');
 return {version:1,channel:'product',clientId:d.client_id,clientSecret:d.client_secret};
}
export function seal(bytes,passphrase){
 if(typeof passphrase!=='string'||passphrase.length<32)throw Error('Private artifact passphrase must have at least 32 characters');
 const salt=randomBytes(16),iv=randomBytes(12);
 const key=scryptSync(passphrase,salt,32,{N:32768,r:8,p:1,maxmem:64*1024*1024});
 try{
 const cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from('BOGUNON-OAUTH-PRODUCT-1'));
 const encrypted=Buffer.concat([cipher.update(bytes),cipher.final()]);
 return Buffer.concat([Buffer.from('BOGC01'),salt,iv,cipher.getAuthTag(),encrypted]);
 }finally{key.fill(0);}
}
export function unseal(bytes,passphrase){
 if(bytes.subarray(0,6).toString()!=='BOGC01')throw Error('Invalid private artifact header');
 const key=scryptSync(passphrase,bytes.subarray(6,22),32,{N:32768,r:8,p:1,maxmem:64*1024*1024});
 try{const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(22,34));decipher.setAAD(Buffer.from('BOGUNON-OAUTH-PRODUCT-1'));decipher.setAuthTag(bytes.subarray(34,50));return Buffer.concat([decipher.update(bytes.subarray(50)),decipher.final()]);}finally{key.fill(0);}
}
export function sha(bytes){return createHash('sha256').update(bytes).digest('hex');}
async function cli(){
 const [command,...args]=process.argv.slice(2);
 if(command==='prepare'){
   const [productRoot,output]=args;
   const raw=process.env.BOGUNON_GOOGLE_GC09_DESKTOP_JSON;
   if(!raw||Buffer.byteLength(raw)>8192)die('DESKTOP_JSON_MISSING_OR_SIZE');
   let document;try{document=JSON.parse(raw);}catch{die('DESKTOP_JSON_PARSE');}
   const value=normalizeDesktop(document,process.env.BOGUNON_GOOGLE_GC09_CLIENT_ID_SHA256);
   if(!process.env.BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE||process.env.BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE.length<32)throw Error('Private artifact passphrase missing or too short; packaging blocked');
   const {parseProductOAuthConfig}=await import(pathToFileURL(join(resolve(productRoot),'electron-p0/main/google-calendar/config.ts')).href);
   if(!parseProductOAuthConfig(value))die('PRODUCT_SCHEMA_REJECTED');
   await writeFile(output,JSON.stringify(value),{flag:'wx',mode:0o600});
   console.log('Approved Desktop format, GC-09 identity binding and product parser: PASS (values withheld)');
 }else if(command==='verify'){
   const [productRoot,configPath,reportPath]=args;
   const {extractFile,listPackage}=await import(pathToFileURL(join(resolve(productRoot),'node_modules/@electron/asar/lib/asar.js')).href);
   const asar=join(productRoot,'release-electron-p0/win-unpacked/resources/app.asar');
   const entries=listPackage(asar).map(p=>p.replaceAll('\\','/'));
   if(entries.some(p=>/\/google-calendar-oauth\.json$/i.test(p))||entries.filter(p=>/\/google-calendar-product-oauth\.json$/i.test(p)).length!==1)throw Error('ASAR OAuth boundary failure');
   const actual=JSON.parse(extractFile(asar,'google-calendar-product-oauth.json').toString());
   const expected=JSON.parse(await readFile(configPath,'utf8'));
   if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('ASAR product configuration differs from approved input');
   const meta=JSON.parse(extractFile(asar,'build-meta.json').toString());
   const pkg=JSON.parse(extractFile(asar,'package.json').toString());
   if(meta.sourceSha!==process.env.PRODUCT_SOURCE_SHA||meta.dirty||pkg.version!=='2.0.0-beta.16')throw Error('Packaged source mismatch');
   await writeFile(reportPath,JSON.stringify({sourceSha:meta.sourceSha,dirty:false,version:pkg.version,productConfigIncluded:true,qaConfigExcluded:true,approvedClientMatches:true,liveOAuth:'NOT RUN: user authentication required'},null,2));
   console.log('ASAR approved config/source/QA exclusion: PASS (values withheld)');
 }else if(command==='seal'){
   const [input,output]=args,bytes=await readFile(input),password=process.env.BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE;
   const encrypted=seal(bytes,password);
   if(!unseal(encrypted,password).equals(bytes))throw Error('Artifact encryption roundtrip failed');
   await writeFile(output,encrypted,{flag:'wx',mode:0o600});
   console.log('Private artifact AES-256-GCM roundtrip: PASS');
 }else if(command==='decrypt'){
   const [input,output]=args;
   await writeFile(output,unseal(await readFile(input),process.env.BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE),{flag:'wx',mode:0o600});
 }else throw Error('Unsupported OAuth product plumbing command');
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(fileURLToPath(import.meta.url))){
 cli().catch(error=>{const codes=new Set(['CONFIG_INVALID','FINGERPRINT_FORMAT','DESKTOP_JSON_SHAPE','DESKTOP_JSON_FIELDS','DESKTOP_CLIENT_FORMAT','CLIENT_FINGERPRINT_MISMATCH','DESKTOP_JSON_MISSING_OR_SIZE','DESKTOP_JSON_PARSE','PRODUCT_SCHEMA_REJECTED']);const code=codes.has(error?.safeCode)?error.safeCode:['ERR_MODULE_NOT_FOUND','ERR_UNKNOWN_FILE_EXTENSION','ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX'].includes(error?.code)?error.code:'SUPPORT_STEP_FAILED';console.error('OAuth product step failed: '+code+' (values withheld)');process.exitCode=1;});
}
