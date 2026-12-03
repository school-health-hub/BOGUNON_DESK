import {rm,readFile,writeFile,readdir,mkdir,cp} from 'node:fs/promises';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {auditStore} from '../electron-p0/store-audit.mjs';
const [oldAppRoot,exportRoot,privateRoot]=process.argv.slice(2),root='build/electron-p0-app';
for(const name of await readdir(join(root,'main')))if(/\.test\.js$/.test(name))await rm(join(root,'main',name));
await auditStore(root);
const source=JSON.parse(await readFile(join(root,'build-meta.json'),'utf8'));
if(source.sourceSha!==process.env.GITHUB_SHA||source.dirty)throw Error('Immutable source metadata mismatch');
for(const name of ['purchase-excel-cli','official-document-cli','chatgpt-auth-cli','record-helper-cli','purchase-ocr']){
 await mkdir('build',{recursive:true});
 await cp(join(oldAppRoot,'resources',name),join('build',name),{recursive:true,errorOnExist:true,force:false});
}
const config=JSON.parse(await readFile('electron-p0/builder.json','utf8'));
config.win.extraResources=[];
config.directories.output=join(privateRoot,'store-electron');
config.beforePack='./scripts/electron-p0/check-store-package.cjs';
const configPath=join(privateRoot,'store-builder.json');
await writeFile(configPath,JSON.stringify(config),{flag:'wx'});
// Rebuild the executable/ASAR association with the locked packager; do not swap
// ASAR behind an existing executable or turn off integrity fuses.
execFileSync(process.execPath,['node_modules/electron-builder/cli.js','--config',configPath,'--win','--x64','--dir','--publish','never'],{stdio:'inherit'});
await writeFile(join(exportRoot,'STORE-SOURCE.json'),JSON.stringify({sourceSha:source.sourceSha,dirty:false,channel:'store',finance:false,nativeCliCount:4,automaticMigration:false,storeIdentity:'placeholder',packager:'locked electron-builder directory target'},null,2));
