import {execFile} from 'node:child_process';
import {cp,mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {promisify} from 'node:util';
import {describe,expect,it} from 'vitest';

const exec=promisify(execFile),repository=resolve(import.meta.dirname,'../../..');
const fixture=async()=>{const root=await mkdtemp(join(tmpdir(),'desk22-staging-')),source=join(root,'source'),repo=join(root,'checkout');await mkdir(join(source,'cli'),{recursive:true});await mkdir(join(source,'wasm'));await mkdir(join(repo,'scripts/desk22'),{recursive:true});await mkdir(join(repo,'electron-p0/resources/document-engine'),{recursive:true});
 await cp(join(repository,'scripts/desk22/stage-document-engine.mjs'),join(repo,'scripts/desk22/stage-document-engine.mjs'));await writeFile(join(repo,'electron-p0/resources/document-engine/package-contract.json'),'{}\n');await writeFile(join(repo,'electron-p0/resources/document-engine/manifest.json'),'tracked old manifest\n');await writeFile(join(source,'cli/genoffice.cjs'),'console.log("fixture")\n');await writeFile(join(source,'cli/package.json'),'{"name":"fixture","version":"1.0.0","license":"MIT"}\n');for(const name of ['pdfium.wasm','rhwp_bg.wasm','hwp5_bg.wasm'])await writeFile(join(source,'wasm',name),name);for(const name of ['LICENSE.txt','NOTICE.txt','LICENSE-UNICODE.txt','THIRD-PARTY-NOTICES.txt'])await writeFile(join(source,name),name);return {root,source,repo,script:join(repo,'scripts/desk22/stage-document-engine.mjs'),target:join(repo,'electron-p0/resources/document-engine')};};

describe('DESK22-B1 reproducible staging',()=>{
 it('succeeds in a clean checkout and repeats with an identical manifest',async()=>{const value=await fixture(),first=JSON.parse((await exec(process.execPath,[value.script,'--source',value.source])).stdout),manifest=await readFile(join(value.target,'manifest.json'),'utf8'),second=JSON.parse((await exec(process.execPath,[value.script,'--source',value.source])).stdout);expect(first.previousManifest).toBe('changed');expect(second.previousManifest).toBe('identical');expect(await readFile(join(value.target,'manifest.json'),'utf8')).toBe(manifest);});
 it('rejects arbitrary targets and preserves a valid target when staging fails',async()=>{const value=await fixture();await exec(process.execPath,[value.script,'--source',value.source]);const manifest=await readFile(join(value.target,'manifest.json'),'utf8');await expect(exec(process.execPath,[value.script,'--source',value.source,'--target',join(value.root,'other')])).rejects.toThrow();await writeFile(join(value.source,'wasm/pdfium.wasm'),'changed');await writeFile(join(value.source,'cli/addon.node'),'native');await expect(exec(process.execPath,[value.script,'--source',value.source])).rejects.toThrow();expect(await readFile(join(value.target,'manifest.json'),'utf8')).toBe(manifest);});
});
