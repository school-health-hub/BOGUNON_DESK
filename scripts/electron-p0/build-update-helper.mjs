import {copyFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {cargoArtifactPath} from '../build-environment.mjs';

if(process.platform!=='win32')process.exit(0);
const release=process.argv.includes('--release');
execFileSync('cargo',['build','--locked','--manifest-path','tools/update-helper/Cargo.toml',...(release?['--release']:[])],{stdio:'inherit',env:{...process.env,RUSTFLAGS:'-C target-feature=+crt-static'}});
await mkdir('build/update-helper',{recursive:true});
await copyFile(cargoArtifactPath('tools/update-helper',[release?'release':'debug','bogunon-update-helper.exe']),'build/update-helper/bogunon-update-helper.exe');
