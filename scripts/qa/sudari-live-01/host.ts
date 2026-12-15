import {app,BrowserWindow,dialog,ipcMain,session,shell} from 'electron';
import {createHash,randomUUID} from 'node:crypto';
import {existsSync,lstatSync,mkdirSync,readFileSync,realpathSync} from 'node:fs';
import {isAbsolute,join,resolve} from 'node:path';
import {AiService} from '../../../electron-p0/main/ai-service.js';
import {loadChatGptNative,readChatGptAddonDigest} from '../../../electron-p0/main/chatgpt-native.js';
import {ChatGptProcess} from '../../../electron-p0/main/chatgpt-process.js';
import {ChatGptService} from '../../../electron-p0/main/chatgpt-service.js';
import {openLowWriter,type WriterControl} from '../../../electron-p0/main/low-writer.js';
import {assertSender} from '../../../electron-p0/main/policy.js';
import {oneRequest,prompt} from './boundary.js';

const approvedSha='f64edff46c75306ba40c9b66211fc25f1824eee8b4037bad49875d442d407073';
const approvedSource='033052617b320c08a87a9dd3d109b8e74e4434bf';
const title='SUDARI LIVE-01 · 격리 검수';
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-background-networking');

async function run(){
  const local=process.env.LOCALAPPDATA;
  if(process.platform!=='win32'||process.arch!=='x64'||!local||!isAbsolute(local))throw Error('Windows x64 검수 환경이 필요합니다.');
  const profile=join(realpathSync(local),'BOGUNON-SUDARI-LIVE-01');
  mkdirSync(profile,{recursive:true});
  if(lstatSync(profile).isSymbolicLink()||realpathSync(profile).toLowerCase()!==resolve(profile).toLowerCase())throw Error('검수 프로필 경로 확인 실패');
  app.setName('BOGUNON-SUDARI-LIVE-01');
  app.setPath('userData',profile);
  const sessionRoot=join(profile,'session');
  mkdirSync(sessionRoot,{recursive:true});
  if(realpathSync(sessionRoot).toLowerCase()!==resolve(sessionRoot).toLowerCase())throw Error('검수 세션 경로 확인 실패');
  app.setPath('sessionData',sessionRoot);
  if(!app.requestSingleInstanceLock()){app.exit(0);return;}
  const root=app.getAppPath();
  const source=JSON.parse(readFileSync(join(root,'build-meta.json'),'utf8'));
  if(source.sourceSha!==approvedSource||readChatGptAddonDigest(root)!==approvedSha)throw Error('검수 Native Source 불일치');
  const authPath=join(root,'chatgpt-auth-cli.exe');
  const authDigest=readFileSync(join(root,'auth.sha256'),'utf8').trim();
  if(!/^[a-f0-9]{64}$/.test(authDigest)||createHash('sha256').update(readFileSync(authPath)).digest('hex')!==authDigest)throw Error('인증 실행 파일 무결성 확인 실패');
  const data=join(profile,'chatgpt');
  const spent=join(profile,'request-used.json');
  const native=loadChatGptNative(root,data,approvedSha);
  if(!native)throw Error('검수용 ChatGPT 모듈을 열 수 없습니다.');
  await app.whenReady();
  let closing=false;
  let displayedModel:string|null=null;
  let writer:WriterControl|undefined;
  let pending:Promise<unknown>|null=null;
  const runner=new ChatGptProcess(authPath,data,url=>shell.openExternal(url));
  const chat=new ChatGptService(runner,async()=>false,oneRequest(native,spent,()=>!closing,model=>{displayedModel=model;}));
  const ai=new AiService({
    available:()=>!closing,
    vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{throw Error('API key disabled');},clear:async()=>{}},
    fetch:async()=>{throw Error('API providers disabled');},
    readClipboard:async()=>'',clearClipboard:async()=>{},reviewKey:async()=>false,reviewSend:async()=>false,
  });
  const partition=session.fromPartition('sudari-live-control');
  partition.setPermissionRequestHandler((_c,_p,reply)=>reply(false));
  partition.setPermissionCheckHandler(()=>false);
  partition.webRequest.onBeforeRequest((details,reply)=>reply({cancel:!details.url.startsWith('data:')}));
  const parent=new BrowserWindow({title,width:515,height:520,webPreferences:{session:partition,
    preload:join(root,'settings-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}});
  parent.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  parent.webContents.on('will-navigate',event=>event.preventDefault());
  const nonce=randomUUID();
  const url='data:text/html;charset=utf-8,'+encodeURIComponent(settings(nonce));
  const projection=()=>{
    const s=chat.snapshot();
    return {connected:Boolean(s.accountId),plan:s.planUsageEnabled,phase:s.phase,models:s.models.map(model=>model.id),model:s.model,
      spent:existsSync(spent),completedModel:displayedModel,notice:s.phase==='disconnected'?'격리 검수 프로필에서 연결을 확인하세요.':s.notice};
  };
  for(const action of ['status','sign-in','models','select','open'] as const){
    ipcMain.handle('sudari-live:'+action,async(event,...args:unknown[])=>{
      assertSender(event,parent.webContents,url);
      if(closing||args.length!==(action==='select'?1:0))throw Error('허용되지 않은 검수 요청');
      try{
        if(action==='status')await chat.status();
        if(action==='sign-in'){
          const state=await chat.status();
          if(!state.accountId||state.phase==='reauthentication-required')await chat.signIn();
        }
        if(action==='models'){
          const state=await chat.status();
          if(!state.planUsageEnabled)return {...projection(),error:'계정에서 직접 플랜 사용 권한이 확인되지 않았습니다.'};
          await chat.refreshModels();
        }
        if(action==='select')await chat.selectModel({model:args[0]});
        if(action==='open'){
          if(existsSync(spent)||!chat.sudariReady())return {...projection(),error:'플랜 및 모델을 확인하세요. 전송 기회를 사용했다면 다시 실행할 수 없습니다.'};
          if(writer)writer.show?.();
          else if(!pending){
            pending=openLowWriter(parent,ai,join(root,'preload.cjs'),{kind:'text'},{
              available:()=>!closing,onCreated:control=>{writer=control;},
              assistant:{chat,chatState:()=>chat.status(),allowed:async()=>!existsSync(spent),
                notice:async()=>({text:'',count:0}),navigate:()=>{parent.show();parent.focus();}},
            }).catch(()=>{if(!closing)dialog.showErrorBox(title,'수다리 검수 창을 열지 못했습니다.');})
              .finally(()=>{pending=null;writer=undefined;});
          }
        }
        return projection();
      }catch{return {...projection(),error:chat.snapshot().notice};}
    });
  }
  parent.on('close',event=>{
    if(closing)return;
    event.preventDefault();
    void (async()=>{
      if(writer&&!await writer.cancel())return;
      closing=true;chat.dispose();ai.dispose();parent.destroy();app.quit();
    })();
  });
  await parent.loadURL(url);
  if(!await parent.webContents.executeJavaScript('typeof window.live?.status === "function"'))throw Error('검수 화면 연결 실패');
  console.log('SUDARI_LIVE_READY');
}

function settings(nonce:string){return `<!doctype html><meta charset=utf-8>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'">
<title>${title}</title>
<style>body{font:15px system-ui;margin:24px;background:#fff6f7;color:#39232b}button,select{padding:8px;margin:4px;border:1px solid #b4798c;border-radius:8px;background:#fff}pre{white-space:pre-wrap}button:disabled{opacity:.55}</style>
<h1>${title}</h1><p>승인한 문장만 한 번 전송합니다. 학생정보를 입력하지 마세요.</p>
<blockquote>${prompt}</blockquote>
<button id="status">상태 확인</button><button id="signIn">ChatGPT 계정 연결</button><button id="models">모델 조회</button>
<label>모델 <select id="select" disabled></select></label><button id="open" disabled>수다리 열기</button>
<pre id="summary" aria-live="polite"></pre>
<script nonce="${nonce}">
const $=id=>document.getElementById(id);
const phase={disconnected:'미연결',authenticating:'인증 중',ready:'인증됨','permission-required':'플랜 권한 없음','reauthentication-required':'재인증 필요','usage-limit':'사용량 한도','temporary-error':'연결 오류'};
function render(s){
 $('summary').textContent=['인증 '+(phase[s.phase]||'확인 필요'),'플랜 사용 권한 '+(s.plan?'확인됨':s.connected?'미확인 또는 미부여':'미확인'),'모델 '+(s.model||'조회 전'),'요청 '+(s.completedModel?'응답 완료':s.spent?'전송 기회 사용':'미전송'),s.error||s.notice].join(String.fromCharCode(10));
 $('select').replaceChildren(...s.models.map(model=>new Option(model,model,false,model===s.model)));
 $('select').disabled=!s.models.length||s.spent;
 $('open').disabled=!s.model||!s.plan||s.spent;
 $('models').disabled=!s.plan||s.spent;
 $('signIn').disabled=(s.connected&&s.phase!=='reauthentication-required')||s.spent;
}
let busy=false;
async function invoke(name,...args){
 if(busy)return;busy=true;for(const button of document.querySelectorAll('button'))button.disabled=true;
 try{render(await window.live[name](...args));}catch{$('summary').textContent='검수 상태를 확인하지 못했습니다.';}finally{busy=false;$('status').disabled=false;}
}
for(const name of ['status','signIn','models','open'])$(name).onclick=()=>invoke(name);
$('select').onchange=e=>invoke('select',e.target.value);
void invoke('status');
</script>`;}
void run().catch(()=>{dialog.showErrorBox(title,'검수 빌드를 시작하지 못했습니다. 파일 무결성 및 격리 프로필을 확인하세요.');app.exit(1);});
