// Inspect staged emitted files with electron-builder's real matcher. No ASAR/installer.
import assert from 'node:assert/strict';
import {readFile,readdir,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join,posix} from 'node:path';
import {createHash} from 'node:crypto';
import {getMainFileMatchers} from 'app-builder-lib/out/fileMatcher.js';
import ts from 'typescript';
const root=resolve('build/electron-p0-app'),builder=JSON.parse(await readFile('electron-p0/builder.json','utf8'));
const matcher=getMainFileMatchers(root,resolve('artifacts/matcher-only'),v=>v,builder.win,{info:{config:builder,projectDir:process.cwd(),buildResourcesDir:'build',isPrepackedAppAsar:false,debugLogger:{isEnabled:false}}},resolve(builder.directories.output),false)[0].createFilter();
const included=new Set();
async function walk(dir,prefix=''){for(const entry of await readdir(dir,{withFileTypes:true})){const path=join(dir,entry.name),name=posix.join(prefix,entry.name);if(entry.isDirectory())await walk(path,name);else if(matcher(path,await stat(path)))included.add(name);}}
await walk(root);
const queue=['main/main.mjs','preload/preload.cjs','preload/palette-preload.cjs'],seen=new Set(),bare=new Set();
while(queue.length){const file=queue.pop();if(seen.has(file))continue;assert(included.has(file),'Missing selected runtime: '+file);seen.add(file);
const source=ts.createSourceFile(file,await readFile(join(root,file),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
function visit(node){let id;if((ts.isImportDeclaration(node)||ts.isExportDeclaration(node))&&node.moduleSpecifier&&ts.isStringLiteral(node.moduleSpecifier))id=node.moduleSpecifier.text;
if(ts.isCallExpression(node)&&(node.expression.kind===ts.SyntaxKind.ImportKeyword||ts.isIdentifier(node.expression)&&node.expression.text==='require')&&node.arguments.length===1&&ts.isStringLiteral(node.arguments[0]))id=node.arguments[0].text;
if(id?.startsWith('.'))queue.push(posix.normalize(posix.join(posix.dirname(file),id)));else if(id&&!id.startsWith('node:')&&id!=='electron')bare.add(id);ts.forEachChild(node,visit);}visit(source);}
assert.deepEqual([...bare],[],'Unshipped Main package dependencies');
for(const file of ['task-links.js','newsletter-zod.js','finished-newsletter-protocol.js','main/sudari-settings.js','main/sudari-fullscreen.js','main/finished-newsletter-ipc.js','main/finished-newsletter.js'])assert(seen.has(file),file);
const bundled=await readFile(join(root,'main/finished-newsletter.js'),'utf8');assert(!/from\s*['"]pdf-lib['"]/.test(bundled));
const {FinishedNewsletterStore}=await import('../../../build/electron-p0-app/main/finished-newsletter.js');
assert.equal(typeof FinishedNewsletterStore,'function');
const {z}=await import('../../../build/electron-p0-app/newsletter-zod.js');
const {newsletterAiBaselineSchema}=await import('../../../build/electron-p0-app/newsletter-ai-protocol.js');
const invalid=newsletterAiBaselineSchema.safeParse({});assert(!invalid.success&&invalid.error instanceof z.ZodError,'Shared ZodError identity');
const assetNames=['all-done','focus','goodbye','greeting','idle','reminder','success','update','urgent'],sprites={};
for(const name of assetNames){const original=await readFile('electron-p0/renderer/palette/sudari/assets/'+name+'.png');const hash=createHash('sha256').update(original).digest('hex');let found=false;
for(const file of included){if(!file.startsWith('renderer/')||!file.endsWith('.png'))continue;if(createHash('sha256').update(await readFile(join(root,file))).digest('hex')===hash){found=true;break;}}
assert(found,'Sprite not present byte-for-byte: '+name);sprites[name]=hash;}
const settings=await readFile(join(root,'main/sudari-settings.js'),'utf8'),preload=await readFile(join(root,'preload/palette-preload.cjs'),'utf8');
const sudariProtocolRuntimeReferenced=/from\s*['"].*sudari-protocol/.test(settings+preload);
assert.equal(sudariProtocolRuntimeReferenced,false,'Review runtime protocol dependency before adding root whitelist');
await mkdir('artifacts/beta18',{recursive:true});
const result={scope:'Emitted dependency graph + actual builder matcher; NO ASAR/EXE',source:process.env.GITHUB_SHA,modules:seen.size,bareDependencies:[...bare],pdfRuntimeImport:'PASS',sudariProtocolRuntimeReferenced,sprites,packaging:'HOLD'};
await writeFile('artifacts/beta18/RUNTIME.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
