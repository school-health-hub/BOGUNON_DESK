import type {ChatGptService} from './chatgpt-service.js';
import {join} from 'node:path';
import {readSudariArtwork,sudariArtworkCss} from './sudari-assistant-assets.js';
import {sudariProviderStates,assertSudariProvider, type SudariChatState} from './sudari-provider-state.js';
import {placeAssistantWindow} from './sudari-assistant-placement.js';
import {sudariAssistantHtml} from './sudari-assistant-html.js';
import {app,BrowserWindow,ipcMain,session,screen} from 'electron';
import {randomUUID} from 'node:crypto';
import type {AiService} from './ai-service.js';
import type {WriterOptions,WriterResult} from '../low-writer-protocol.js';
import {newsletterAiBaselineSchema} from '../newsletter-ai-protocol.js';
import {assertSender} from './policy.js';
import {AiSafetyError} from './ai-safety/privacy.js';
import {aiFailureStage} from '../ai-failure.js';
import {AiError} from './ai-network.js';
type Image=Awaited<ReturnType<AiService['generateNewsletterImageCandidate']>>;
export type WriterControl={cancel:()=>Promise<boolean>;show?:()=>void};
type WriterPorts={assistant?:{chat?:ChatGptService;chatState?:()=>Promise<SudariChatState>;allowed:()=>Promise<boolean>;notice:()=>Promise<{text:string;count:number}>;navigate:(action:'settings'|'tasks')=>void};onReady?:()=>Promise<void>;exit?:import('./work-exit.js').WorkExitCoordinator;onCreated?:(control:WriterControl)=>void;available:()=>boolean;image?:(value:Image,options:WriterOptions)=>Promise<WriterResult>};
const records=new Map<number,{window:BrowserWindow;service:AiService;url:string;options:WriterOptions;revoke:()=>void;result:unknown;dirty:boolean;ports:WriterPorts;resolve:(value:WriterResult|null)=>void;controller:AbortController;epoch:number;running:boolean}>();
/** Strict authority check for the general writer's narrow document-export bridge. */
export function documentConsumerForWriterSender(event:{sender:Electron.WebContents;senderFrame:Electron.WebFrameMain|null}){
 const record=records.get(event.sender.id);if(!record||record.options.kind!=='text'||!event.senderFrame)throw Error('FORBIDDEN');assertSender(event as Electron.IpcMainInvokeEvent,record.window.webContents,record.url);
 return record.ports.assistant?'sudari' as const:'general-writer' as const;
}
let installed=false;
function install(){if(installed)return;installed=true;
 for(const name of ['status','execute','cancel','deliver','close','dirty','exit','navigate'])ipcMain.handle('p2:low-writer:'+name,async(event,...args:unknown[])=>{
  const requestId=randomUUID();try{
   const e=records.get(event.sender.id);if(!e)throw new AiSafetyError('CHANGED','RENDERER_CHANGED');assertSender(event,e.window.webContents,e.url);
   if(name==='exit'){
    const guard=e.ports.exit, id=args[0];
    if(!guard||typeof id!=='string'||args.length!==2||typeof args[1]!=='boolean'||id!==guard.id)throw new AiSafetyError('CHANGED');
    const dirty=e.dirty||args[1];
    const ok=!dirty||await (await import('./rose-confirmation.js')).showRoseConfirmation(e.window,{title:'작성 중인 내용을 닫을까요?',message:'아직 전달하지 않은 AI 입력·결과가 있습니다.',action:'닫기',danger:true});
    guard.answer(event,id,ok);return {ok:true,data:null};
   }
   if(!e.ports.available())throw new AiSafetyError('CHANGED','SHUTTING_DOWN');
   const expected=name==='execute'||name==='dirty'||name==='navigate'?1:0;if(args.length!==expected)throw new AiSafetyError('UNINSPECTABLE');
   const owner={contents:event.sender,frame:event.senderFrame};
   switch(name){
    case 'status':{const s=await e.service.status();const notice=e.ports.assistant?await e.ports.assistant.notice().catch(()=>({text:'',count:0})):undefined;if(notice&&!e.window.isDestroyed()){const b=e.window.getBounds(),area=screen.getDisplayMatching(b).workArea,zoom=e.window.webContents.getZoomFactor(),height=Math.min(Math.round((notice.count?440:392)*zoom),area.height-16),width=Math.min(Math.round(360*zoom),area.width-16);if(b.height!==height||b.width!==width)e.window.setBounds({...b,width,height,x:Math.max(area.x+8,Math.min(b.x,area.x+area.width-width-8)),y:Math.max(area.y+8,Math.min(b.y,area.y+area.height-height-8))});}return {ok:true,data:{connected:s.connected,provider:s.provider,model:s.model,imageModel:s.imageModel,...(notice?{assistantNotice:notice}:{} ),...(e.ports.assistant?.chatState?{providers:sudariProviderStates(s,await e.ports.assistant.chatState(),e.ports.assistant.chat?.hasSudariNative())}:{})}};}
    case 'navigate':{if(!e.ports.assistant||args[0]!=='settings'&&args[0]!=='tasks')throw new AiSafetyError('UNINSPECTABLE');e.ports.assistant.navigate(args[0]);e.window.hide();if(args[0]==='settings'&&!e.dirty)e.window.destroy();return {ok:true,data:null};}
    case 'dirty':if(args[0]===true)e.result=undefined;if(typeof args[0]!=='boolean')throw new AiSafetyError('UNINSPECTABLE');e.dirty=args[0];return {ok:true,data:null};
    case 'execute':{
     const initialEpoch=e.epoch;
     if(e.ports.assistant&&!await e.ports.assistant.allowed())throw new AiSafetyError('CHANGED');
     if(initialEpoch!==e.epoch)throw new AiSafetyError('CANCELLED');
     if(e.running)throw new AiSafetyError('CHANGED','DUPLICATE_REQUEST');
     const v=args[0];if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join(',')!==(e.ports.assistant?.chatState?'brief,month,provider,schoolType':'brief,month,schoolType'))throw new AiSafetyError('UNINSPECTABLE');
     const x=v as {provider?:unknown;brief:unknown;month:unknown;schoolType:unknown};if(typeof x.brief!=='string'||!Number.isInteger(x.month)||Number(x.month)<1||Number(x.month)>12||!['girls','boys','coeducational'].includes(String(x.schoolType)))throw new AiSafetyError('UNINSPECTABLE');
     const old=e.result;e.result=undefined;const ticket=++e.epoch;e.running=true;
     try{
     const s=await e.service.status(),id=randomUUID(),baseline=e.options.baseline??{projectId:'general-writer',projectRevision:0,projectHash:'0'.repeat(64),designRevision:0,designHash:'0'.repeat(64)};
     const input=e.options.kind==='text'?{prompt:x.brief}:e.options.kind==='newsletter-text'?{baseline,requestId:id,month:x.month,schoolType:x.schoolType,brief:x.brief}:{baseline,requestId:id,topicId:e.options.topicId??'general-image',target:{kind:'topic',topicId:e.options.topicId??'general-image'},prompt:x.brief,provider:s.provider,model:s.imageModel,referenceTokens:[]};
     if(ticket!==e.epoch||!e.ports.available())throw new AiSafetyError('CANCELLED');
     const chat=e.ports.assistant?.chat;
     const useChat=x.provider==='chatgpt'&&e.options.kind==='text'&&chat?.sudariReady()?chat:null;
     if(e.ports.assistant?.chatState&&!useChat)assertSudariProvider(x.provider,s);
     const result=useChat?await e.service.lowExecuteChatGpt(owner,x.brief,useChat):await e.service.lowExecute(owner,e.options.kind,input);if(ticket!==e.epoch||e.controller.signal.aborted||records.get(event.sender.id)!==e)throw new AiSafetyError('CANCELLED');e.result=result;e.dirty=true;return {ok:true,data:result};}catch(error){if(ticket===e.epoch)e.result=old;throw error;}finally{if(ticket===e.epoch)e.running=false;}
    }
    case 'cancel':e.epoch++;e.running=false;e.result=undefined;e.service.cancelSafe(owner);return {ok:true,data:null};
    case 'deliver':{
     if(!e.result)throw new AiSafetyError('UNINSPECTABLE');
     const result=e.options.kind==='education-image'?await e.ports.image?.(e.result as Image,e.options):{kind:e.options.kind,value:e.result} as WriterResult;
     if(!result)throw new AiSafetyError('UNINSPECTABLE');e.dirty=false;e.resolve(result);e.window.close();return {ok:true,data:null};
    }
    case 'close':e.window.close();return {ok:true,data:null};
   }
  }catch(error){const code=error instanceof AiError?error.failureCode:'UNKNOWN';return {ok:false,error:{code:'INTERNAL_ERROR',message:error instanceof AiError?error.message:'요청을 완료하지 못했습니다. 기존 입력을 유지합니다.',retryable:false,diagnostic:{code,stage:aiFailureStage(code),requestId,...(error instanceof AiSafetyError?{reason:error.reason}:{})}}};}
 });
}
/** Main-created capability context. No parent text, document or generic IPC is passed in. */
export async function openLowWriter(parent:BrowserWindow,service:AiService,preload:string,input:unknown,ports:WriterPorts):Promise<WriterResult|null>{
 install();if([...records.values()].filter(e=>e.window.getParentWindow()===parent).length>=4)throw new AiSafetyError('CHANGED','DUPLICATE_REQUEST');if(!ports.available()||parent.isDestroyed())throw new AiSafetyError('CHANGED','SHUTTING_DOWN');
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['kind','expectedProvider','baseline','topicId'].includes(k)))throw new AiSafetyError('UNINSPECTABLE');
 const options=input as WriterOptions;if(!['text','newsletter-text','education-image'].includes(options.kind))throw new AiSafetyError('UNINSPECTABLE');
 const selected=await service.status();if(options.expectedProvider!==undefined&&options.expectedProvider!==selected.provider)throw new AiSafetyError('CHANGED','PROVIDER_CHANGED');
 if(options.baseline)newsletterAiBaselineSchema.parse(options.baseline);if(options.topicId!==undefined&&!/^[A-Za-z0-9][A-Za-z0-9-]{0,127}$/.test(options.topicId))throw new AiSafetyError('UNINSPECTABLE');
 // A second window is not a proxy for the parent's original-document contents.
 const isolated=session.fromPartition('low-writer-'+randomUUID());isolated.setPermissionRequestHandler((_w,_p,cb)=>cb(false));isolated.setPermissionCheckHandler(()=>false);isolated.webRequest.onBeforeRequest((d,cb)=>cb({cancel:!d.url.startsWith('data:')}));isolated.on('will-download',e=>e.preventDefault());
 if(!ports.available()||parent.isDestroyed())throw new AiSafetyError('CHANGED','SHUTTING_DOWN');
 const win=new BrowserWindow({parent,...(ports.assistant?{...assistantWindowBounds(),minWidth:280,minHeight:300,titleBarStyle:'hidden' as const,titleBarOverlay:process.platform==='win32'?{color:'#fffdfd',symbolColor:'#8a3f5b',height:36}:false}:{width:720,height:640,minWidth:480,minHeight:400}),title:ports.assistant?'수다리':'일반 AI 작성',backgroundColor:'#fff9fb',webPreferences:{session:isolated,preload,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,webviewTag:false}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));const owner={contents:win.webContents,frame:win.webContents.mainFrame};const revoke=service.registerLowContext(owner,options.kind);
 let resolve!:(v:WriterResult|null)=>void;const result=new Promise<WriterResult|null>(r=>resolve=r),controller=new AbortController();
 const e={window:win,service,url:'',options:structuredClone(options),revoke,result:undefined as unknown,dirty:false,ports,resolve,controller,epoch:0,running:false};records.set(win.webContents.id,e);
 const id=win.webContents.id;win.on('close',event=>{if(ports.assistant&&!parent.isDestroyed()&&ports.exit?.status().phase!=='sealed'){event.preventDefault();win.hide();return;}if(e.dirty&&!parent.isDestroyed()&&ports.exit?.status().phase!=='sealed'){event.preventDefault();void import('./rose-confirmation.js').then(({showRoseConfirmation})=>showRoseConfirmation(win,{title:'작성 중인 내용을 닫을까요?',message:'아직 전달하지 않은 입력과 생성 결과가 있습니다.',action:'닫기',danger:true})).then(ok=>{if(ok){e.dirty=false;win.close();}});}});

 const parentClosed=()=>{e.dirty=false;if(!win.isDestroyed())win.destroy();};
 const cleanup=()=>{controller.abort();e.revoke();e.result=undefined;records.delete(id);parent.off('closed',parentClosed);resolve(null);void isolated.clearStorageData();};win.on('closed',cleanup);parent.once('closed',parentClosed);
 win.webContents.on('will-navigate',event=>{event.preventDefault();service.cancelSafe(owner);});win.webContents.on('render-process-gone',()=>{e.dirty=false;win.destroy();});
 ports.onCreated?.({...(ports.assistant?{show:()=>{if(!win.isDestroyed()){win.setBounds(assistantWindowBounds(win.getBounds().height));win.show();win.focus();}}}:{}),cancel:async()=>{if(win.isDestroyed())return true;if(e.dirty){const {showRoseConfirmation}=await import('./rose-confirmation.js');if(!await showRoseConfirmation(win,{title:'작성 중인 내용을 닫을까요?',message:'입력과 아직 전달하지 않은 결과가 있습니다. 취소하면 계속 편집할 수 있습니다.',action:'닫기',danger:true}))return false;}e.dirty=false;service.cancelSafe({contents:win.webContents,frame:win.webContents.mainFrame});if(ports.assistant)win.destroy();else win.close();return true;}});
 if(win.isDestroyed())return null;
 const artwork=ports.assistant?await readSudariArtwork(join(app.getAppPath(),'main','sudari-assets')):undefined;
 if(win.isDestroyed())return null;
 e.url='data:text/html;charset=utf-8,'+encodeURIComponent(ports.assistant?sudariAssistantHtml(process.platform==='win32',artwork):writerHtml(options.kind));
 ports.exit?.register(win,e.url,'tool');
 await win.loadURL(e.url);
 if(artwork&&!win.isDestroyed())await win.webContents.insertCSS(sudariArtworkCss(artwork));
 if(win.isDestroyed())return null;
 e.url=win.webContents.getURL();revoke();e.revoke=service.registerLowContext({contents:win.webContents,frame:win.webContents.mainFrame},options.kind);ports.exit?.ready({sender:win.webContents,senderFrame:win.webContents.mainFrame},true);await ports.onReady?.();return result;
}
export function writerHtml(kind:WriterOptions['kind']){const nonce=randomUUID(),general=kind==='text';return `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'"><title>일반 AI 작성</title><style>*{box-sizing:border-box}body{font:15px/1.6 sans-serif;background:#fff9fb;color:#332532;margin:20px;max-width:100%;overflow-wrap:anywhere}h1{font-size:22px;color:#783c53}textarea{width:100%;min-height:140px;border:1px solid #b99ba8;border-radius:10px;padding:12px;background:white;color:#332532}#draft{min-height:220px}button,select,input{font:inherit;padding:8px;margin:4px;border:1px solid #b99ba8;border-radius:8px}button{background:#fff;color:#332532}button.primary{background:#803e59;color:white}.actions{display:flex;flex-wrap:wrap;gap:4px}.document{margin-top:18px;padding:16px;border:1px solid #d8bdc8;border-radius:12px;background:#fff}.hint{font-size:.92em}pre{white-space:pre-wrap;overflow-wrap:anywhere}img{max-width:100%;max-height:220px}@media(max-width:520px){body{margin:10px}.actions button{flex:1 1 12rem}}@media(forced-colors:active){button,textarea,input,select,.document{border:2px solid ButtonText}button.primary{forced-color-adjust:auto}}</style><h1>${kind==='newsletter-text'?'보건소식지 원고 작성':kind==='education-image'?'교육용 그림 작성':'일반 AI 작성'}</h1><p>일반 교육·업무 주제를 자유롭게 적어 주세요. 기존 문서·학생자료는 자동으로 가져오지 않습니다. 개인정보와 인증정보는 넣지 마세요.</p><p id="connection">연결 확인 중</p><p>외부 AI 사용에는 요금이 발생할 수 있습니다. 이미 보낸 내용은 취소해도 회수되지 않습니다.</p><label>주제와 요청<textarea id="brief" aria-label="주제와 요청"></textarea></label><div ${kind==='newsletter-text'?'':'hidden'}>월 <input id="month" type="number" min="1" max="12" value="${new Date().getMonth()+1}"><select id="schoolType"><option value="coeducational">남녀공학</option><option value="girls">여학교</option><option value="boys">남학교</option></select></div><div class="actions"><button id="generate" class="primary">작성</button><button id="cancel">요청 취소</button><button id="deliver" disabled>기존 화면으로 결과 전달</button><button id="close">닫기</button></div><p id="notice" role="status" aria-live="polite"></p><section id="result"></section>${general?`<section class="document" aria-labelledby="document-heading"><h2 id="document-heading">검토한 일반 문서</h2><p class="hint">제목·문단·목록·표를 검토한 뒤 새 HWPX로 저장합니다. 원본의 서식·배치와 병합 셀은 완전 보존되지 않을 수 있습니다.</p><label>문서 제목<input id="document-title" maxlength="200"></label><label>검토한 원고<textarea id="draft" aria-describedby="format-limit"></textarea></label><p id="format-limit" class="hint">Markdown 표와 목록은 엔진이 지원하는 범위에서 변환됩니다.</p><div class="actions" id="document-actions"><button id="save-hwpx">HWPX 새 파일 저장</button><button id="cancel-hwpx" disabled>HWPX 저장 취소</button></div><p id="document-status" role="status" aria-live="polite"></p></section>`:''}<script nonce="${nonce}">
const $=id=>document.getElementById(id),api=window.writer;let active=0;const read=r=>{if(!r.ok)throw Error(r.error.message);return r.data;};
api.onExit(id=>api.exit(id,!!$('brief').value||!$('deliver').disabled||!!($('draft')&&$('draft').value)));
api.status().then(r=>{const s=read(r);$('connection').textContent=s.connected?s.provider+' · '+s.model:'기존 AI 연결 설정에서 먼저 연결하세요.';}).catch(()=>{});
$('brief').addEventListener('input',()=>{active++;api.cancel();api.dirty(!!$('brief').value);$('generate').disabled=false;$('deliver').disabled=true;});
$('generate').onclick=async()=>{const ticket=++active;$('generate').disabled=true;$('notice').textContent='작성 중';try{const v=read(await api.execute({brief:$('brief').value,month:Number($('month').value),schoolType:$('schoolType').value}));if(ticket!==active)return;$('result').textContent='';const text=v.text??(v.topics?v.topics.map(t=>t.title+'\\n'+t.lead+'\\n'+t.actions.join('\\n')).join('\\n\\n'):'이미지 후보 · 검토 후 전달하세요.');const pre=document.createElement('pre');pre.textContent=text;$('result').append(pre);if($('draft')&&!$('draft').value)$('draft').value=text;if(v.bytesBase64){const img=document.createElement('img');img.src='data:'+v.mediaType+';base64,'+v.bytesBase64;$('result').append(img);}$('deliver').disabled=false;$('notice').textContent='검토 후 결과를 전달하세요. 기존 원고는 변경하지 않았습니다.';}catch(e){if(ticket===active)$('notice').textContent=e.message;}finally{if(ticket===active)$('generate').disabled=false;}};
$('cancel').onclick=()=>{active++;api.cancel();$('deliver').disabled=true;$('generate').disabled=false;$('notice').textContent='취소했습니다. 기존 입력을 유지합니다.';};$('deliver').onclick=()=>api.deliver();$('close').onclick=()=>api.close();
if($('draft')){let documentJob=null;const busy=value=>{$('save-hwpx').disabled=value;$('cancel-hwpx').disabled=!value;$('document-actions').setAttribute('aria-busy',String(value));};const docStatus=text=>{$('document-status').textContent=text;};const markdown=()=>{const title=$('document-title').value.trim(),body=$('draft').value;if(!title||!body.trim())throw Error('제목과 검토한 원고를 입력해 주세요.');if(title.includes('\\0')||body.includes('\\0')||new TextEncoder().encode(title+'\\n'+body).length>2*1024*1024)throw Error('저장할 원고의 크기 또는 문자를 확인해 주세요.');return '# '+title+'\\n\\n'+body;};
 $('document-title').addEventListener('input',()=>api.dirty(true));$('draft').addEventListener('input',()=>api.dirty(true));
 $('save-hwpx').onclick=async()=>{const focus=$('save-hwpx');busy(true);docStatus('저장 위치를 선택해 주세요.');try{const content=markdown(),cap=read(await api.documents.getCapabilities());if(!cap.success||!cap.output?.available)throw Error('문서 엔진을 사용할 수 없습니다. 기존 원고는 유지됩니다.');const grant=read(await api.documents.selectOutput());if(grant===null){docStatus('저장을 취소했습니다. 기존 원고는 유지됩니다.');return;}const started=read(await api.documents.createHwpx(content,grant.grantId));documentJob=started.jobId;let current=started;for(let i=0;i<600&&['queued','running'].includes(current.status);i++){await new Promise(r=>setTimeout(r,50));current=read(await api.documents.getJobStatus(documentJob));}if(!current.success||current.status!=='succeeded')throw Error(current.errorCode==='CANCELLED'?'HWPX 저장을 취소했습니다.':'HWPX 저장에 실패했습니다. 기존 원고는 유지됩니다.');docStatus('HWPX 새 파일을 저장했습니다: '+current.output.name);}catch(e){docStatus(e.message||'HWPX 저장에 실패했습니다. 기존 원고는 유지됩니다.');}finally{documentJob=null;busy(false);focus.focus();}};
 $('cancel-hwpx').onclick=async()=>{if(documentJob)await api.documents.cancelJob(documentJob);docStatus('HWPX 저장을 취소했습니다. 기존 원고는 유지됩니다.');};
 api.documents.getCapabilities().then(r=>{const cap=read(r);if(!cap.success||!cap.output?.available){$('save-hwpx').disabled=true;docStatus('문서 엔진이 비활성화되어 있습니다. 기존 작성 기능은 계속 사용할 수 있습니다.');}}).catch(()=>{$('save-hwpx').disabled=true;docStatus('문서 엔진을 사용할 수 없습니다. 기존 작성 기능은 계속 사용할 수 있습니다.');});}
</script></html>`;}

export async function confirmLowWriterExit(parent:BrowserWindow):Promise<boolean>{
 const {showRoseConfirmation}=await import('./rose-confirmation.js');
 for(const e of records.values())if(e.window.getParentWindow()===parent&&e.dirty&&!e.window.isDestroyed()){
  const ok=await showRoseConfirmation(e.window,{title:'작성 중인 내용을 닫을까요?',message:'아직 전달하지 않은 AI 입력·결과가 있습니다. 닫기를 취소하면 계속 편집할 수 있습니다.',action:'닫기',danger:true});if(!ok)return false;
 }
 return true;
}

/** Electron DIP workArea respects taskbars/DPI; no character position is changed. */
export function assistantWindowBounds(preferredHeight=392){
 const anchor=screen.getCursorScreenPoint(),area=screen.getDisplayNearestPoint(anchor).workArea;
 return placeAssistantWindow(anchor,area,preferredHeight);
}
