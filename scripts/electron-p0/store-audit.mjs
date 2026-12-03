import {readFile,readdir,lstat,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
export async function auditStore(root){
 const main=await readFile(join(root,'main/main.mjs'),'utf8');
 const preload=await readFile(join(root,'preload/preload.cjs'),'utf8');
 assert(!main.includes("import('./finance-feature.js')")&&!main.includes('import("./finance-feature.js")'));
 assert(!preload.includes('p2:finance:'),'Finance IPC string remains in Store preload');
 const files=[];async function walk(dir){for(const name of await readdir(dir)){const path=join(dir,name);if((await lstat(path)).isDirectory())await walk(path);else files.push(path);}}await walk(root);
 assert(!files.some(p=>/[\\/]finance(?:-|[\\/])|FinanceHost|my-finance/i.test(p)),'Finance emitted payload remains');
 const captured={},calls=[];
 const electron={contextBridge:{exposeInMainWorld:(key,value)=>{captured[key]=value;}},ipcRenderer:{invoke:async(...args)=>{calls.push(args[0]);return {};},on(){},send(){},removeListener(){}},webUtils:{}};
 const context={exports:{},require:id=>{assert.equal(id,'electron');return electron;},process:{sandboxed:true,contextIsolated:true},console};
 vm.runInNewContext(preload,context);
 assert(!Object.hasOwn(captured.electronWork,'finance'));
 for(const key of ['account','events','tasks','officialDocument','purchase','workFolders','memo','educationVideo'])assert(captured.electronWork[key],key+' missing');
 for(const key of ['electronGoogleCalendar','electronBogunonCalendar','electronInstructorFiles','electronWorkspace'])assert(captured[key],key+' missing');
 for(const action of ['check','download','install','cancel'])await assert.rejects(captured.electronP0.updates[action]());
 assert(!calls.some(c=>c.startsWith('p0:update:')));
 const config=JSON.parse(await readFile(join(root,'update-config.json'),'utf8'));assert.equal(config.enabled,false);
 return {status:'PASS',scope:'BUILT PRELOAD VM AND PAYLOAD',financeBridgeAbsent:true,financeFilesAbsent:true,nsisUpdateCallsBlocked:true,otherBridgesPreserved:true,fileCount:files.length};
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/store-audit.mjs')){
 const result=await auditStore(process.argv[2]);if(process.argv[3])await writeFile(process.argv[3],JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
