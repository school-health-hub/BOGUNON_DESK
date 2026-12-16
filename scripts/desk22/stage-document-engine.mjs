import {createHash} from 'node:crypto';
import {cp,mkdir,readFile,readdir,rm,stat,writeFile} from 'node:fs/promises';
import {basename,dirname,join,relative,resolve,sep} from 'node:path';

const ENGINE_VERSION='0.14.2';
const SOURCE_SHA='bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91';
const WASM=['pdfium.wasm','rhwp_bg.wasm','hwp5_bg.wasm'];
const LICENSES=['LICENSE.txt','NOTICE.txt','LICENSE-UNICODE.txt','THIRD-PARTY-NOTICES.txt'];
const args=new Map();
for(let i=2;i<process.argv.length;i+=2)args.set(process.argv[i],process.argv[i+1]);
const source=resolve(args.get('--source')??'');
const target=resolve(args.get('--target')??'electron-p0/resources/document-engine');
if(!args.get('--source'))throw Error('usage: --source <extracted resources> [--target <path>]');

const sha256=async path=>createHash('sha256').update(await readFile(path)).digest('hex');
const walk=async root=>{
 const result=[];
 for(const entry of await readdir(root,{withFileTypes:true})){
  const path=join(root,entry.name);
  if(entry.isSymbolicLink())throw Error(`symbolic link rejected: ${path}`);
  if(entry.isDirectory())result.push(...await walk(path));
  else if(entry.isFile())result.push(path);
 }
 return result;
};
const exists=async path=>stat(path).then(()=>true,()=>false);
for(const path of [join(source,'cli','genoffice.cjs'),...WASM.map(x=>join(source,'wasm',x)),...LICENSES.map(x=>join(source,x))])if(!await exists(path))throw Error(`required source missing: ${path}`);
for(const name of ['cli','wasm','licenses'])await rm(join(target,name),{recursive:true,force:true});
await mkdir(target,{recursive:true});
await cp(join(source,'cli'),join(target,'cli'),{recursive:true,errorOnExist:true,force:false});
await mkdir(join(target,'wasm'),{recursive:true});
await mkdir(join(target,'licenses'),{recursive:true});
for(const name of WASM)await cp(join(source,'wasm',name),join(target,'wasm',name),{errorOnExist:true,force:false});
for(const name of LICENSES)await cp(join(source,name),join(target,'licenses',name),{errorOnExist:true,force:false});

const files=(await walk(target)).filter(path=>basename(path)!=='manifest.json'&&basename(path)!=='package-contract.json');
const forbidden=files.filter(path=>path.endsWith('.node')||['electron.exe','node.exe','electron','node'].includes(basename(path).toLowerCase()));
if(forbidden.length)throw Error(`forbidden native/runtime files: ${forbidden.join(', ')}`);
const entries=[];
for(const path of files.sort()){
 const info=await stat(path);entries.push({path:relative(target,path).split(sep).join('/'),bytes:info.size,sha256:await sha256(path)});
}
const manifest={schema:1,engine:'ieumoffice-document-engine',version:ENGINE_VERSION,sourceSha:SOURCE_SHA,asset:{name:`IeumOffice-Setup-${ENGINE_VERSION}.exe`,sha256:'f5a1929768f154cc4ce263719a5196d3ce6f58abf7a7135a6543353593e5a487'},runtime:{strategy:'process.execPath + ELECTRON_RUN_AS_NODE=1',bundledRuntime:false,nativeAddons:false},features:{readHwp:true,readHwpx:true,createHwpx:true,editHwpxCopy:true,pdf:false,docx:false,xlsx:false,pptx:false},files:entries,totalBytes:entries.reduce((n,x)=>n+x.bytes,0),fileCount:entries.length};
await writeFile(join(target,'manifest.json'),`${JSON.stringify(manifest,null,2)}\n`,{flag:'wx'});

const packages=[];
for(const path of files.filter(path=>basename(path)==='package.json')){
 try{const value=JSON.parse(await readFile(path,'utf8'));if(value.name&&value.version)packages.push({SPDXID:`SPDXRef-Package-${packages.length+1}`,name:value.name,versionInfo:String(value.version),licenseConcluded:'NOASSERTION',licenseDeclared:typeof value.license==='string'?value.license:'NOASSERTION',downloadLocation:'NOASSERTION',filesAnalyzed:false});}catch{}
}
const sbom={spdxVersion:'SPDX-2.3',dataLicense:'CC0-1.0',SPDXID:'SPDXRef-DOCUMENT',name:'BOGUNON-DESK-document-engine-subset',documentNamespace:`https://school-health-hub.github.io/spdx/document-engine/${SOURCE_SHA}`,creationInfo:{created:'2026-12-16T00:00:00Z',creators:['Tool: scripts/desk22/stage-document-engine.mjs']},packages:[{SPDXID:'SPDXRef-Package-IeumOffice',name:'IeumOffice CLI subset',versionInfo:ENGINE_VERSION,licenseConcluded:'Apache-2.0',licenseDeclared:'Apache-2.0',downloadLocation:`git+https://github.com/pblsketch/ieumoffice@${SOURCE_SHA}`,filesAnalyzed:true},...packages]};
const report=resolve(target,'../../../reports/desk22-b/SBOM.spdx.json');await mkdir(dirname(report),{recursive:true});await writeFile(report,`${JSON.stringify(sbom,null,2)}\n`);
console.log(JSON.stringify({target,fileCount:manifest.fileCount,totalBytes:manifest.totalBytes,sha256:await sha256(join(target,'manifest.json')),sbomPackages:packages.length+1}));
