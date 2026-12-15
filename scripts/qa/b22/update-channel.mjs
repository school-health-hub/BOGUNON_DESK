// Disposable QA only. Never import this module into the packaged runtime.
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createReadStream} from 'node:fs';
import {createServer} from 'node:https';
import {mkdir,readFile,stat,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export async function startChannel({root,installer,version,expectedHash,openssl='openssl'}){
  await mkdir(root,{recursive:true});
  const ssl=(...args)=>execFileSync(openssl,args,{cwd:root,windowsHide:true,stdio:'pipe'});
  ssl('req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=B22 Disposable QA Root',
    '-addext','basicConstraints=critical,CA:TRUE','-addext','keyUsage=critical,keyCertSign','-keyout','ca.key','-out','ca.pem');
  ssl('req','-new','-newkey','rsa:2048','-nodes','-subj','/CN=127.0.0.1','-keyout','host.key','-out','host.csr');
  await writeFile(join(root,'host.ext'),'subjectAltName=IP:127.0.0.1\nextendedKeyUsage=serverAuth\nbasicConstraints=critical,CA:FALSE\n');
  ssl('x509','-req','-in','host.csr','-CA','ca.pem','-CAkey','ca.key','-CAcreateserial','-days','1','-extfile','host.ext','-out','host.pem');
  const ca=await readFile(join(root,'ca.pem'),'utf8');
  const {privateKey,publicKey}=generateKeyPairSync('ed25519');
  const publicKeyPem=publicKey.export({type:'spki',format:'pem'}).toString();
  const manifestUrl='https://127.0.0.1/b22-qa/manifest.json';
  const assetPath=`/b22-qa/BOGUNON-DESK-Setup-${version}-x64.exe`;
  const hash=createHash('sha256');
  for await(const part of createReadStream(installer))hash.update(part);
  const sha256=hash.digest('hex');
  if(sha256!==expectedHash.toLowerCase())throw Error('Frozen target installer hash mismatch');
  const size=(await stat(installer)).size;
  const notes='격리 Windows 업데이트 합성 검수';
  const issuedAt=new Date().toISOString(),expiresAt=new Date(Date.now()+3600000).toISOString();
  const manifest={schema:2,channel:'beta',version,notes,url:'https://127.0.0.1'+assetPath,size,sha256,issuedAt,expiresAt};
  const signature=sign(null,Buffer.from(JSON.stringify([2,'beta',version,notes,manifest.url,size,sha256,issuedAt,expiresAt])),privateKey).toString('base64');
  const calls={manifest:0,download:0};
  let mode='good';
  const server=createServer({cert:await readFile(join(root,'host.pem')),key:await readFile(join(root,'host.key')),minVersion:'TLSv1.2'},(req,res)=>{
    if(req.method!=='GET'){res.writeHead(405).end();return;}
    if(req.url==='/b22-qa/manifest.json'){
      calls.manifest++;
      res.setHeader('Content-Type','application/json');
      res.end(JSON.stringify({...manifest,signature:mode==='signature'?'invalid':signature}));
      return;
    }
    if(req.url!==assetPath){res.writeHead(404).end();return;}
    calls.download++;
    res.setHeader('Content-Length',size);
    const data=createReadStream(installer,{highWaterMark:64*1024});
    data.on('error',()=>res.destroy());
    res.on('close',()=>data.destroy());
    if(mode==='disconnect'){
      data.once('data',bytes=>{res.write(bytes);res.destroy();});
    }else if(mode==='tampered'){
      let first=true;
      data.on('data',bytes=>{if(first){first=false;bytes[0]^=1;}});
      data.pipe(res);
    }else if(process.env.B25_OBSERVE){
      data.on('data',chunk=>{data.pause();res.write(chunk);setTimeout(()=>data.resume(),2);});
      data.on('end',()=>res.end());
    }else data.pipe(res);
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(443,'127.0.0.1',resolve);});
  return {ca,feed:{enabled:true,channel:'beta',manifestUrl,publicKeyPem},calls,mode:value=>{mode=value;},
    keyFingerprint:createHash('sha256').update(publicKey.export({type:'spki',format:'der'})).digest('hex'),
    close:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();})};
}
