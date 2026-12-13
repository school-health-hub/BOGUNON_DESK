import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {getMainFileMatchers} from 'app-builder-lib/out/fileMatcher.js';
const root=process.env.DESK_QA_RUNTIME,source=process.env.DESK_QA_SOURCE;
const {ChatGptService,createChatGptHandlers}=await import(pathToFileURL(join(root,'main/chatgpt-service.js')).href);
const {ChatGptError}=await import(pathToFileURL(join(root,'main/chatgpt-process.js')).href);
test('D02 ChatGPT actual service/handler classification with synthetic runner',async()=>{
 const accountId='a'.repeat(64),state={accountId,connection:{status:'connected',planUsageEnabled:true,showPlanUsageNotice:false}};
 const rows=[];
 async function fixture(code){
  const runner={available:true,dispose(){},async flush(){},async run(r){if(r.action==='generate')throw new ChatGptError(code);return r.action==='models'?{state,models:[{slug:'gpt-4.1-mini',displayName:'합성 모델'}]}:state;}};
  const service=new ChatGptService(runner,async()=>true),owner={mainFrame:{},getURL:()=> 'file:///qa-only.html'},event={sender:owner,senderFrame:owner.mainFrame};
  const handlers=createChatGptHandlers(owner,owner.getURL(),service);
  return {service,handlers,event};
 }
 const missing=await fixture('authentication');const noSetup=await missing.handlers.generate(missing.event,{tool:'official-document',prompt:'합성 공문'});
 assert.equal(noSetup.error.diagnostic.code,'NOT_CONFIGURED');
 for(const [native,code] of [['authentication','AUTH'],['permissionDenied','AUTH'],['usageLimitExceeded','LIMIT'],['connection','NETWORK'],['timeout','TIMEOUT'],['invalidResponse','RESPONSE_FORMAT']]){
  const f=await fixture(native);await f.service.signIn();await f.service.refreshModels();
  const result=await f.handlers.generate(f.event,{tool:'official-document',prompt:'합성 공문'});
  assert.equal(result.ok,false);assert.equal(result.error.diagnostic.code,code);assert.match(result.error.diagnostic.requestId,/^[0-9a-f-]{36}$/);
  assert(!JSON.stringify(result).includes(accountId));rows.push({native,result});f.service.dispose();
 }
 await writeFile('artifacts/electron-host/D02-CHATGPT-HANDLERS.json',JSON.stringify({source,transport:'Synthetic runner and sender; NOT Electron IPC or actual ChatGPT',rows},null,2));
});
test('D02 diagnostic helper selected by real packaging matcher, all existing config retained',async()=>{
 const root=resolve('build/electron-p0-app'),builder=JSON.parse(await readFile('electron-p0/builder.json','utf8'));
 const baseline=JSON.parse(execFileSync('git',['show','9a2654921c6a383b72addf2b55be6b31b1326534:electron-p0/builder.json'],{encoding:'utf8'}));
 assert.deepEqual({...builder,files:baseline.files},baseline);
 assert.deepEqual(builder.files.filter(p=>p!=='ai-failure.js'),baseline.files);
 const filter=getMainFileMatchers(root,resolve('artifacts/matcher-only'),v=>v,builder.win,{info:{config:builder,projectDir:process.cwd(),buildResourcesDir:'build',isPrepackedAppAsar:false,debugLogger:{isEnabled:false}}},resolve(builder.directories.output),false)[0].createFilter();
 const files=['ai-failure.js','main/ai-service.js','main/ai-network.js','main/chatgpt-service.js','preload/preload.cjs'];
 for(const f of files)assert(filter(join(root,f),await stat(join(root,f))),f+' must ship');
 await writeFile('artifacts/electron-host/D02-RUNTIME-CONTRACT.json',JSON.stringify({source,files,selected:true,otherBuilderConfigUnchanged:true,installerBuilt:false},null,2));
});
