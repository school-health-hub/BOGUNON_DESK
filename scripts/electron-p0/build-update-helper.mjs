import {copyFile,mkdir,mkdtemp} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';

if(process.platform!=='win32')process.exit(0);
const release=process.argv.includes('--release');
await mkdir('build/update-helper',{recursive:true});
const root=await mkdtemp('build/update-helper-build-');
await mkdir(join(root,'src'));
for(const file of ['Cargo.toml','src/main.rs'])await copyFile(join('tools/update-helper',file),join(root,file));
execFileSync('cargo',['build','--manifest-path',join(root,'Cargo.toml'),...(release?['--release']:[])],{stdio:'inherit',env:{...process.env,CARGO_TARGET_DIR:join(process.cwd(),root,'target'),RUSTFLAGS:'-C target-feature=+crt-static'}});
await mkdir('build/update-helper',{recursive:true});
await copyFile(join(root,'target',release?'release':'debug','bogunon-update-helper.exe'),'build/update-helper/bogunon-update-helper.exe');
