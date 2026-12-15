import {app,BrowserWindow,ipcMain,session} from 'electron';
import {strict as assert} from 'node:assert';
import {readFile,writeFile,mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {sudariArtworkCss} from '../../../electron-p0/main/sudari-assistant-assets';
import {sudariAssistantHtml} from '../../../electron-p0/main/sudari-assistant-html';
import {assertSudariProvider,sudariProviderStates,type SudariChatState} from '../../../electron-p0/main/sudari-provider-state';
import {SudariUpdateCard} from '../../../electron-p0/renderer/palette/sudari/UpdateCard';
import type {SudariProviderState} from '../../../electron-p0/low-writer-protocol';

async function runFixture(){
  if(app.isPackaged||process.env.SUDARI_FIXTURE!=='1'||app.commandLine.hasSwitch('no-sandbox'))throw Error('Sandboxed synthetic Electron only');
  app.setPath('userData',await mkdtemp(join(tmpdir(),'sudari-ux03-')));
  const out=resolve(process.env.SUDARI_EVIDENCE??'artifacts/sudari-ux-03/screens');
  await mkdir(out,{recursive:true});
  await app.whenReady();
  const isolated=session.fromPartition('sudari-ux03');
  let outbound=0,implicitFallbacks=0,requests=0;
  isolated.webRequest.onBeforeRequest((details,callback)=>{const allowed=details.url.startsWith('data:');if(!allowed)outbound++;callback({cancel:!allowed});});
  isolated.setPermissionRequestHandler((_contents,_permission,done)=>done(false));
  const bootDeadline=setTimeout(()=>{console.error('Electron QA timeout');app.exit(1);},60000);
  const window=new BrowserWindow({show:false,width:360,height:392,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false,session:isolated,preload:resolve('artifacts/sudari-ux-03/preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}});
  let providers:readonly SudariProviderState[]=[],count=0,pending:(()=>void)|undefined;
  let selectedByRequest='';
  const ok=(data:unknown)=>({ok:true,data});
  const empty={accountId:null,phase:'disconnected',planUsageEnabled:false,models:[],model:null,busy:false} satisfies SudariChatState;
  const chat={...empty,phase:'ready',accountId:'synthetic',planUsageEnabled:true,model:'fixture',models:[{id:'fixture',label:'Fixture'}]} satisfies SudariChatState;
  const noApi={connected:false,provider:null,model:null,busy:false};
  const openai={connected:true,provider:'openai',model:'fixture',busy:false} as const;
  const gemini={...openai,provider:'gemini'} as const;
  const authorization=(event:Electron.IpcMainInvokeEvent)=>{
    assert.equal(event.sender,window.webContents);
    assert.equal(event.senderFrame,window.webContents.mainFrame);
  };
  ipcMain.handle('p2:low-writer:status',event=>{authorization(event);return ok({providers,assistantNotice:{count,text:'합성 업무 알림'}});});
  ipcMain.handle('p2:low-writer:execute',async(event,input)=>{
    authorization(event);
    if(!providers.some(row=>row.id===input.provider&&row.execution==='ready')){implicitFallbacks++;throw Error('Unexpected Provider');}
    requests++;selectedByRequest=input.provider;
    await new Promise<void>(done=>{pending=done;});
    return ok({text:'합성 메신저 답변입니다.'});
  });
  for(const action of ['dirty','exit','cancel','navigate','close'])ipcMain.handle('p2:low-writer:'+action,event=>{authorization(event);return ok(null);});
  const load=(html:string)=>window.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html));
  const evaluate=(code:string)=>window.webContents.executeJavaScript(code);
  const wait=async(predicate:string)=>{
    for(let i=0;i<80;i++){if(await evaluate(predicate))return;await new Promise(resolve=>setTimeout(resolve,25));}
    throw Error('Timed out: '+predicate);
  };
  const shot=async(name:string)=>writeFile(join(out,name+'.png'),(await window.webContents.capturePage()).toPNG());
  const base64=async(file:string)=>(await readFile(file)).toString('base64');
  const artwork={uiFont:await base64('src/newsletter/rendering/fonts/PretendardVariable.woff2'),character:await base64('electron-p0/renderer/palette/sudari/assets/greeting.png')};
  const results:Record<string,unknown>={};
  async function assistant(name:string,rows:readonly SudariProviderState[],expected:string,options:{wordmark?:string;height?:number;tasks?:number}={}){
    console.log('Scene',name);providers=rows;count=options.tasks??0;
    window.setContentSize(360,options.height??392);
    const scene={...artwork,wordmark:options.wordmark};
    await load(sudariAssistantHtml(false,scene));
    await window.webContents.insertCSS(sudariArtworkCss(scene));
    await wait("!document.getElementById('provider').hidden");
    await evaluate('document.fonts.ready.then(()=>true)');
    assert.match(await evaluate("document.getElementById('connection').textContent"),new RegExp(expected));
    const layout=await evaluate(`(()=>{const root=document.querySelector('main'),footer=document.querySelector('footer');return {width:innerWidth,height:innerHeight,scroll:root.scrollHeight,footer:footer.getBoundingClientRect().bottom,font:[...document.fonts].some(font=>font.family==='Pretendard'&&font.status==='loaded'),image:getComputedStyle(document.querySelector('.sudari-avatar')).backgroundImage.startsWith('url(')};})()`);
    assert.ok(layout.scroll<=layout.height+1&&layout.footer<=layout.height+1,JSON.stringify(layout));
    assert.equal(layout.font,true);assert.equal(layout.image,true);
    await shot(name);
    results[name]=layout;
  }

  try{
    await assistant('01-disconnected',sudariProviderStates(noApi,empty),'선택');
    await assistant('02-chatgpt-hold',sudariProviderStates(noApi,chat),'생성 보류');
    await evaluate("document.getElementById('generate').click()");
    assert.equal(requests,0);
    await assistant('03-chatgpt-ready-fixture',sudariProviderStates(noApi,chat).map(row=>row.id==='chatgpt'?{...row,execution:'ready',reason:null}:row),'사용 가능');
    await assistant('04-openai',sudariProviderStates(openai,empty),'OpenAI API');
    await assistant('05-gemini',sudariProviderStates(gemini,empty),'Gemini API');
    await assistant('06-multiple',sudariProviderStates(openai,chat),'선택');
    await evaluate(`(()=>{const menu=document.getElementById('provider');menu.value='chatgpt';menu.dispatchEvent(new Event('change'));document.getElementById('generate').click();})()`);
    assert.equal(requests,0);
    assert.throws(()=>assertSudariProvider('chatgpt',openai));
    await shot('06-multiple-chatgpt-selected');
    await evaluate(`(()=>{const menu=document.getElementById('provider');menu.value='openai';menu.dispatchEvent(new Event('change'));const brief=document.getElementById('brief');brief.value='합성 문구';brief.dispatchEvent(new Event('input'));document.getElementById('generate').click();})()`);
    await wait("document.getElementById('notice').textContent.includes('생각')");
    assert.equal(selectedByRequest,'openai');
    await shot('07-generating');
    pending?.();
    await wait("document.getElementById('result').textContent.includes('합성')");
    await shot('07-generated');
    for(const [name,phase,label] of [['08-expired','reauthentication-required','다시 로그인'],['09-limit','usage-limit','한도'],['10-error','temporary-error','확인 필요']] as const){
      await assistant(name,sudariProviderStates(noApi,{...chat,phase}),phase==='usage-limit'?label:'선택');
      await evaluate(`(()=>{const menu=document.getElementById('provider');menu.value='chatgpt';menu.dispatchEvent(new Event('change'));})()`);
      assert.match(await evaluate("document.getElementById('connection').textContent"),new RegExp(label));
      await shot(name);
    }
    for(const [name,file] of [['11-pacifico','pacifico-Pacifico-Regular.ttf'],['12-delius-swash-caps','deliusswashcaps-DeliusSwashCaps-Regular.ttf']] as const){
      await assistant(name,sudariProviderStates(noApi,chat),'생성 보류',{tasks:3,height:440,wordmark:await base64('scripts/qa/sudari-ux-03/fonts/'+file)});
      assert.equal(await evaluate("[...document.fonts].some(font=>font.family==='SudariWordmark'&&font.status==='loaded')"),true);
      assert.match(await evaluate("document.getElementById('notification-text').textContent"),/3건/);
    }
    const css=await readFile('electron-p0/renderer/palette/sudari/sudari.css','utf8');
    const update=renderToStaticMarkup(createElement(SudariUpdateCard,{api:{status:async()=>{throw Error('Static presentation fixture');},onChange:()=>()=>{},check:async()=>{},download:async()=>{},cancel:async()=>{},install:async()=>{},answer:async()=>{}},status:{state:{phase:'available',currentVersion:'2.0.0-beta.22',nextVersion:'2.0.0-beta.23',notes:'합성 업데이트 변경 사항'},presentation:0,suppressed:false},dismiss:()=>{},style:{left:20,top:20,width:310}}));
    await load(`<!doctype html><meta charset="utf-8"><style>${css}</style><main class="desktop-palette">${update}</main>`);
    assert.match(await evaluate('document.body.textContent'),/새 버전이 나왔어요/);
    await shot('13-existing-update-card');
    assert.equal(outbound,0);assert.equal(implicitFallbacks,0);assert.equal(requests,1);
    await writeFile(join(out,'RESULTS.json'),JSON.stringify({status:'PASS',electron:process.versions.electron,platform:process.platform,outbound,requests,implicitFallbacks,results},null,2));
    clearTimeout(bootDeadline);app.exit(0);
  }catch(error){console.error(error);app.exit(1);}

}
void runFixture().catch(error=>{console.error(error);app.exit(1);});
