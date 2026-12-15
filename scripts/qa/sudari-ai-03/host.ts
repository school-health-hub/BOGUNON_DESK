import {app,BrowserWindow} from 'electron';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash,randomUUID} from 'node:crypto';
import {mkdir,mkdtemp,writeFile,readFile,rename} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {AiService} from '../../../electron-p0/main/ai-service.js';
import {ChatGptService} from '../../../electron-p0/main/chatgpt-service.js';
import {ChatGptProcess,type ChatGptRunner} from '../../../electron-p0/main/chatgpt-process.js';
import {bindChatGptNative,loadChatGptNative,type ChatGptNativeBinding} from '../../../electron-p0/main/chatgpt-native.js';
import {openLowWriter} from '../../../electron-p0/main/low-writer.js';
import type {SudariPlanApproval} from '../../../electron-p0/main/sudari-chatgpt-approval.js';

const answer = '수다리 합성 작성 결과';
const delay = (ms:number) => new Promise(done=>setTimeout(done,ms));

async function run() {
  assert.equal(process.type,'browser');
  assert.equal(app.isPackaged,false);
  const root=resolve(process.env.SUDARI_QA_ROOT!);
  const out=join(root,'evidence');
  await mkdir(out,{recursive:true});
  const profile=await mkdtemp(join(tmpdir(),'sudari-ai03-'));
  app.setPath('userData',profile);
  const credentialRoot=join(profile,'credentials');
  const binding=createRequire(import.meta.url)(join(root,'synthetic.node')) as ChatGptNativeBinding & {
    seedSynthetic(root:string,subject:string):string;
    syntheticDispatchCount():number;
  };
  assert.equal(binding.isSynthetic(),true);
  const realBinding=createRequire(import.meta.url)(join(root,'production.node')) as ChatGptNativeBinding;
  assert.equal(realBinding.isSynthetic(),false);
  assert.equal('seedSynthetic' in realBinding,false);
  assert.equal('syntheticDispatchCount' in realBinding,false);
  const productionBytes=await readFile(join(root,'production.node'));
  const digest=(data:Buffer|string)=>createHash('sha256').update(data).digest('hex');
  assert.equal(loadChatGptNative(join(root,'missing'),credentialRoot,digest(productionBytes)),null);
  if(process.platform==='win32'){
    const fixtureResources=join(root,'resources');
    const addonDir=join(fixtureResources,'chatgpt-main');
    await mkdir(addonDir,{recursive:true});
    const addon=join(addonDir,'chatgpt_main.node');
    await writeFile(addon,'invalid addon');
    assert.equal(loadChatGptNative(fixtureResources,credentialRoot,digest('invalid addon')),null);
    await writeFile(addon,await readFile(join(root,'synthetic.node')));
    assert.equal(loadChatGptNative(fixtureResources,credentialRoot,digest(productionBytes)),null);
    const realResources=join(root,'production-resource');
    await mkdir(join(realResources,'chatgpt-main'),{recursive:true});
    await writeFile(join(realResources,'chatgpt-main/chatgpt_main.node'),await readFile(join(root,'production.node')));
    assert.ok(loadChatGptNative(realResources,credentialRoot,digest(productionBytes)));
  }
  const accountId=binding.seedSynthetic(credentialRoot,'synthetic-account');
  const state={connection:{status:'connected',planUsageEnabled:true,showPlanUsageNotice:false},accountId};
  if(process.platform==='win32'){
    const auth= new ChatGptProcess(join(root,'chatgpt-auth-cli.exe'),credentialRoot,async()=>{throw Error('Unexpected browser');});
    const result=await auth.run({action:'state'},new AbortController().signal) as typeof state;
    assert.equal(result.accountId,accountId);
    assert.equal(result.connection.planUsageEnabled,true);
    for(const name of ['chatgpt-auth.bin','chatgpt-registration.bin']){
      assert.equal((await readFile(join(credentialRoot,name))).includes('synthetic-account'),false);
      assert.equal((await readFile(join(credentialRoot,name))).includes('sudari-fixture-token'),false);
    }
  }
  const runner:ChatGptRunner={available:true,async run(request){
    if(request.action==='models')return {models:[{slug:'fixture',displayName:'Fixture'}],state};
    assert.equal(request.action,'state');
    return state;
  },dispose(){},async flush(){}};
  let approved:SudariPlanApproval|undefined;
  let holdLate:Promise<void>|undefined;
  const native=bindChatGptNative(binding,credentialRoot);
  const chat=new ChatGptService(runner,async()=>{throw Error('Unexpected legacy review');},{
    async generate(approval,generation,model,signal){
      approved=approval;
      const text=await native.generate(approval,generation,model,signal);
      await holdLate;
      return text;
    },
  });
  let apiCalls=0;
  const ai=new AiService({
    vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{},clear:async()=>{}},
    fetch:async()=>{apiCalls++;throw Error('Unexpected API fallback');},
    readClipboard:async()=>'',clearClipboard:async()=>{},reviewKey:async()=>false,reviewSend:async()=>false,
  });
  await app.whenReady();
  await chat.refreshModels();
  const parent=new BrowserWindow({show:false});
  let ready!:()=>void;
  const loaded=new Promise<void>(resolve=>ready=resolve);
  const lifetime=openLowWriter(parent,ai,join(root,'preload.cjs'),{kind:'text'},{
    available:()=>true,onReady:async()=>ready(),assistant:{
      chat,chatState:()=>chat.status(),allowed:async()=>true,notice:async()=>({text:'',count:0}),navigate(){},
    },
  });
  await Promise.race([loaded,lifetime.then(()=>{throw Error('Assistant closed before ready');})]);
  const win=parent.getChildWindows()[0];
  const evaluate=(code:string)=>win.webContents.executeJavaScript(code);
  const wait=async(code:string)=>{
    for(let n=0;n<160;n++){if(await evaluate(code))return;await delay(30);}
    throw Error('Timed out: '+code);
  };
  await wait("!document.getElementById('provider').hidden");
  await evaluate(`(()=>{const p=document.getElementById('provider');p.value='chatgpt';p.dispatchEvent(new Event('change'));const input=document.getElementById('brief');input.value='보건실 행사 안내 문구를 작성해 주세요.';input.dispatchEvent(new Event('input'));document.getElementById('generate').click();})()`);
  await wait(`document.getElementById('result').textContent === ${JSON.stringify(answer)}`);
  assert.equal(binding.syntheticDispatchCount(),1);
  assert.equal(apiCalls,0);
  assert.ok(approved);
  await evaluate('document.fonts.ready.then(()=>true)');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.sudari-avatar')).backgroundImage.startsWith('url(')"),true);
  await writeFile(join(out,'assistant-result.png'),(await win.webContents.capturePage()).toPNG());
  const original=approved;
  const mutate=(changes:Partial<SudariPlanApproval>={})=>({...original,requestId:randomUUID(),expiresAtMs:Date.now()+10_000,...changes});
  const invoke=async(value:SudariPlanApproval,generation=value.generation,model=value.model)=>
    binding.generateApproved(credentialRoot,JSON.stringify(value),generation,model);
  await assert.rejects(invoke(original));
  await assert.rejects(invoke(mutate({expiresAtMs:Date.now()-1})));
  await assert.rejects(invoke(mutate({body:original.body+' '})));
  const changedPayload=original.body.replace('"store":false','"store":true');
  await assert.rejects(invoke(mutate({body:changedPayload,bodySha256:createHash('sha256').update(changedPayload).digest('hex')})));
  await assert.rejects(invoke(mutate(),original.generation+1));
  await assert.rejects(invoke(mutate(),original.generation,'different-model'));
  const replacement=join(profile,'replacement');
  binding.seedSynthetic(replacement,'different-account');
  await rename(credentialRoot,join(profile,'previous'));
  await rename(replacement,credentialRoot);
  await assert.rejects(invoke(mutate()));
  await rename(credentialRoot,replacement);
  await rename(join(profile,'previous'),credentialRoot);
  const protectedFile=join(credentialRoot,'chatgpt-auth.bin');
  const saved=await readFile(protectedFile);
  await writeFile(protectedFile,Buffer.alloc(65_537));
  try{await assert.rejects(invoke(mutate()),/storage/);}finally{await writeFile(protectedFile,saved);}
  const cancelled=new AbortController();
  cancelled.abort();
  await assert.rejects(native.generate(mutate(),original.generation,original.model,cancelled.signal),/cancelled/);
  assert.equal(binding.syntheticDispatchCount(),1);
  assert.equal(apiCalls,0);
  // A native request already counted at the transport must not return after cancel.
  const running=mutate();
  const dispatched=invoke(running);
  const cancellation=assert.rejects(dispatched,/cancelled/);
  for(let n=0;n<120&&binding.syntheticDispatchCount()!==2;n++)await delay(10);
  assert.equal(binding.syntheticDispatchCount(),2);
  binding.cancelApproved(running.requestId);
  await cancellation;

  // Independently simulate delivery of a completed response after the UI has canceled.
  let releaseLate!:()=>void;
  holdLate=new Promise(resolve=>releaseLate=resolve);
  await evaluate(`(()=>{document.getElementById('next').click();const input=document.getElementById('brief');input.value='두 번째 합성 문구';input.dispatchEvent(new Event('input'));document.getElementById('generate').click();})()`);
  for(let n=0;n<120&&binding.syntheticDispatchCount()!==3;n++)await delay(10);
  assert.equal(binding.syntheticDispatchCount(),3);
  await delay(550);
  await evaluate("document.getElementById('cancel').click()");
  await wait("document.getElementById('notice').textContent.includes('취소')");
  releaseLate();
  await delay(80);
  assert.equal(await evaluate("document.getElementById('result-screen').hidden"),true);
  assert.equal(apiCalls,0);
  parent.destroy();
  await lifetime;
  chat.dispose();
  ai.dispose();
  await writeFile(join(out,'RESULTS.json'),JSON.stringify({
    status:'PASS',source:process.env.GITHUB_SHA??null,platform:process.platform,electron:process.versions.electron,
    actualLowWriter:true,normalRequestDispatches:1,syntheticDispatches:3,externalInference:0,apiFallbacks:apiCalls,
    unsafeCredentialFileRejected:'PASS',dpapiCliFormat:process.platform==='win32'?'PASS':'NOT RUN',
    replayExpiryPayloadModelGenerationAndAccountRejection:'PASS',preDispatchCancel:'PASS',inFlightCancel:'PASS',lateResponseDiscard:'PASS',
  },null,2));
}

const timeout=setTimeout(()=>{console.error('SUDARI Native QA timed out');app.exit(1);},60_000);
void run().then(()=>{clearTimeout(timeout);app.exit(0);},error=>{console.error(error);app.exit(1);});
