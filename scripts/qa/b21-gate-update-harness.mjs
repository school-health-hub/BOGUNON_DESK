// Standalone UpdateService integration with actual frozen NSIS bytes.
// The installed product feed and trust store are never modified or contacted.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {mkdir,readFile,readdir,stat,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {dirname,join} from 'node:path';
import {UpdateService} from '../../electron-p0/main/update-service.ts';
import {startVerifiedUpdateInstaller} from '../../electron-p0/main/update-installer.ts';

const root=process.env.GATE_UPDATE_ROOT, installer=process.env.GATE_UPDATE_NSIS, application=process.env.FINAL02_INSTALL_EXE;
assert.ok(root&&installer&&application&&process.platform==='win32');
const version='2.0.0-beta.21',currentVersion='2.0.0-beta.20';
const size=(await stat(installer)).size;
const hash=createHash('sha256');
for await(const chunk of createReadStream(installer))hash.update(chunk);
const sha256=hash.digest('hex');
assert.equal(sha256,'efa3673e0b0cd9ba552c99ed487165911e35c5fb9da29807146a708edc1b5f6b');
await mkdir(root,{recursive:true});
const fixture=join(process.env.RC_PRIVATE,'upgrade-qa','expected-synthetic.json');
const fixtureHash=async()=>createHash('sha256').update(await readFile(fixture)).digest('hex');
const originalFixture=await fixtureHash();
const {privateKey,publicKey}=generateKeyPairSync('ed25519');
const feed={enabled:true,channel:'beta',manifestUrl:'https://updates.example.invalid/beta/latest.json',
  publicKeyPem:publicKey.export({type:'spki',format:'pem'}).toString()};
const payload={schema:2,channel:'beta',version,notes:'Disposable runner transport fixture',
  url:`https://updates.example.invalid/beta/BOGUNON-DESK-Setup-${version}-x64.exe`,size,sha256,
  issuedAt:new Date().toISOString(),expiresAt:new Date(Date.now()+3600000).toISOString()};
const signatureData=JSON.stringify([2,'beta',version,payload.notes,payload.url,size,sha256,payload.issuedAt,payload.expiresAt]);
const signed={...payload,signature:sign(null,Buffer.from(signatureData),privateKey).toString('base64')};
const windowsRoot=process.env.SystemRoot;
const powershell=join(windowsRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
const report={status:'FAIL',scope:'standalone UpdateService with loopback HTTP transport adapter, ephemeral key, original NSIS',checks:{}};
const handoff=join(root,'handoff.txt');
let mode='success',transferBytes=0;
const server=createServer((req,res)=>{
  if(req.url==='/manifest'){
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify(mode==='bad-signature'?{...signed,signature:'invalid'}:signed));return;
  }
  if(req.url!=='/installer'){res.writeHead(404).end();return;}
  res.setHeader('Content-Length',size);
  const input=createReadStream(installer,{highWaterMark:64*1024});
  res.on('close',()=>input.destroy());
  let first=true;
  (async()=>{
    for await(const chunk of input){
      if(first&&mode==='tampered')chunk[0]^=1;
      first=false;
      transferBytes+=chunk.length;
      if(!res.write(chunk))await new Promise(resolve=>{
        const ready=()=>{res.off('drain',ready);res.off('close',ready);resolve();};
        res.once('drain',ready);res.once('close',ready);
      });
      if(mode==='cancel'){
        await new Promise(resolve=>setTimeout(resolve,500));
        if(res.destroyed)return;
      }
    }
    res.end();
  })().catch(()=>res.destroy());
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
function service(scenario){
  const cacheDir=join(root,scenario);
  const updater=new UpdateService({currentVersion,feed,cacheDir,enabled:true,confirmClose:async()=>true,
    emit:state=>{if(scenario==='cancel'&&state.receivedBytes>0)updater.cancel();},
    fetcher:(url,init)=>{
      assert.ok(url===feed.manifestUrl||url===payload.url);
      return fetch(origin+(url===feed.manifestUrl?'/manifest':'/installer'),{signal:init.signal,redirect:'error'});
    },
    launchInstaller:(path,manifest)=>startVerifiedUpdateInstaller({installerPath:path,applicationPath:application,resultPath:handoff,
      parentPid:2147483647,currentVersion,nextVersion:manifest.version,size:manifest.size,sha256:manifest.sha256})});
  return {updater,cacheDir};
}
async function inspect(){
  const script=String.raw`
$root=$env:QA_ROOT
$app=$env:QA_APP
$installerPrefix=$env:QA_ROOT+'\success\'
$all=@(Get-CimInstance Win32_Process)
$owned=@($all|Where-Object{
 $_.ExecutablePath -and ($_.ExecutablePath -eq $app -or $_.ExecutablePath.StartsWith($installerPrefix,[StringComparison]::OrdinalIgnoreCase))
})
$ids=@($owned.ProcessId)
$items=@($owned)+@($all|Where-Object{$_.ParentProcessId -in $ids})
$rows=@($items|ForEach-Object{
 $p=Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue
 @{name=$_.Name;pid=$_.ProcessId;parent=$_.ParentProcessId;hasWindow=($null -ne $p -and $p.MainWindowHandle -ne 0);responding=$p.Responding;location=if($_.ExecutablePath -eq $app){'installed'}elseif($_.ExecutablePath -like "$installerPrefix*"){'verified-cache'}else{'child'}}
})
$version=[Diagnostics.FileVersionInfo]::GetVersionInfo($app).FileVersion
@{processes=$rows;version=$version}|ConvertTo-Json -Depth 5 -Compress
`;
  const output=execFileSync(powershell,['-NoProfile','-NonInteractive','-Command',script],{
    env:{...process.env,QA_ROOT:root,QA_APP:application},encoding:'utf8',timeout:20000,windowsHide:true,
  });
  const asar=join(dirname(application),'resources','app.asar');
  const bytes=await readFile(asar).catch(error=>{
    if(error.code==='ENOENT')return null;
    throw error;
  });
  const profile=join(process.env.RC_PRIVATE,'upgrade-qa','profile','test-runs',process.env.FINAL02_TEST_RUN,'user-data');
  const protectedRoot=join(profile,'work-data');
  const protectedNames=['local-tasks','local-events','quick-memo'];
  const protectedHashes={};
  for(const domain of protectedNames){
    const folder=join(protectedRoot,domain);
    const files=await readdir(folder,{withFileTypes:true}).catch(error=>{
      if(error.code==='ENOENT')return [];
      throw error;
    });
    for(const item of files.filter(item=>item.isFile()).sort((a,b)=>a.name.localeCompare(b.name))){
      protectedHashes[domain+'/'+item.name]=createHash('sha256').update(await readFile(join(folder,item.name))).digest('hex');
    }
  }
  return {...JSON.parse(output),asarSha256:bytes?createHash('sha256').update(bytes).digest('hex'):null,protectedHashes};
}
try{
  mode='bad-signature';
  assert.equal((await service(mode).updater.check()).phase,'failed');
  report.checks.badSignature='PASS';
  for(const scenario of ['cancel','tampered']){
    mode=scenario;
    const {updater,cacheDir}=service(scenario);
    assert.equal((await updater.check()).phase,'available');
    const before=transferBytes;
    assert.equal((await updater.download()).phase,scenario==='cancel'?'available':'failed');
    assert.ok(transferBytes>before);
    assert.deepEqual((await readdir(cacheDir)).filter(name=>name!=='highest-beta.json'),[]);
    assert.equal(await fixtureHash(),originalFixture);
    report.checks[scenario]='PASS';
  }
  mode='success';
  const {updater}=service(mode);
  assert.equal((await updater.check()).phase,'available');
  const previous=transferBytes;
  assert.equal((await updater.download()).phase,'ready');
  assert.equal(transferBytes-previous,size);
  report.checks.signedDownload={status:'PASS',bytes:size,sha256};
  report.installArguments='/S --updated /D=<existing installation>';
  report.beforeHandoff=await inspect();
  assert.equal((await updater.install()).phase,'installing');
  report.handoffStates=[];
  const deadline=Date.now()+240_000;
  for(let i=0;Date.now()<deadline;i++){
    const state=await readFile(handoff,'utf8').catch(()=>'');
    if(state&&report.handoffStates.at(-1)!==state){
      report.handoffStates.push(state);
      console.log('B21_GATE_HANDOFF '+state);
    }
    if([25,150,450].includes(i)){
      (report.snapshots??=[]).push({state,...await inspect()});
      await writeFile(join(process.env.RC_EVIDENCE,'UPDATE-HARNESS.json'),JSON.stringify(report,null,2));
    }
    report.handoff=state;
    if(/failed$|timeout$|rejected-hash/.test(state))break;
    if(state.startsWith('installed:')){
      const diagnostic=await readFile(handoff+'.diagnostics.txt','utf8').catch(()=>'');
      if(diagnostic.includes('restart=started'))break;
    }
    await new Promise(resolve=>setTimeout(resolve,200));
  }
  report.afterObservation=await inspect();
  report.productDiagnostics=await readFile(handoff+'.diagnostics.txt','utf8').catch(()=>null);
  assert.equal(report.handoff,`installed:${version}`,JSON.stringify(report.handoffStates));
  assert.match(report.productDiagnostics,/installerExitCode=0\b/);
  assert.match(report.productDiagnostics,/restart=started\b/);
  assert.equal(report.afterObservation.version,version);
  report.checks.verifiedInstallerHandoff='PASS';
  report.status='PASS';
}catch(error){
  report.error=String(error.message).slice(0,400);
  process.exitCode=1;
}finally{
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
  await writeFile(join(process.env.RC_EVIDENCE,'UPDATE-HARNESS.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
}
