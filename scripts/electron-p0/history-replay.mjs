import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as asar from '@electron/asar';
if(process.env.RUNNER_ENVIRONMENT!=='github-hosted')throw Error('Disposable runner required');
const [dir,n]=process.argv.slice(2);
const archive=join(dir,'resources','app.asar');
const version='2.0.0-beta.'+n;
assert.equal(JSON.parse(asar.extractFile(archive,'package.json')).version,version);
console.log('Installed',version);
const profile=join(process.env.APPDATA,'BOGUNON-DESK-ELECTRON-P0');
const marker=join(profile,'work-data','history-sentinel');
const path=join(profile,'update-downloads','last-install-result.txt');
if(n==='24'){
 fs.mkdirSync(join(profile,'work-data'),{recursive:true});
 fs.mkdirSync(join(profile,'update-downloads'),{recursive:true});
 fs.writeFileSync(marker,'preserve');
}
assert.equal(fs.readFileSync(marker,'utf8'),'preserve');
fs.writeFileSync(path,'installed:'+version);
fs.writeFileSync(path+'.diagnostics.txt',`state=installed:${version}\ncurrentVersion=2.0.0-beta.${Number(n)-1}\nnextVersion=${version}\n`);
if(n==='26'){
 const target=JSON.parse(fs.readFileSync('electron-p0/package.json')).version;
 const old=await import('data:text/javascript;base64,'+asar.extractFile(archive,'main/update-outcome.js').toString('base64'));
 assert.equal(old.updateOutcome(fs.readFileSync(path,'utf8'),target),'uncertain');
 console.log('Reproduced uncertain from installed release module at',target);
 const stage=join(process.env.RUNNER_TEMP,'manual');
 asar.extractAll(archive,stage);
 for(let i=0;i<2;i++){
  const pkg=join(stage,'package.json');
  fs.writeFileSync(pkg,JSON.stringify({...JSON.parse(fs.readFileSync(pkg)),version:target}));
  for(const file of ['main.mjs','update-outcome.js'])fs.copyFileSync('build/electron-p0-app/main/'+file,join(stage,'main',file));
  const rebuilt=join(process.env.RUNNER_TEMP,'rebuilt'+i+'.asar');
  await asar.createPackage(stage,rebuilt);
  fs.copyFileSync(rebuilt,archive);
  asar.uncacheAll();
  const output=join(process.env.RUNNER_TEMP,'check'+i);
  asar.extractAll(archive,output);
  const {reconcileInstallResult}=await import(pathToFileURL(join(output,'main/update-outcome.js')));
  const running=JSON.parse(asar.extractFile(archive,'package.json')).version;
  assert.equal(await reconcileInstallResult(path,running),undefined);
  assert.ok(fs.existsSync(path+'.resolved'));
  assert.equal(fs.readFileSync(path,'utf8'),'installed:'+version);
  assert.equal(fs.readFileSync(marker,'utf8'),'preserve');
  console.log('Manual ASAR overwrite',i+1,running,'resolved with profile preserved');
 }
}
