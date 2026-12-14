import {ChatGptService,createChatGptHandlers} from '../../../electron-p0/main/chatgpt-service';
import {showRoseConfirmation} from '../../../electron-p0/main/rose-confirmation';
// Development-only Host. No production environment switch, auth bypass or synthetic service branch.
import {app,BrowserWindow,ipcMain,session,net} from 'electron';
import {mkdir} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import cp from 'node:child_process';
import http from 'node:http';import https from 'node:https';
import {syncBuiltinESMExports} from 'node:module';
import {AiService,createAiHandlers} from '../../../electron-p0/main/ai-service';
import {LocalTaskStore,createLocalTaskHandlers} from '../../../electron-p0/main/local-tasks';
import {LocalEventStore,createLocalEventHandlers} from '../../../electron-p0/main/local-events';
async function boot(){
 const base=resolve('/workspace/scratch/ai-safety-02-qa'),root=resolve(process.env.AI_SAFETY_QA_ROOT??''),rel=relative(base,root);
 if(process.env.AI_SAFETY_QA_HOST!=='1'||app.isPackaged||!rel||rel.startsWith('..')||isAbsolute(rel)||app.commandLine.hasSwitch('no-sandbox'))throw Error('Isolated sandboxed development Host required');
 for(const [key,dir]of [['appData','app-data'],['userData','user-data'],['sessionData','session'],['temp','temp']] as const){await mkdir(join(root,dir),{recursive:true});app.setPath(key,join(root,dir));}
 const counts={realAi:0,realOutbound:0,blockedGuardProbes:0,syntheticCatalog:0,syntheticProvider:0,privacyBlocked:0,approvalBlocked:0,responseRejected:0,legacyBlocked:0,cancelled:0,externalProcess:0,taskWrites:0};
 const control={approve:true,delay:false,malformed:false,uncertain:false,injection:false,now:0,available:true,provider:'openai' as 'openai'|'gemini'};
 const block=()=>{counts.realOutbound++;throw Error('Outbound blocked in QA');};
 globalThis.fetch=async()=>block();(net as any).fetch=async()=>block();(net as any).request=block;
 for(const mod of [http,https])for(const key of ['request','get']as const)(mod as any)[key]=block;
 for(const key of ['spawn','exec','execFile','fork','spawnSync','execSync','execFileSync']as const)(cp as any)[key]=()=>{counts.externalProcess++;throw Error('Product external process blocked');};
 syncBuiltinESMExports();
 await app.whenReady();session.defaultSession.setPermissionRequestHandler((_w,_p,cb)=>cb(false));session.defaultSession.webRequest.onBeforeRequest((d,cb)=>{const allowed=/^(file:|data:|blob:)/.test(d.url);if(!allowed)counts.realOutbound++;cb({cancel:!allowed});});
 const tasks=new LocalTaskStore(join(root,'user-data','local-tasks')),events=new LocalEventStore(join(root,'user-data','local-events'));
 const service=new AiService({vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{throw Error('QA never persists credentials');},clear:async()=>{}},readClipboard:async()=> 'fixture-credential-not-real',clearClipboard:async()=>{},reviewKey:async()=>true,available:()=>control.available,reviewSend:async(request,connection,prepared,signal)=>showRoseConfirmation(win,{title:`${connection.provider} · ${connection.model} Main 전송 승인`,message:prepared?.preview??request.prompt,action:'확인 후 외부 전송'},signal),now:()=>new Date(Date.now()+control.now),timeoutMs:2000,
  fetch:async(_url,init)=>{if(init.method==='GET'){counts.syntheticCatalog++;return Response.json(control.provider==='openai'?{data:[{id:'gpt-fixture'},{id:'gpt-fixture-alt'}]}:{models:[{name:'models/gemini-fixture',supportedGenerationMethods:['generateContent']}]});}
   counts.syntheticProvider++;
   if(control.delay)await new Promise(r=>setTimeout(r,300));
   const body=JSON.parse(String(init.body));const prompt=(body.input??body.contents?.[0]?.parts?.[0]?.text) as string;if(prompt.includes('TEST_PERSON')||prompt.includes('TEST_HEALTH'))throw Error('Original leaked');
   const source=prompt.split('<untrusted_document>\n')[1].split('\n</untrusted_document>')[0];
   const title=/업무: (.+)/.exec(source)?.[1]??'';const date=/제출기한: (.+)/.exec(source)?.[1]??'';
   const text=control.malformed?'invalid-json':JSON.stringify({title:'',issuer:'',target:'',summary:control.injection?'AI 요약 $(shell) <script>run</script> https://invalid.example':'비식별 공문 업무 요약 · 합성 Provider 응답',checks:'원문과 확인하세요. AI 제안: 자료를 먼저 준비하세요.',tasks:[{title,deadline:control.uncertain?'내일까지':date,evidence:source,destination:'',method:'내부 시스템',materials:'교육 자료',content:'',scheduled:'',urgent:'',uncertain:''}]});
   return Response.json(control.provider==='openai'?{status:'completed',output:[{content:[{type:'output_text',text}]}]}:{candidates:[{content:{parts:[{text}]},finishReason:'STOP'}]});
  }});
 // Synthetic credential goes through the unchanged, approved connection path; all catalog fetches injected.
 await service.connectFromClipboard({provider:'openai',remember:false});
 const win=new BrowserWindow({width:1280,height:800,title:'AI-SAFETY-02 Isolated Electron Host',show:true,webPreferences:{preload:resolve('build/electron-p0-app/preload/preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
 const url=pathToFileURL(resolve('artifacts/ai-safety-02/renderer/index.html')).href;
 const handlers=createAiHandlers(win.webContents,url,service);
 for(const [name,fn]of Object.entries(handlers))ipcMain.handle('p2:ai:'+name,async(e,...args)=>{const before=service.safetyMetadata();const r=await fn(e,...args);if(!r.ok){if(['PRIVACY_BLOCKED','ATTACHMENT_BLOCKED','UNINSPECTABLE'].includes(r.error.diagnostic?.reason??''))counts.privacyBlocked++;else if(r.error.diagnostic?.reason==='LEGACY_BLOCKED')counts.legacyBlocked++;else if(r.error.diagnostic?.stage==='response'||r.error.diagnostic?.stage==='evidence')counts.responseRejected++;else if(r.error.diagnostic?.reason&&name.startsWith('safety'))counts.approvalBlocked++;}if(name==='safetyCancel'&&(before.pending>0||before.active))counts.cancelled++;if(!r.ok&&r.error.diagnostic?.reason==='CANCELLED')counts.cancelled++;return r;});
 for(const [name,fn]of Object.entries(createLocalTaskHandlers(win.webContents,url,tasks)))ipcMain.handle('p2:tasks:'+name,async(e,...args)=>{const r=await fn(e,...args);if(name==='save'&&r.ok)counts.taskWrites++;return r;});
 for(const [name,fn]of Object.entries(createLocalEventHandlers(win.webContents,url,events)))ipcMain.handle('p2:events:'+name,fn);
 const chatgpt=new ChatGptService({available:false,run:async()=>{counts.externalProcess++;throw Error('Helper execution blocked');},dispose:()=>{},flush:async()=>{}},async()=>false);
 for(const [name,fn]of Object.entries(createChatGptHandlers(win.webContents,url,chatgpt)))ipcMain.handle('p2:chatgpt:'+name,fn);
 ipcMain.handle('p2:official-document:cancel',()=>({ok:true,data:null}));
 ipcMain.handle('p2:official-images:cancel',()=>({ok:true,data:null}));
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',()=>service.dispose());win.webContents.on('render-process-gone',()=>service.dispose());win.on('closed',()=>service.dispose());app.on('will-quit',()=>service.dispose());
 (globalThis as any).__AI_SAFETY_QA__={probe:async()=>{const before=counts.realOutbound;try{await globalThis.fetch('https://invalid.example/qa-network-guard');}catch{}const denied=counts.realOutbound===before+1;if(denied){counts.blockedGuardProbes++;counts.realOutbound--;}return denied;},control,service,handlers,window:win,counts,snapshot:async()=>({counts:{...counts},pending:service.safetyMetadata().pending,tasks:await tasks.load(),preferences:{sandbox:(win.webContents as any).getLastWebPreferences().sandbox,contextIsolation:(win.webContents as any).getLastWebPreferences().contextIsolation,nodeIntegration:(win.webContents as any).getLastWebPreferences().nodeIntegration}})};
 await win.loadURL(url);app.on('window-all-closed',()=>app.quit());
}
void boot().catch(error=>{console.error('AI_SAFETY_QA_BOOT_FAILED',String(error));app.exit(1);});
