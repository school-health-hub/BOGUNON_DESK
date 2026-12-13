import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const {WorkExitCoordinator}=await import(pathToFileURL(join(process.env.DESK_QA_RUNTIME,'main/work-exit.js')).href);
let seq=1;
class Window extends EventEmitter{
 enabled=true;dead=false;
 constructor(){super();this.webContents=Object.assign(new EventEmitter(),{id:seq++,mainFrame:{},getURL:()=> 'file:///owned.html',isDestroyed:()=>false,send:(channel,id)=>{if(channel==='p0:quit:request')this.emit('request',id);}});}
 isEnabled(){return this.enabled;}setEnabled(value){this.enabled=value;}isDestroyed(){return this.dead;}show(){}focus(){}
 destroy(){this.dead=true;this.emit('closed');}
}
const event=w=>({sender:w.webContents,senderFrame:w.webContents.mainFrame});
const add=(guard,role='tool')=>{const w=new Window();guard.register(w,'file:///owned.html',role);guard.ready(event(w),true);return w;};
test('C01 coordinator: duplicate requests, timeout, cancellation and re-readiness fail closed',async()=>{
 const g=new WorkExitCoordinator(50),w=add(g);
 const pending=g.request();assert.equal(await g.request(),false);assert.equal(await pending,false);assert.equal(w.enabled,true);
 assert.equal(g.canCommit(),false);
 w.on('request',id=>g.answer(event(w),id,true));assert.equal(await g.request(),true);assert.equal(w.enabled,false);assert.equal(g.canCommit(),true);
 w.webContents.emit('render-process-gone');assert.equal(g.canCommit(),false);assert.equal(w.enabled,true);assert.equal(await g.request(),false);
 g.ready(event(w),true);assert.equal(await g.request(),true);g.cancel();assert.equal(w.enabled,true);
});
test('C01 coordinator: participant closure and new-window lease invalidation',async()=>{
 const g=new WorkExitCoordinator(50),one=add(g,'workspace'),two=add(g);
 one.on('request',id=>g.answer(event(one),id,true));two.on('request',id=>g.answer(event(two),id,true));
 assert.equal(await g.request(),true);assert.equal(g.seal(),true);assert.equal(g.prepareNativeQuit(),true);assert.equal(one.enabled,true);assert.equal(two.enabled,true);g.cancel();
 two.destroy();assert.equal(g.status().participants.length,1);assert.equal(await g.request(),true);
 const third=add(g);assert.equal(g.canCommit(),false);assert.equal(one.enabled,true);third.destroy();
 assert.equal(await g.request(),true);g.cancel();
});
test('C01 coordinator: ownership, frame, stale response and transport failure',async()=>{
 const g=new WorkExitCoordinator(50),w=add(g);
 assert.throws(()=>g.ready({sender:{id:999},senderFrame:{}},true));
 assert.throws(()=>g.ready({sender:w.webContents,senderFrame:{}},true));
 assert.throws(()=>g.answer(event(w),'stale',true));
 w.webContents.send=()=>{throw Error('Synthetic transport failure');};
 assert.equal(await g.request(),false);assert.equal(w.enabled,true);
});
test('C01 production wiring retains common guard for normal quit and updater',async()=>{
 const main=await readFile('electron-p0/main/main.mts','utf8'),palette=await readFile('electron-p0/main/desktop-surface-controller.ts','utf8');
 assert(main.includes("quitConsent.register(window,url,'workspace')"));assert(main.includes('registerWorkWindow:(workWindow,workUrl)=>quitConsent.register'));
 assert(main.includes("registerWorkExitHandlers(ipcMain,quitConsent)"));assert(palette.includes('this.ports.registerWorkWindow?.(window,this.paletteUrl)'));
 assert(main.includes('if(!await protectWorkWindows()'));assert(main.includes('if(approved&&quitConsent.canCommit())quit()'));assert(main.includes("if(!quitConsent.seal())throw Error('Work exit approval expired')"));
 assert(!main.includes('let quitGuardReady=false'));assert(main.includes('quitConsent.prepareNativeQuit();if(updateWindow&&!updateWindow.isDestroyed())updateWindow.setEnabled(true);app.quit()'));
 for(const file of ['electron-p0/preload/preload.cts','electron-p0/preload/palette-preload.cts'])assert((await readFile(file,'utf8')).includes("exposeInMainWorld('electronWorkExit'"));
 const modules=['src/official-document/OfficialDocumentWorkspace.tsx','src/inventory-management/InventoryWorkspace.tsx','src/my-finance/FinanceScreen.tsx','src/components/desktop/RecordHelperWorkspacePanel.tsx','src/newsletter/finished/FinishedNewsletterStudio.tsx','electron-p0/renderer/purchase/PurchaseSession.tsx','electron-p0/renderer/local-tasks/LocalTasksPanel.tsx','electron-p0/renderer/local-tasks/LocalTaskComposer.tsx','electron-p0/renderer/local-calendar/LocalCalendarPanel.tsx','electron-p0/renderer/adapters/PersistentMemo.tsx'];
 for(const path of modules)assert((await readFile(path,'utf8')).includes('useUpdateWorkGuard'),path);
 await writeFile('artifacts/electron-host/C01-WIRING.json',JSON.stringify({source:process.env.DESK_QA_SOURCE,modules,wholeProductionMainExecuted:false,normalAndUpdateShareCoordinator:true,nativeInstaller:'NOT RUN'},null,2));
});
