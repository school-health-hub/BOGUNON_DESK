import {openLowWriter} from '../../../electron-p0/main/low-writer';
import {NewsletterAiCandidateStore} from '../../../electron-p0/main/newsletter-ai-candidate-store';
import {NewsletterAiAssetStorage} from '../../../electron-p0/main/newsletter-ai-asset-storage';
import {NEWSLETTER_AI_ACTIONS,createNewsletterAiHandler,NewsletterAiProjectAuthority} from '../../../electron-p0/main/newsletter-ai-ipc';
import {createNewsletterSaveHandler} from '../../../electron-p0/main/newsletter-json';
import {parseNewsletterProject} from '../../../src/newsletter/schema';
import {parseNewsletterDesignState} from '../../../src/newsletter/rendering/designSchema';
import {ChatGptService,createChatGptHandlers} from '../../../electron-p0/main/chatgpt-service';
import {showRoseConfirmation} from '../../../electron-p0/main/rose-confirmation';
// Development-only Host. No production environment switch, auth bypass or synthetic service branch.
import {app,BrowserWindow,ipcMain,session,net} from 'electron';
import {mkdir,readFile,readdir} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import cp from 'node:child_process';
import http from 'node:http';import https from 'node:https';
import {syncBuiltinESMExports} from 'node:module';
import {AiService,createAiHandlers} from '../../../electron-p0/main/ai-service';
import {LocalTaskStore,createLocalTaskHandlers} from '../../../electron-p0/main/local-tasks';
import {LocalEventStore,createLocalEventHandlers} from '../../../electron-p0/main/local-events';
async function boot(){
 const base=resolve('/workspace/scratch/ai-safety-03-qa'),root=resolve(process.env.AI_SAFETY_QA_ROOT??''),rel=relative(base,root);
 if(process.env.AI_SAFETY_QA_HOST!=='1'||app.isPackaged||!rel||rel.startsWith('..')||isAbsolute(rel)||app.commandLine.hasSwitch('no-sandbox'))throw Error('Isolated sandboxed development Host required');
 for(const [key,dir]of [['appData','app-data'],['userData','user-data'],['sessionData','session'],['temp','temp']] as const){await mkdir(join(root,dir),{recursive:true});app.setPath(key,join(root,dir));}
 const counts={realAi:0,realOutbound:0,blockedGuardProbes:0,syntheticCatalog:0,syntheticProvider:0,privacyBlocked:0,approvalBlocked:0,responseRejected:0,legacyBlocked:0,cancelled:0,externalProcess:0,taskWrites:0,mediumReview:0,newsletterSaves:0};
 const control={approve:true,delay:false,malformed:false,uncertain:false,injection:false,now:0,available:true,provider:'openai' as 'openai'|'gemini'};
 const block=()=>{counts.realOutbound++;throw Error('Outbound blocked in QA');};
 globalThis.fetch=async()=>block();(net as any).fetch=async()=>block();(net as any).request=block;
 for(const mod of [http,https])for(const key of ['request','get']as const)(mod as any)[key]=block;
 for(const key of ['spawn','exec','execFile','fork','spawnSync','execSync','execFileSync']as const)(cp as any)[key]=()=>{counts.externalProcess++;throw Error('Product external process blocked');};
 syncBuiltinESMExports();
 await app.whenReady();session.defaultSession.setPermissionRequestHandler((_w,_p,cb)=>cb(false));session.defaultSession.webRequest.onBeforeRequest((d,cb)=>{const allowed=/^(file:|data:|blob:)/.test(d.url);if(!allowed)counts.realOutbound++;cb({cancel:!allowed});});
 const tasks=new LocalTaskStore(join(root,'user-data','local-tasks')),events=new LocalEventStore(join(root,'user-data','local-events'));
 const service:AiService=new AiService({owner:()=>({contents:win.webContents,frame:win.webContents.mainFrame}),vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{throw Error('QA never persists credentials');},clear:async()=>{}},readClipboard:async()=> 'fixture-credential-not-real',clearClipboard:async()=>{},reviewKey:async()=>true,available:()=>control.available,reviewSend:async(request,connection,prepared,signal)=>{counts.mediumReview++;return showRoseConfirmation(win,{title:`${connection.provider} · ${connection.model} 전송 검토`,message:(prepared??service.currentReview()?.view)?.preview??request.prompt,action:'확인 후 외부 전송'},signal??service.currentReview()?.signal);},reviewNewsletter:async()=>{counts.mediumReview++;return await showRoseConfirmation(win,{title:'뉴스레터 전송 검토',message:service.currentReview()?.view.preview??'',action:'확인 후 외부 전송'},service.currentReview()?.signal)?'approved':'declined';},now:()=>new Date(Date.now()+control.now),timeoutMs:2000,
  fetch:async(_url,init)=>{
   if(init.method==='GET'){counts.syntheticCatalog++;return Response.json(control.provider==='openai'?{data:[{id:'gpt-5'},{id:'gpt-image-1'}]}:{models:[{name:'models/gemini-2.5-flash',supportedGenerationMethods:['generateContent']}]});}
   counts.syntheticProvider++;if(control.delay)await new Promise(r=>setTimeout(r,300));
   const body=JSON.parse(String(init.body));if(String(init.body).includes('TEST_PERSON')||String(init.body).includes('TEST_HEALTH'))throw Error('Original leaked');
   if(_url.includes('/images/generations'))return Response.json({data:[{b64_json:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAF/wJ+Y9Z2AAAAAElFTkSuQmCC'}]});
   const prompt=body.input??body.contents?.[0]?.parts?.[0]?.text??'';
   const topics=Array.from({length:6},(_,i)=>({id:'topic-'+i,title:'AI 건강 교육 '+(i+1),lead:'일반 건강교육 원고',actions:['비누로 손 씻기','환기하기','꾸준히 운동하기','충분히 쉬기'],closing:'함께 건강을 지켜요',sources:[],currentFactReview:'verification-required'}));
   const text=control.malformed?'invalid-json':body.text?.format?.name==='newsletter_topics'||body.generationConfig?.responseMimeType==='application/json'?JSON.stringify({topics}):String(prompt).includes('<untrusted_document>')?JSON.stringify({title:'',issuer:'',target:'',summary:'합성 요약',checks:'교사 확인 필요',tasks:[]}):'일반 AI 작성 결과 · 합성 Provider 응답';
   return Response.json(control.provider==='openai'?{status:'completed',output:[{content:[{type:'output_text',text}]}]}:{candidates:[{content:{parts:[{text}]},finishReason:'STOP'}]});
  }});
 // Synthetic credential goes through the unchanged, approved connection path; all catalog fetches injected.
 await service.connectFromClipboard({provider:'openai',remember:false});
 const win=new BrowserWindow({width:1280,height:800,title:'AI-SAFETY-03 Isolated Electron Host',show:true,webPreferences:{preload:resolve('build/electron-p0-app/preload/preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
 const url=pathToFileURL(resolve('artifacts/ai-safety-03/renderer/index.html')).href;
 const handlers=createAiHandlers(win.webContents,url,service);
 for(const [name,fn]of Object.entries(handlers))ipcMain.handle('p2:ai:'+name,async(e,...args)=>{const before=service.safetyMetadata();const r=await fn(e,...args);if(!r.ok){if(['PRIVACY_BLOCKED','ATTACHMENT_BLOCKED','UNINSPECTABLE'].includes(r.error.diagnostic?.reason??''))counts.privacyBlocked++;else if(r.error.diagnostic?.reason==='LEGACY_BLOCKED')counts.legacyBlocked++;else if(r.error.diagnostic?.stage==='response'||r.error.diagnostic?.stage==='evidence')counts.responseRejected++;else if(r.error.diagnostic?.reason&&name.startsWith('safety'))counts.approvalBlocked++;}if(name==='safetyCancel'&&(before.pending>0||before.active))counts.cancelled++;if(!r.ok&&r.error.diagnostic?.reason==='CANCELLED')counts.cancelled++;return r;});
 for(const [name,fn]of Object.entries(createLocalTaskHandlers(win.webContents,url,tasks)))ipcMain.handle('p2:tasks:'+name,async(e,...args)=>{const r=await fn(e,...args);if(name==='save'&&r.ok)counts.taskWrites++;return r;});
 for(const [name,fn]of Object.entries(createLocalEventHandlers(win.webContents,url,events)))ipcMain.handle('p2:events:'+name,fn);
 const candidates=new NewsletterAiCandidateStore(),assets=new NewsletterAiAssetStorage(join(root,'newsletter-assets')),authority=new NewsletterAiProjectAuthority(),sessionId='host-newsletter';
 const newsletterPort={status:async()=>{const a=await service.status();return {connected:a.connected,provider:a.provider,textModel:a.textModel,imageModel:a.imageModel,textAvailable:!!a.textModel,imageAvailable:!!a.imageModel,textUnavailableReason:null,imageUnavailableReason:null};},proposeText:async(v:any)=>{const result=await service.proposeNewsletterText(v);if(!result)throw Error('Declined');return result;},generateImageCandidate:(v:any,refs:any)=>service.generateNewsletterImageCandidate(v,refs),cancel:async()=>{service.cancel();}};
 for(const action of NEWSLETTER_AI_ACTIONS)ipcMain.handle('p2:newsletter:ai:'+action,createNewsletterAiHandler({action,contents:win.webContents,url,service:newsletterPort,store:candidates,assets,authority,sessionId}));
 const saveHandler=createNewsletterSaveHandler(win.webContents,url,{pick:async()=>join(root,'newsletter-saved.json'),confirm:async()=>true,validate:async json=>{const v=JSON.parse(json);parseNewsletterProject(v.project);parseNewsletterDesignState(v.design);}});
 ipcMain.handle('p2:newsletter:save-json',async(e,...args)=>{const result=await saveHandler(e,...args);if(result.ok&&result.data.saved)counts.newsletterSaves++;return result;});
 ipcMain.handle('p2:ai:openWriter',async(event,...args:unknown[])=>{
  if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame||args.length!==1)return {ok:false,error:{code:'FORBIDDEN',message:'Denied',retryable:false}};
  return {ok:true,data:await openLowWriter(win,service,resolve('build/electron-p0-app/preload/low-writer-preload.cjs'),args[0],{available:()=>control.available,image:async(generated,options)=>{
   const candidate={...generated,topicId:options.topicId!,target:{kind:'topic' as const,topicId:options.topicId!}},candidateToken=candidates.issue({ownerId:win.webContents.id,sessionId,connectionKey:`${generated.provenance.provider}:${generated.provenance.model}`,baseline:options.baseline!,candidate});
   if(!candidateToken)throw Error('No candidate');authority.grant(win.webContents.id,sessionId,options.baseline!.projectId);const {bytesBase64:omitted,...metadata}=candidate;void omitted;return {kind:'education-image' as const,value:{candidateToken,candidate:metadata}};
  }})};
 });
 const chatgpt=new ChatGptService({available:false,run:async()=>{counts.externalProcess++;throw Error('Helper execution blocked');},dispose:()=>{},flush:async()=>{}},async()=>false);
 for(const [name,fn]of Object.entries(createChatGptHandlers(win.webContents,url,chatgpt)))ipcMain.handle('p2:chatgpt:'+name,fn);
 ipcMain.handle('p2:official-document:cancel',()=>({ok:true,data:null}));
 ipcMain.handle('p2:official-images:cancel',()=>({ok:true,data:null}));
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',()=>service.dispose());win.webContents.on('render-process-gone',()=>service.dispose());win.on('closed',()=>service.dispose());app.on('will-quit',()=>service.dispose());
 (globalThis as any).__AI_SAFETY_QA__={probe:async()=>{const before=counts.realOutbound;try{await globalThis.fetch('https://invalid.example/qa-network-guard');}catch{}const denied=counts.realOutbound===before+1;if(denied){counts.blockedGuardProbes++;counts.realOutbound--;}return denied;},control,service,handlers,window:win,counts,snapshot:async()=>({counts:{...counts},pending:service.safetyMetadata().pending,assetFiles:await readdir(join(root,'newsletter-assets'),{recursive:true}).catch(()=>[]),tasks:await tasks.load(),newsletterSaved:await readFile(join(root,'newsletter-saved.json'),'utf8').then(JSON.parse).catch(()=>null),policy:service.policyMetadata(),preferences:{sandbox:(win.webContents as any).getLastWebPreferences().sandbox,contextIsolation:(win.webContents as any).getLastWebPreferences().contextIsolation,nodeIntegration:(win.webContents as any).getLastWebPreferences().nodeIntegration}})};
 await win.loadURL(url);app.on('window-all-closed',()=>app.quit());
}
void boot().catch(error=>{console.error('AI_SAFETY_QA_BOOT_FAILED',String(error));app.exit(1);});
