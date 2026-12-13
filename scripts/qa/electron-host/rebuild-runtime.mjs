import {execFileSync} from 'node:child_process';
import {readFile,writeFile,readdir,rm,cp,mkdir,copyFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
const run=args=>execFileSync(process.execPath,args,{stdio:'inherit'});
const root=resolve(process.env.DESK_QA_RUNTIME),source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(!root.startsWith(resolve(process.env.RUNNER_TEMP,'desk-electron-devhost')+'\\'))throw Error('Owned current runtime required');
run(['node_modules/typescript/bin/tsc','-p','electron-p0/tsconfig.json']);
run(['scripts/electron-p0/bundle-newsletter-validation.mjs']);
run(['scripts/electron-p0/bundle-finished-newsletter.mjs']);
const {build}=await import('vite');
await build({configFile:false,publicDir:false,logLevel:'warn',build:{target:'node24',outDir:'build/electron-p0-app',emptyOutDir:false,copyPublicDir:false,minify:false,lib:{entry:'electron-p0/workspace-health-protocol.ts',formats:['es'],fileName:()=> 'workspace-health-protocol.js'}}});
const output=resolve('build/electron-p0-app');
// Remove only this newly created QA runtime. No baseline Main JS fallback is allowed.
await rm(root,{recursive:true});await mkdir(root,{recursive:true});
for(const entry of await readdir(output,{withFileTypes:true})){
 if(entry.isDirectory()&&['main','preload'].includes(entry.name)||entry.isFile()&&entry.name.endsWith('.js'))await cp(join(output,entry.name),join(root,entry.name),{recursive:true});
}
await rm(join(root,'main/main.mjs'));
await copyFile('electron-p0/ai-image-capabilities.json',join(root,'ai-image-capabilities.json'));
await writeFile(join(root,'package.json'),JSON.stringify({type:'module',private:true,name:'current-stabilization-test-runtime'}));
const sha=async p=>createHash('sha256').update(await readFile(p)).digest('hex');
const paths=["electron-p0/main/work-exit.ts","electron-p0/main/main.mts","electron-p0/main/desktop-surface-controller.ts","electron-p0/preload/preload.cts","electron-p0/preload/palette-preload.cts","electron-p0/renderer/bridge.d.ts","electron-p0/renderer/P0App.tsx","electron-p0/renderer/palette/PaletteApp.tsx","electron-p0/renderer/local-tasks/LocalTaskComposer.tsx","electron-p0/renderer/local-calendar/LocalCalendarPanel.tsx","electron-p0/renderer/adapters/PersistentMemo.tsx","electron-p0/renderer/purchase/PurchaseSession.tsx","electron-p0/renderer/purchase/PurchaseImportControls.tsx","electron-p0/renderer/purchase/PurchaseImageImport.tsx","electron-p0/renderer/purchase/components/desktop/PurchaseHelperPanel.tsx","src/components/workspace/UpdateWorkGuard.ts","src/components/workspace/RendererExitGuard.ts","src/newsletter/NewsletterStudio.tsx","src/my-finance/FinanceScreen.tsx"];
const emitted=['main/work-exit.js','preload/palette-preload.cjs','protocol.js','ai-failure.js','main/ai-network.js','main/ai-service.js','main/chatgpt-service.js','preload/preload.cjs'];
const proof={source,mode:'fresh TypeScript Main + current React Renderer; NOT baseline ASAR JS',legacyArtifactUsage:'native CLI resource bytes only; old Main runtime replaced',sources:await Promise.all(paths.map(async path=>({path,sha256:await sha(path)}))),emitted:await Promise.all(emitted.map(async path=>({path,sha256:await sha(join(root,path))})))};
await writeFile(join(root,'current-module-provenance.json'),JSON.stringify(proof,null,2));
await writeFile('artifacts/electron-host/CURRENT-MODULE-PROVENANCE.json',JSON.stringify(proof,null,2));
await writeFile(process.env.GITHUB_ENV,'DESK_QA_SOURCE='+source+'\n',{flag:'a'});
console.log('Fresh current-source Main modules and Preload emitted; production entry/configs excluded.');
