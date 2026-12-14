import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {SudariAssistantLauncher} from '../../../electron-p0/main/sudari-assistant';
// Development-only entry. Actual product factories, Preloads and final payload builders.
import {app,BrowserWindow,ipcMain,session,net,clipboard} from 'electron';
import {mkdir,readFile} from 'node:fs/promises';import {join,resolve,relative,isAbsolute} from 'node:path';import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import cp from 'node:child_process';import http from 'node:http';import https from 'node:https';import {syncBuiltinESMExports} from 'node:module';
import {AiService,createAiHandlers} from '../../../electron-p0/main/ai-service';
import {openLowWriter,confirmLowWriterExit} from '../../../electron-p0/main/low-writer';
import {SkillEngine} from '../../../electron-p0/main/skills/engine';
import {createSkillHandlers} from '../../../electron-p0/main/skills/ipc';
import {SkillOperationRouter,createSkillOperationHandlers} from '../../../electron-p0/main/skills/operation-bridge';
import {assertSender} from '../../../electron-p0/main/policy';
import {WorkExitCoordinator,registerWorkExitHandlers} from '../../../electron-p0/main/work-exit';
import {showRoseConfirmation} from '../../../electron-p0/main/rose-confirmation';
import {LocalTaskStore,createLocalTaskHandlers} from '../../../electron-p0/main/local-tasks';
import {LocalEventStore,createLocalEventHandlers} from '../../../electron-p0/main/local-events';
import {MemoStore,createMemoHandlers} from '../../../electron-p0/main/memo-ipc';
import {SudariSettings} from '../../../electron-p0/main/sudari-settings';
import {koreaTime} from '../../../electron-p0/renderer/palette/sudari/rules';
async function boot(){
 const base=tmpdir(),root=resolve(process.env.SUDARI_QA_ROOT??''),rel=relative(base,root);
 if(process.env.SUDARI_QA_HOST!=='1'||app.isPackaged||!rel||rel.startsWith('..')||isAbsolute(rel)||app.commandLine.hasSwitch('no-sandbox'))throw Error('Isolated sandboxed Host required');
 for(const [key,dir]of [['appData','app-data'],['userData','user-data'],['sessionData','session'],['temp','temp']] as const){await mkdir(join(root,dir),{recursive:true});app.setPath(key,join(root,dir));}
 const counts={realAI:0,realOutbound:0,externalProcess:0,syntheticCatalog:0,syntheticProvider:0,mediumReview:0,taskWrites:0,writerOpened:0,blockedGuardProbes:0,parentPayloadLeaks:0,navigation:0};
 const control={delay:false,malformed:false,available:true,now:0,error:false,notice:0,long:false};
 let probing=false;
 const block=()=>{if(probing)counts.blockedGuardProbes++;else counts.realOutbound++;throw Error('Outbound denied in synthetic Host');};globalThis.fetch=async()=>block();(net as any).fetch=async()=>block();(net as any).request=block;
 for(const module of [http,https])for(const key of ['request','get'] as const)(module as any)[key]=block;
 for(const key of ['spawn','exec','execFile','fork','spawnSync','execSync','execFileSync'] as const)(cp as any)[key]=()=>{counts.externalProcess++;throw Error('External programs denied in Host');};syncBuiltinESMExports();
 await app.whenReady();session.defaultSession.setPermissionRequestHandler((_w,_p,cb)=>cb(false));session.defaultSession.webRequest.onBeforeRequest((d,cb)=>{const allowed=/^(file:|data:|blob:)/.test(d.url);if(!allowed)counts.realOutbound++;cb({cancel:!allowed});});
 const tasks=new LocalTaskStore(join(root,'tasks')),events=new LocalEventStore(join(root,'events')),memo=new MemoStore(join(root,'memo')),sudari=new SudariSettings(join(root,'sudari'));
 const seed=await tasks.load();await tasks.save({...seed.document,tasks:[{id:randomUUID(),title:'합성 오늘 업무',scheduledDate:koreaTime(new Date()).day,dueDate:null,completed:false,priority:'normal',category:'보고',dday:true}]},seed.document.revision);
 await sudari.save({enabled:true,hidden:false,height:160,position:{x:.80,y:.65},pausedUntil:0});
 const win=new BrowserWindow({width:1280,height:800,title:'SUDARI-UX-02 actual Host',show:true,webPreferences:{preload:resolve('build/electron-p0-app/preload/palette-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
 const url=pathToFileURL(resolve('artifacts/sudari-ux-02/renderer/index.html')).href;
 const exit=new WorkExitCoordinator(15000);
 registerWorkExitHandlers(ipcMain,exit);
 exit.register(win,url,'workspace');
 const authorize=(e:{sender:unknown;senderFrame:unknown})=>assertSender(e,win.webContents,url);
 const service:AiService=new AiService({owner:()=>({contents:win.webContents,frame:win.webContents.mainFrame}),available:()=>control.available,vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{throw Error('No real credentials');},clear:async()=>{}},readClipboard:async()=>'fixture-not-real-api-key',clearClipboard:async()=>{},reviewKey:async()=>true,timeoutMs:2000,now:()=>new Date(Date.now()+control.now),reviewSend:async(request,connection,prepared,signal)=>{counts.mediumReview++;return showRoseConfirmation(win,{title:`${connection.provider} · ${connection.model} 전송 검토`,message:(prepared??service.currentReview()?.view)?.preview??request.prompt,action:'확인 후 외부 전송'},signal??service.currentReview()?.signal);},fetch:async(url,init)=>{
  if(init.method==='GET'){counts.syntheticCatalog++;return Response.json({data:[{id:'gpt-5'}]});}
  if(/PARENT_ONLY_LOCAL_DOCUMENT|HIDDEN_PARENT_RAW|CLIPBOARD_SENTINEL|확인할 업무가 있어요|합성 오늘 업무/.test(String(init.body))){counts.parentPayloadLeaks++;throw Error('Parent payload isolation failed');}
  counts.syntheticProvider++;if(control.delay)await new Promise(r=>setTimeout(r,450));if(control.error)throw Error('SYNTHETIC_PRIVATE_PROVIDER_ERROR');
  const body=JSON.parse(String(init.body)),prompt=String(body.input??body.contents?.[0]?.parts?.[0]?.text??'');
  const source='업무: 보건교육 자료 제출\n제출기한: 2026-12-20\n제출방법: 내부 시스템\n준비자료: 교육 자료';
  const bounded=prompt.includes('<untrusted_document>');
  const text=control.long?'합성 긴 답변입니다. 검토 후 활용해 주세요. '.repeat(150):control.malformed?'':bounded?JSON.stringify({title:'',issuer:'',target:'',summary:'합성 공문 요약',checks:'원문 확인 필요',tasks:[{title:'보건교육 자료 제출',deadline:'2026-12-20',evidence:source,destination:'',method:'내부 시스템',materials:'교육 자료',uncertain:''}]}):prompt.includes('기안')?'제목: 합성 보건교육 운영 계획\n1. 목적: 일반 보건교육을 운영하고자 합니다.\n2. 내용: 검토 후 활용하세요.':prompt.includes('가정통신문')?'가정통신문\n가정에서 실천하는 손 씻기 안내입니다. 건강한 생활을 함께 실천해 주세요.':prompt.includes('안내')?'보건실 이용 안내\n일반 보건교육 안내 문안입니다.':'합성 일반 AI 작성 결과 · 비신뢰 제안 · 검토 후 활용하세요.';
  return Response.json({status:'completed',output:[{content:[{type:'output_text',text}]}]});
 }});
 await service.connectFromClipboard({provider:'openai',remember:false});
 let router!:SkillOperationRouter;
 const engine=new SkillEngine(join(root,'skills'),{loadTasks:()=>tasks.load(),loadEvents:()=>events.load(),available:()=>control.available,confirmOperationCancel:owner=>router.cancelOwner(owner),reviewDraft:async()=>showRoseConfirmation(win,{title:'업무 등록 도움',message:'기존 등록창에서 내용 확인 후 저장합니다.',action:'등록창 열기'})});
 router=new SkillOperationRouter(engine,{ai:service,openWriter:created=>{counts.writerOpened++;return openLowWriter(win,service,resolve('build/electron-p0-app/preload/low-writer-preload.cjs'),{kind:'text'},{available:()=>control.available,onCreated:created,exit});}});
 let settingsWindow:BrowserWindow|undefined;
 const settingsUrl=pathToFileURL(resolve('artifacts/sudari-ux-02/renderer/settings.html')).href;
 const navigate=(action:'settings'|'tasks')=>{counts.navigation++;if(action==='tasks'){void win.webContents.executeJavaScript("window.dispatchEvent(new Event('qa-existing-tasks'))");win.show();win.focus();return;}if(settingsWindow&&!settingsWindow.isDestroyed()){settingsWindow.webContents.send('p0:open-settings',false,'ai');settingsWindow.show();return;}settingsWindow=new BrowserWindow({width:800,height:640,title:'기존 AI 연결 설정 · 합성 Host',webPreferences:{preload:resolve('build/electron-p0-app/preload/preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}});exit.register(settingsWindow,settingsUrl,'workspace');void settingsWindow.loadURL(settingsUrl);};
 const {assistantNotice}=createRequire(import.meta.url)(resolve('build/electron-p0-app/main/sudari-projection.cjs'));
 const assistant=new SudariAssistantLauncher(engine,(_owner,created,ready)=>{counts.writerOpened++;return openLowWriter(win,service,resolve('build/electron-p0-app/preload/low-writer-preload.cjs'),{kind:'text'},{available:()=>control.available&&!exit.id,onCreated:created,onReady:ready,exit,assistant:{allowed:async()=>(await engine.state()).skills.some(s=>s.id==='sudari.write'&&s.enabled),notice:async()=>{if(control.notice>=0)return {text:'확인할 업무가 있어요.',count:control.notice};const [t,e]=await Promise.all([tasks.load(),events.load()]);return assistantNotice(t.document,e.document,new Date());},navigate}});});
 ipcMain.handle('p0:sudari:assistant',async(e,...args)=>{authorize(e);if(args.length)throw Error('Invalid assistant arguments');await assistant.show(e.sender);});
 for(const [a,h]of Object.entries(createSkillHandlers(engine,authorize)))ipcMain.handle('p0:skills:'+a,h);
 for(const [a,h]of Object.entries(createSkillOperationHandlers(router,authorize)))ipcMain.handle('p0:skill-operations:'+a,h);
 for(const [a,h]of Object.entries(createLocalTaskHandlers(win.webContents,url,tasks)))ipcMain.handle('p2:tasks:'+a,async(e,...args)=>{const r=await h(e,...args);if(a==='save'&&r.ok)counts.taskWrites++;return r;});
 for(const [a,h]of Object.entries(createLocalEventHandlers(win.webContents,url,events)))ipcMain.handle('p2:events:'+a,h);
 const memoHandlers=createMemoHandlers(win.webContents,url,memo);ipcMain.handle('p0:palette:memo:read',memoHandlers.read);ipcMain.handle('p0:palette:memo:write',memoHandlers.write);
 for(const action of ['read','save','claim','status'])ipcMain.handle('p0:sudari:'+action,async(e,...args)=>{authorize(e);return action==='read'?sudari.preferences():action==='save'?sudari.save(args[0]):action==='claim'?sudari.claim(args[0],async()=>true):{version:null,suppressed:false};});
 // Actual generic handlers deliberately authorize another owner: palette cannot bypass them.
 for(const action of Object.keys(createAiHandlers({mainFrame:{},getURL:()=>''},'',service)))ipcMain.handle('p2:ai:'+action,(event,...args)=>{if(!settingsWindow||settingsWindow.isDestroyed())return {ok:false,error:{code:'FORBIDDEN',message:'허용되지 않은 요청',retryable:false}};return createAiHandlers(settingsWindow.webContents,settingsUrl,service)[action as keyof ReturnType<typeof createAiHandlers>](event,...args);});
 (globalThis as any).__SUDARI_QA__={control,counts,engine,service,root,openLegacy:()=>openLowWriter(win,service,resolve('build/electron-p0-app/preload/low-writer-preload.cjs'),{kind:'text'},{exit,available:()=>control.available}),clipboardText:()=>clipboard.readText(),probeGuards:async()=>{probing=true;try{for(const run of [()=>globalThis.fetch('https://api.openai.com/v1/responses'),()=>net.fetch('https://api.openai.com/v1/responses')])try{await run();}catch{}return counts.blockedGuardProbes;}finally{probing=false;}},snapshot:async()=>({counts:{...counts},history:(await engine.state()).history,safety:service.safetyMetadata(),policy:service.policyMetadata(),tasks:await tasks.load(),preferences:await sudari.preferences(),resources:app.getAppMetrics().map(p=>({type:p.type,memory:p.memory,cpu:p.cpu}))}),requestExit:()=>exit.request(),exitStatus:()=>exit.status(),confirmExit:()=>confirmLowWriterExit(win)};
 win.webContents.on('render-process-gone',()=>{void engine.cancel(win.webContents);});win.on('closed',()=>{void engine.stop().catch(()=>{});service.dispose();app.quit();});await win.loadURL(url);
}
void boot().catch(error=>{console.error('SUDARI_QA_BOOT_FAILURE',String(error));app.exit(1);});
