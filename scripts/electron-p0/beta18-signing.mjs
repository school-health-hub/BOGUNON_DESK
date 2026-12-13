import {generateKeyPairSync,createHash,createPublicKey,createPrivateKey,sign,verify} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {encryptRecoveryBackup,decryptRecoveryBackup,publicFingerprint,publicPem} from './update-key-store.mjs';

export function validateRecoverySecret(secret){
  if(typeof secret!=='string'||secret.length<32||secret.trim()!==secret)throw Error('A dedicated recovery Secret of at least 32 characters is required.');
}
export function verifyBackup(backup,password,expectedFingerprint){
  validateRecoverySecret(password);
  const pem=decryptRecoveryBackup(backup,password);
  if(createPrivateKey(pem).asymmetricKeyType!=='ed25519'||publicFingerprint(pem)!==expectedFingerprint)throw Error('Signing identity mismatch.');
  return pem;
}
export function signedProbe(pem){
  const now=new Date(),payload={schema:2,channel:'beta',version:'2.0.0-beta.19',notes:'Isolated signing verification only; not a release.',url:'https://github.com/school-health-hub/BOGUNON_DESK/releases/download/v2.0.0-beta.19/BOGUNON-DESK-Setup-2.0.0-beta.19-x64.exe',size:32,sha256:createHash('sha256').update('synthetic installer; never execute').digest('hex'),issuedAt:now.toISOString(),expiresAt:new Date(+now+86400000).toISOString()};
  const canonical=Buffer.from(JSON.stringify([payload.schema,payload.channel,payload.version,payload.notes,payload.url,payload.size,payload.sha256,payload.issuedAt,payload.expiresAt]));
  const signature=sign(null,canonical,pem);
  if(!verify(null,canonical,createPublicKey(pem),signature)||verify(null,Buffer.from('tampered'),createPublicKey(pem),signature))throw Error('Signature self-check failed.');
  return {...payload,signature:signature.toString('base64')};
}
async function main(){
  const [mode,output,backupPath,expected,installerPath,baseUrl,notesPath,approvedHash]=process.argv.slice(2);
  if(!['provision','recover-probe','recover-sign'].includes(mode)||!output)throw Error('Expected provision or recover-probe and an external output directory.');
  const root=resolve(output),repo=resolve('.');
  if(root===repo||root.startsWith(repo+'/')||root.startsWith(repo+'\\'))throw Error('Key outputs must remain outside the checkout.');
  const password=process.env.BOGUNON_BETA18_KEY_RECOVERY_PASSPHRASE;validateRecoverySecret(password);
  if(process.env.GITHUB_ACTIONS==='true'&&(process.env.GITHUB_REF!=='refs/heads/integration/beta18-sudari-newsletter'||process.env.GITHUB_RUN_ATTEMPT!=='1'))throw Error('Only the approved integration branch and first attempt may access the key.');
  await mkdir(root,{recursive:true});
  let pem,backup;
  if(mode==='provision'){
    try{await readFile('config/beta18-update-key.json');throw Error('An active signing identity already exists. Use recovery, not provisioning.');}
    catch(error){if(error?.code!=='ENOENT')throw error;}
    pem=generateKeyPairSync('ed25519').privateKey.export({type:'pkcs8',format:'pem'}).toString();
    backup=encryptRecoveryBackup(pem,password);
    verifyBackup(backup,password,publicFingerprint(pem));
    await writeFile(join(root,'ed25519-recovery.enc.json'),JSON.stringify(backup,null,2)+'\n',{flag:'wx',mode:0o600});
  }else{
    if(!backupPath||!/^[a-f0-9]{64}$/.test(expected??''))throw Error('An encrypted backup and a pinned fingerprint are required.');
    backup=JSON.parse(await readFile(backupPath,'utf8'));pem=verifyBackup(backup,password,expected);
    await writeFile(join(root,'ed25519-recovery.enc.json'),await readFile(backupPath),{flag:'wx',mode:0o600});
  }
  if(mode==='recover-sign'){
    if(!installerPath||!baseUrl||!notesPath||!/^[a-f0-9]{64}$/.test(approvedHash??''))throw Error('Approved installer hash and signing inputs required.');
    const {createReadStream}=await import('node:fs'),hash=createHash('sha256');
    for await(const chunk of createReadStream(installerPath))hash.update(chunk);
    if(hash.digest('hex')!==approvedHash)throw Error('Approved installer hash mismatch.');
    // Reuse the existing signer: version, file name, HTTPS origin and pinned public key are checked there.
    execFileSync(process.execPath,[fileURLToPath(new URL('./sign-update-manifest.mjs',import.meta.url)),installerPath,baseUrl,notesPath,join(root,'bogunon-update.json')],{env:{...process.env,BOGUNON_UPDATE_SIGN_KEY:pem},stdio:['ignore','pipe','pipe'],timeout:120000,maxBuffer:8192});
  }
  const pub=publicPem(pem),fingerprint=publicFingerprint(pem);
  await writeFile(join(root,'public-key.pem'),pub,{flag:'wx'});
  await writeFile(join(root,'probe-manifest.json'),JSON.stringify(signedProbe(pem),null,2)+'\n',{flag:'wx'});
  await writeFile(join(root,'key-metadata.json'),JSON.stringify({schema:1,purpose:'BOGUNON beta18 update manifest',algorithm:'Ed25519',fingerprint,fingerprintEncoding:'SHA256(SPKI DER), lowercase hex',source:process.env.GITHUB_SHA??null,runId:process.env.GITHUB_RUN_ID??null,createdAt:new Date().toISOString(),recoveryVerified:true,release:false},null,2)+'\n',{flag:'wx'});
  // Never write plaintext private keys, passwords, environment dumps or key objects.
  console.log(JSON.stringify({status:'PASS',mode,fingerprint,encryptedBackupOnly:true,release:false}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(()=>{console.error('Signing operation failed; private diagnostic values suppressed.');process.exitCode=1;});
