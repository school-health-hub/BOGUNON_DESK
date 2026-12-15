import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {lstat, mkdir, readFile, writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {cargoArtifactPath} from '../build-environment.mjs';

const addon = 'chatgpt_main.node';
const pin = 'chatgpt-native-integrity.json';
const target = 'x86_64-pc-windows-msvc';
const crate = 'tools/chatgpt-auth-cli';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const head = () => execFileSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).trim();

function assertProductionPe(bytes) {
  if (bytes.length < 256 || bytes.length > 40 * 1024 * 1024 || bytes.toString('ascii',0,2) !== 'MZ') throw Error('Invalid SUDARI native file');
  const offset = bytes.readUInt32LE(0x3c);
  if (offset > bytes.length - 26 || bytes.readUInt32LE(offset) !== 0x4550 ||
      bytes.readUInt16LE(offset+4) !== 0x8664 || !(bytes.readUInt16LE(offset+22) & 0x2000) ||
      bytes.readUInt16LE(offset+24) !== 0x20b) throw Error('SUDARI requires a Windows x64 DLL');
  for (const marker of ['seedSynthetic','syntheticDispatchCount','sudari-fixture-token']) {
    if (bytes.includes(marker)) throw Error('Synthetic SUDARI native code cannot be staged');
  }
}

export async function verifySudariNativePackage(root='build', requireAppMeta=true) {
  const appDirectory = join(root,'electron-p0-app');
  const pinPath = join(appDirectory,'main',pin);
  const binaryPath = join(root,'chatgpt-main',addon);
  for (const filename of [pinPath,binaryPath]) {
    const info = await lstat(filename);
    if (!info.isFile() || info.isSymbolicLink()) throw Error('Invalid SUDARI native staging path');
  }
  const bytes = await readFile(binaryPath);
  assertProductionPe(bytes);
  const pinData = JSON.parse(await readFile(pinPath,'utf8'));
  const source = head();
  if (pinData.format !== 1 || pinData.sourceSha !== source || pinData.sha256 !== digest(bytes)) throw Error('SUDARI addon pin mismatch');
  const meta = await readFile(join(appDirectory,'build-meta.json'),'utf8').catch(error=>{
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  const appMeta = meta ? JSON.parse(meta) : null;
  if ((requireAppMeta && !appMeta) || (appMeta && (appMeta.sourceSha !== source || appMeta.dirty !== false))) {
    throw Error('SUDARI requires matching clean app and addon sources');
  }
  const builder = JSON.parse(await readFile('electron-p0/builder.json','utf8'));
  if (!builder.asar || !builder.files.includes('main/**') ||
      !builder.win.extraResources.some(item=>item.from==='build/chatgpt-main' && item.to==='chatgpt-main'
        && item.filter.length===1 && item.filter[0]===addon)) throw Error('SUDARI addon or embedded pin excluded by Windows builder');
  return pinData;
}

export async function buildSudariNativePackage(root='build') {
  if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('Use Windows x64 to stage the SUDARI addon');
  if (execFileSync('git',['status','--porcelain','--',crate,'src-tauri/src/chatgpt','electron-p0/ai-image-capabilities.json'],{encoding:'utf8'}).trim()) {
    throw Error('Stage the native module from committed Rust and capability sources');
  }
  execFileSync('cargo',['build','--locked','--manifest-path',crate+'/Cargo.toml','--target',target,'--release',
    '--lib','--no-default-features','--features','native-main'],{stdio:'inherit'});
  const bytes = await readFile(process.env.CARGO_TARGET_DIR ? resolve(process.env.CARGO_TARGET_DIR,target,'release','chatgpt_main.dll') : cargoArtifactPath(crate,[target,'release','chatgpt_main.dll']));
  assertProductionPe(bytes);
  const paths = [join(root,'chatgpt-main'),join(root,'electron-p0-app','main')];
  for (const directory of paths) await mkdir(directory,{recursive:true});
  const provenance = {format:1,sourceSha:head(),sha256:digest(bytes)};
  await writeFile(join(paths[0],addon),bytes);
  await writeFile(join(paths[1],pin),JSON.stringify(provenance,null,2)+'\n');
  return verifySudariNativePackage(root,false);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(await buildSudariNativePackage(process.argv[2]));
}
