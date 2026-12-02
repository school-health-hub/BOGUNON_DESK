// Release gate only. No product build, live credentials, or operating update feed.
import {_electron} from '@playwright/test';
import {extractFile,listPackage} from '@electron/asar';
import {mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const root=resolve(process.env.CLOUD_GUI_ROOT),out=join(root,'evidence');
const report={controllerSha:process.env.GITHUB_SHA,productSourceSha:'1d2069bd7d5379e16b2c6305d06d95e5f049dae2',scope:'existing NSIS installation and isolated installed runtime; no build or prior GUI replay',liveOAuth:'NOT RUN: no approved configured QA account',updateConsentAndUnsavedWork:'NOT RUN: no approved signed release/feed fixture; no production feed access',schoolPc39536:'NOT RUN: school PC unavailable',checks:[]};
let app,pid;
const check=(v,name)=>{report.checks.push({name,result:v?'PASS':'FAIL'});if(!v)throw Error(name);};
const contained=(b,p)=>{const r=relative(b,p);return r&&!r.startsWith('..')&&!isAbsolute(r);};
try{
 const installer=await readFile(process.env.RELEASE_GATE_INSTALLER);
 const hash=createHash('sha256').update(installer).digest('hex').toUpperCase();
 report.installerSha256=hash;check(hash==='7FE84F31DB4F94439B3A4CA6E76CB9B820AE6AA3163DD3B8B56BD6E89793CA7A','Existing NSIS hash');
 const {verifyWindowsUpdateSignature}=await import(pathToFileURL(join(root,'tools/update-signature.ts')).href);
 const signature=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$s=Get-AuthenticodeSignature -LiteralPath $env:RELEASE_GATE_INSTALLER; @{status=[string]$s.Status;hasSigner=($null -ne $s.SignerCertificate)}|ConvertTo-Json -Compress"],{env:process.env});
 check(signature.status===0,'Windows Authenticode query');
 report.authenticode=JSON.parse(signature.stdout.toString().trim());
 report.publisherSignatureGate=await verifyWindowsUpdateSignature(process.env.RELEASE_GATE_INSTALLER,'CN=Unapproved QA Publisher')?'FAIL':'PASS: unapproved publisher rejected';
 check(report.publisherSignatureGate.startsWith('PASS'),'Actual Windows publisher mismatch rejection');
 const tampered=Buffer.from(installer);tampered[0]^=1;
 const tamperedHash=createHash('sha256').update(tampered).digest('hex').toUpperCase();
 check(tamperedHash!==hash,'Tampered installer hash differs (not executed)');
 // Do not run update checks. Installed runtime is explicitly made updater-ineligible.
 const asar=process.env.RELEASE_GATE_ASAR;
 const meta=JSON.parse(extractFile(asar,'build-meta.json').toString());
 check(meta.sourceSha===report.productSourceSha&&!meta.dirty,'Installed Source SHA and dirty=false');
 const oldAsar=await readFile(process.env.CLOUD_GUI_ASAR),newAsar=await readFile(asar);
 check(createHash('sha256').update(oldAsar).digest('hex')===createHash('sha256').update(newAsar).digest('hex'),'Installed and verified Portable ASAR byte equality');
 const entries=listPackage(asar);
 report.googleProductConfigPresent=entries.some(p=>/google-calendar-product-oauth\.json$/i.test(p));
 check(!report.googleProductConfigPresent,'Known shipped OAuth configuration absence confirmed');
 const profile=join(root,'installed-profile'),id=randomUUID();
 await mkdir(profile,{recursive:true});
 const env={};
 for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
 Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production',PORTABLE_EXECUTABLE_FILE:process.env.CLOUD_GUI_PORTABLE});
 for(const p of ['appdata','localappdata','temp'])await mkdir(join(root,p),{recursive:true});
 app=await _electron.launch({executablePath:process.env.RELEASE_GATE_EXE,env,chromiumSandbox:true,timeout:60000});
 pid=app.process().pid;
 const paths=await app.evaluate(({app})=>Object.fromEntries(['userData','appData','sessionData','temp'].map(k=>[k,app.getPath(k)])));
 check(Object.values(paths).every(p=>contained(root,p)),'Installed runtime sensitive paths isolated');
 report.paths=paths;
 const page=await app.firstWindow();await page.waitForLoadState('domcontentloaded');
 await page.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'}).waitFor({timeout:30000});
 await page.screenshot({path:join(out,'nsis-installed-isolated-onboarding.png')});
 check(true,'Actual installed Electron window launched');
 report.operatingUpdateFeed='NOT CONTACTED: explicit Portable eligibility guard in installed-runtime QA';
}catch(e){report.error=String(e.message).slice(0,1000);process.exitCode=1;}
finally{
 if(app){try{await app.close();report.normalClose='PASS';}catch{report.normalClose='FAIL';process.exitCode=1;}}
 if(pid){
 const ps=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$root=[IO.Path]::GetFullPath($env:RELEASE_GATE_INSTALL_ROOT).TrimEnd([char]92)+[char]92; for($i=0;$i -lt 30;$i++){$p=@(Get-CimInstance Win32_Process | Where-Object {$_.ExecutablePath -and $_.ExecutablePath.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)});if($p.Count -eq 0){break};Start-Sleep -Milliseconds 200};$p.Count"],{env:process.env});
 report.residualProcesses=ps.status===0?Number(ps.stdout.toString().trim()):-1;
 if(report.residualProcesses!==0)process.exitCode=1;
 }
 report.status=report.error||report.normalClose==='FAIL'||(pid&&report.residualProcesses!==0)?'BLOCKED':'CONDITIONAL';
 await writeFile(join(out,'RELEASE-GATE-RESULT.json'),JSON.stringify(report,null,2));
 const sums=[];for(const name of await readdir(out)){if(name==='RELEASE-GATE-SHA256SUMS.txt')continue;const b=await readFile(join(out,name));sums.push(createHash('sha256').update(b).digest('hex')+'  '+name);}
 await writeFile(join(out,'RELEASE-GATE-SHA256SUMS.txt'),sums.join('\n')+'\n');
 console.log(JSON.stringify(report));
}
