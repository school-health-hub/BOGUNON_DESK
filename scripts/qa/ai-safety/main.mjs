// Not imported by production. Synthetic transport at AiService's existing fetch dependency.
import {app,BrowserWindow,ipcMain,session} from 'electron';
import childProcess from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
if(app.isPackaged||process.env.DESK_AI_SAFETY_QA!=='1')throw Error('Development Host only');
const root=resolve(process.env.DESK_AI_SAFETY_ROOT);
if(!root.startsWith('/workspace/'))throw Error('Explicit isolated Cloud evidence root required');
for(const key of ['appData','userData','sessionData','temp']){const path=join(root,key);mkdirSync(path,{recursive:true});app.setPath(key,path);}
async function boot(){
 const mod=async(name)=>import(pathToFileURL(resolve('build/electron-p0-app/main/'+name+'.js')).href);
 const {AiService,createAiHandlers}=await mod('ai-service');
 const {formatSafetyReview}=await mod('common-ai-safety');
 const {showRoseConfirmation}=await mod('rose-confirmation');
 const {LocalTaskStore,createLocalTaskHandlers}=await mod('local-tasks');
 const {LocalEventStore,createLocalEventHandlers}=await mod('local-events');
 const {MemoStore,createMemoHandlers}=await mod('memo-ipc');
 await app.whenReady();
 const control={calls:[],blockedNetwork:0,externalProgramAttempts:0,mode:'success',available:true};
 for(const name of ['spawn','spawnSync','exec','execSync','execFile','execFileSync','fork'])childProcess[name]=()=>{control.externalProgramAttempts++;throw Error('External tools disabled in synthetic Host');};syncBuiltinESMExports();
 globalThis.__AI_SAFETY_QA__=control;
 globalThis.fetch=async()=>{control.blockedNetwork++;throw Error('Real transport forbidden');};
 session.defaultSession.webRequest.onBeforeRequest((d,cb)=>{const ok=/^(file:|data:|blob:)/.test(d.url);if(!ok)control.blockedNetwork++;cb({cancel:!ok});});
 const win=new BrowserWindow({width:1280,height:800,show:true,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,preload:resolve('build/electron-p0-app/preload/preload.cjs')}});
 const url=pathToFileURL(resolve('build/ai-safety-renderer/index.html')).href;
 const ai=new AiService({safetyOwner:String(win.webContents.id),available:()=>control.available,vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{throw Error('No credential persistence');},clear:async()=>{}},fetch:async(target,init)=>{
 if(!/^https:\/\/api\.openai\.com\/v1\/(models|responses)$/.test(target))throw Error('Unexpected endpoint');
 if(target.endsWith('/models'))return Response.json({data:[{id:'gpt-4.1-mini'}]});
 const body=JSON.parse(init.body);control.calls.push({stage:'synthetic-provider',masked:!body.input.includes('synthetic@example.invalid'),attachments:false});
 if(control.mode==='error')throw Error('SYNTHETIC_PRIVATE_RAW_ERROR');
 if(control.mode==='delay')await new Promise(r=>setTimeout(r,500));
 if(control.mode==='malformed')return Response.json({unexpected:true});
 return Response.json({status:'completed',output:[{content:[{type:'output_text',text:'합성 업무: 합성 자료 제출\n제출기한: 2026년 12월 18일\n제출처: 합성 부서\n제출방법: 합성 시스템'}]}]});},readClipboard:async()=>'synthetic-credential-no-account-123456',clearClipboard:async()=>{},reviewKey:async()=>true,reviewSend:async(request,connection,view,signal)=>{
 control.calls.push({stage:'review',masked:!request.prompt.includes('synthetic@example.invalid'),bound:!!view});
 return showRoseConfirmation(win,{title:'공통 AI 안전 전송 검토 · 합성 Provider',message:view?formatSafetyReview(view):request.prompt,action:'확인 후 외부 전송'},signal);
 }});
 const tasks=new LocalTaskStore(join(root,'tasks')),events=new LocalEventStore(join(root,'events')),memo=new MemoStore(join(root,'memo'));
 const register=(prefix,handlers)=>{for(const [name,h] of Object.entries(handlers))ipcMain.handle(prefix+name,h);};
 register('p2:ai:',createAiHandlers(win.webContents,url,ai));
 register('p2:tasks:',createLocalTaskHandlers(win.webContents,url,tasks));
 register('p2:events:',createLocalEventHandlers(win.webContents,url,events));
 register('p2:memo:',createMemoHandlers(win.webContents,url,memo));
 ipcMain.handle('p2:chatgpt:status',()=>({ok:true,data:{supported:false,phase:'disconnected',models:[],model:null,busy:false}}));
 ipcMain.handle('p2:official-document:cancel',()=>({ok:true,data:null}));
 for(const name of ['list','status'])ipcMain.handle('p2:official-images:'+name,()=>({ok:true,data:[]}));
 win.on('closed',()=>{ai.dispose();app.quit();});win.webContents.on('will-navigate',()=>ai.dispose());
 await ai.connectFromClipboard({provider:'openai',remember:false});
 await win.loadURL(url);
 globalThis.__AI_SAFETY_QA__.window=win;
}
void boot().catch(error=>{console.error('QA_HOST_BOOT_FAILURE',error.stack);app.exit(1);});
