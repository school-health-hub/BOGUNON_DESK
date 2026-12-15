import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp,readFile,writeFile,stat,rm,cp} from 'node:fs/promises';
import {dirname,join,normalize,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createPackage,listPackage,extractFile} from '@electron/asar';
import {getMainFileMatchers} from 'app-builder-lib/out/fileMatcher.js';
import {verifySudariNativePackage} from '../../electron-p0/sudari-native-package.mjs';

const approvedSource='033052617b320c08a87a9dd3d109b8e74e4434bf';
const approvedHash='f64edff46c75306ba40c9b66211fc25f1824eee8b4037bad49875d442d407073';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const version=JSON.parse(await readFile('electron-p0/package.json','utf8')).version;
assert.equal(version,'2.0.0-beta.23');
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
execFileSync('git',['diff','--exit-code',approvedSource,'HEAD','--','tools/chatgpt-auth-cli','src-tauri/src/chatgpt','electron-p0/ai-image-capabilities.json']);
const evidence=resolve(process.argv[2]);
const original=JSON.parse(await readFile(join(evidence,'chatgpt-native-integrity.json'),'utf8'));
const addon=await readFile(join(evidence,'chatgpt_main.node'));
assert.equal(original.sourceSha,approvedSource);
assert.equal(original.sha256,approvedHash);
assert.equal(digest(addon),approvedHash);
const root=await mkdtemp(join(tmpdir(),'sudari-beta23-contract-'));
try{
  const app=join(root,'electron-p0-app');
  const metadata={sourceSha:head,dirty:false};
  // Rebind the approved unchanged Rust bytes in disposable staging, outside any release output.
  const pin={format:1,sourceSha:head,sha256:approvedHash};
  const files={
    'build-meta.json':JSON.stringify(metadata),
    'package.json':JSON.stringify({version}),
    'main/chatgpt-native-integrity.json':JSON.stringify(pin),
    'main/main.mjs':await readFile('build/electron-p0-app/main/main.mjs'),
    'main/sudari-assets/pacifico-Pacifico-Regular.ttf':await readFile('scripts/qa/sudari-ux-03/fonts/pacifico-Pacifico-Regular.ttf'),
    'main/sudari-assets/pacifico-OFL.txt':await readFile('scripts/qa/sudari-ux-03/fonts/pacifico-OFL.txt'),
    'scripts/qa/sudari-live-01/host.mjs':'fixture must be excluded',
    'tools/chatgpt-auth-cli/src/synthetic-transport.rs':'fixture must be excluded',
  };
  for(const [name,data] of Object.entries(files)){
    await mkdir(dirname(join(app,name)),{recursive:true});
    await writeFile(join(app,name),data);
  }
  const addonPath=join(root,'chatgpt-main','chatgpt_main.node');
  await mkdir(dirname(addonPath),{recursive:true});
  await writeFile(addonPath,addon);
  await verifySudariNativePackage(root);
  await writeFile(join(app,'build-meta.json'),JSON.stringify({...metadata,dirty:true}));
  await assert.rejects(verifySudariNativePackage(root),/matching clean app/);
  await writeFile(join(app,'build-meta.json'),JSON.stringify(metadata));
  const changed=Buffer.from(addon);
  changed[changed.length-1]^=1;
  await writeFile(addonPath,changed);
  await assert.rejects(verifySudariNativePackage(root),/pin mismatch/);

  const config=JSON.parse(await readFile('electron-p0/builder.json','utf8'));
  const matchers=getMainFileMatchers(app,join(root,'destination'),value=>value,config.win,
    {info:{config,projectDir:process.cwd(),buildResourcesDir:'build',isPrepackedAppAsar:false,debugLogger:{isEnabled:false}}},resolve(config.directories.output),false);
  assert.equal(matchers.length,1);
  const include=matchers[0].createFilter();
  const staging=join(root,'asar-input');
  for(const name of Object.keys(files)){
    const file=join(app,name);
    if(!include(file,await stat(file)))continue;
    await mkdir(dirname(join(staging,name)),{recursive:true});
    await cp(file,join(staging,name));
  }
  const archive=join(root,'contract-only.asar');
  await createPackage(staging,archive);
  const names=listPackage(archive).map(name=>name.replaceAll('\\','/').replace(/^\//,''));
  for(const name of ['main/chatgpt-native-integrity.json','main/sudari-assets/pacifico-Pacifico-Regular.ttf','main/sudari-assets/pacifico-OFL.txt']){
    assert(names.includes(name),name);
    assert(Buffer.from(extractFile(archive,normalize(name))).equals(Buffer.from(files[name])),name);
  }
  assert(!names.some(name=>/sudari-live|synthetic-transport|\.node$/.test(name)));
  const main=extractFile(archive,normalize('main/main.mjs')).toString('utf8');
  assert.match(main,/app\.isPackaged\s*\?\s*readChatGptAddonDigest\(app\.getAppPath\(\)\)/);
  assert.doesNotMatch(main,/BOGUNON-SUDARI-LIVE-01|request-used\.json|보건실 운영시간 안내 문구를 한 문장으로 써 주세요\./);
  console.log(JSON.stringify({status:'PASS',source:head,nativeReusedFrom:approvedSource,addonSha256:approvedHash,
    builderResource:'chatgpt-main/chatgpt_main.node',embeddedPin:true,dirtyAndTamperedRejected:true,wordmark:'Pacifico',installer:'NOT RUN',realInference:'NOT RUN'}));
}finally{await rm(root,{recursive:true,force:true});}
