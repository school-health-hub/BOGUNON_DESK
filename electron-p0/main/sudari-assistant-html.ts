import {randomUUID} from 'node:crypto';
import type {SudariArtwork} from './sudari-assistant-assets.js';
/** Static UI for the existing isolated text context. All text becomes textContent, never HTML. */
export function sudariAssistantHtml(nativeCaption=false,artwork:SudariArtwork={}){const nonce=randomUUID();return `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'"><title>수다리</title><style>
*{box-sizing:border-box}body{margin:0;background:#fffdfd;color:#243246;font:14px/1.5 'Malgun Gothic',sans-serif;height:100vh;overflow:hidden}main{height:100%;display:flex;flex-direction:column;padding:14px 16px;gap:9px}header{display:flex;align-items:center;justify-content:space-between;min-height:32px;app-region:drag;padding-right:${nativeCaption?'140px':'4px'}}header strong{font-size:18px}button,textarea{font:inherit;color:inherit}button{border:1px solid #e9dde2;border-radius:9px;background:#fff9fb;padding:7px 10px;cursor:pointer;min-height:34px;app-region:no-drag}button:hover{background:#f7dce4}button:disabled{opacity:.6;cursor:default}header button{color:#8a3f5b;border:0;background:transparent;font-size:12px;padding:0 8px}#close{font-size:19px}h2,p{margin:0}h2{font-size:16px}small,.muted{font-size:12px;color:#626874}.greeting{font-size:13px}.notification{padding:9px 10px;background:#fff9fb;border:1px solid #e9dde2;border-radius:10px;font-size:12px;display:flex;gap:8px;align-items:center}.notification span{flex:1}textarea{width:100%;height:92px;resize:none;min-height:60px;padding:10px;border:1px solid #8a7680;border-radius:10px;background:#fff9fb}textarea:focus-visible,button:focus-visible{outline:2px solid #8a3f5b;outline-offset:1px}button.primary{background:#8a3f5b;color:white;border-color:#8a3f5b;min-height:40px}.actions{display:flex;gap:6px}.actions .primary{flex:1}.suggestions{display:flex;gap:5px;flex-wrap:wrap}.suggestions button{font-size:12px;min-height:30px;padding:4px 8px}#notice{font-size:12px;color:#626874;min-height:18px;overflow-wrap:anywhere}footer{display:flex;align-items:center;gap:6px;border-top:1px solid #e9dde2;padding-top:8px;margin-top:auto;font-size:11px}footer span{flex:1}footer button{font-size:11px;padding:4px 7px;min-height:30px}.grow{flex:1;min-height:0}.result-screen{display:flex;flex:1;min-height:0;flex-direction:column;gap:8px}#result,#history{flex:1;min-height:0;overflow:auto;padding:10px;border:1px solid #e9dde2;border-radius:10px;background:#fff9fb;white-space:pre-wrap;overflow-wrap:anywhere}#history article{border-bottom:1px solid #e9dde2;padding:10px 0}#result[contenteditable]:focus-visible{outline:2px solid #8a3f5b;outline-offset:1px}#reset-check{padding:10px;background:#fff9fb;border:1px solid #e9dde2;border-radius:10px;font-size:12px}[hidden]{display:none!important}@media(max-height:360px){main{padding:8px 12px;gap:4px}.greeting{display:none}textarea{height:50px;min-height:50px}.notification{padding:5px}header{min-height:28px}.suggestions{flex-wrap:nowrap}.suggestions button{min-height:26px;padding:3px 5px;font-size:11px;white-space:nowrap}footer button{font-size:10px;padding:3px 4px}footer span{min-width:0;overflow-wrap:anywhere}}
body{color:#392b32;background:#fffaf5;font:14px/1.45 Pretendard,'Malgun Gothic',sans-serif}
main{padding:12px 14px;gap:8px;overflow:auto}
header{flex:none;min-height:38px;gap:6px}header strong{color:#813f59;font:${artwork.wordmark?'400 27px SudariWordmark,':'750 22px '}Pretendard,sans-serif;line-height:1.2${artwork.wordmark?';letter-spacing:1.1px':''}}
header .identity{display:flex;align-items:center;gap:6px;min-width:0}header .sudari-avatar{width:30px;height:32px;border-radius:12px;background:#f8e9e4 center / contain no-repeat;flex:none}
.greeting{display:block;font-size:16px;font-weight:650}.notification{background:#fff1ee;padding:4px 8px;font-size:12px}.notification button{min-height:28px;padding:3px 8px;border-radius:999px;color:#74334c}
#compose{position:relative}textarea{display:block;height:74px;min-height:63px;background:#fffdfb;border-color:#d4aeb9;padding:8px 10px}
.actions{justify-content:flex-end;margin-top:4px}.actions .primary{flex:0 0 auto;min-height:32px;padding:5px 16px;border-radius:999px}
.suggestions{gap:4px;flex-wrap:wrap}.suggestions button{border-radius:999px;font-size:12px;background:#faedf0;padding:3px 8px;min-height:26px}
#notice{min-height:0;font-size:12px;color:#704959}#notice:empty,.grow{display:none}
footer{flex:none;display:grid;gap:2px;padding-top:5px}footer button{padding:2px 7px;min-height:24px;border:0;background:transparent;color:#753650}
.connection-row,.conversation-row{display:flex;align-items:center;justify-content:space-between;gap:4px}.conversation-row{justify-content:flex-end}
footer select{font:600 12px Pretendard,'Malgun Gothic',sans-serif;color:#513645;background:#fffdfb;border:1px solid #e4c6d0;border-radius:7px;min-height:25px;max-width:70%}
#connection{font-size:12px;color:#674b57;overflow-wrap:anywhere}
textarea:focus-visible,button:focus-visible,select:focus-visible{outline:2px solid #8a3f5b;outline-offset:1px}
@media(max-height:355px){main{padding:8px 10px;gap:5px}.greeting{font-size:14px}textarea{height:54px;min-height:54px}}
</style><main><header><div class="identity">${artwork.character?`<span class="sudari-avatar" aria-hidden="true"></span>`:''}<strong>SUDARI</strong></div><button id="close" ${nativeCaption?'hidden':''} aria-label="수다리 잠시 닫기">×</button></header><p class="greeting">선생님, 오늘은 무엇을 도와드릴까요?</p><aside id="notification" class="notification" hidden><span id="notification-text"></span><button id="tasks">오늘 업무 확인</button></aside>
<section id="compose"><label for="brief" class="muted">수다리에게 요청하기</label><textarea id="brief" aria-label="수다리에게 요청하기" placeholder="문장 다듬기, 메신저 문구, 업무 질문…" maxlength="16000"></textarea><div class="actions"><button id="generate" class="primary">전송</button><button id="cancel" hidden>요청 취소</button></div></section>
<div id="suggestions" class="suggestions"><button data-example="다음 문장을 다듬어 주세요: ">문장 다듬기</button><button data-example="업무 메신저 문구를 작성해 주세요: ">메신저 작성</button><button data-example="다음 업무에 대해 알려 주세요: ">업무 질문</button></div><div id="result-screen" class="result-screen" hidden><h2>수다리의 답변</h2><div id="result" role="textbox" aria-label="검토할 답변" contenteditable="plaintext-only"></div><div class="actions"><button id="copy">복사</button><button id="revise">추가 수정 요청</button><button id="next">새 요청</button></div><small>AI 답변은 검토 후 활용해 주세요.</small></div><div id="history" hidden aria-label="이번 대화 기록"></div><div id="reset-check" hidden>현재 입력과 이번 대화를 정리할까요?<div class="actions"><button id="reset-keep">계속 작성</button><button id="reset-confirm">대화 정리</button></div></div><p id="notice" role="status"></p><div class="grow" id="spacer"></div><footer><div class="connection-row"><select aria-label="AI 연결 방식" id="provider" hidden><option value="">연결 방식 선택</option><option value="chatgpt">ChatGPT 계정</option><option value="openai">OpenAI API</option><option value="gemini">Gemini API</option></select><button id="settings" aria-label="AI 연결 설정">연결 설정</button></div><span id="connection" role="status">연결 확인 중</span><div class="conversation-row"><button id="history-toggle">이번 대화</button><button id="reset">새 대화</button></div></footer></main><script nonce="${nonce}">
const $=id=>document.getElementById(id),api=window.writer;let epoch=0,busy=false,connected=false,composing=false,providers=null,selected="",statusSequence=0;const turns=[];const read=r=>{if(!r.ok){const reason=r.error.diagnostic&&r.error.diagnostic.reason;const error=Error(reason==='ACCOUNT_CHANGED'?'AI 연결이 변경되어 전송을 차단했어요. 입력은 유지됩니다. 내용을 확인한 뒤 새 대화로 정리하고 AI 연결 설정에서 새 창을 열어 주세요.':r.error.message);error.reason=reason;throw error;}return r.data;};
function syncDirty(){api.dirty(!!$('brief').value||!!$('result').textContent||turns.length>0);}
const providerLabels={chatgpt:'ChatGPT 계정',openai:'OpenAI API',gemini:'Gemini API'};
const reasonLabels={NOT_CONNECTED:'미연결',CONNECTING:'연결 확인 중',PLAN_REQUIRED:'플랜 사용 권한 없음',MODEL_REQUIRED:'모델 확인 필요',LEGACY_BLOCKED:'로그인 완료 · 생성 보류',AUTH_EXPIRED:'다시 로그인해 주세요',USAGE_LIMIT:'사용량 한도 도달',RATE_LIMIT:'일시 요청 제한',CONNECTION_ERROR:'연결 확인 필요',BUSY:'확인 또는 처리 중'};
function renderConnection(){
 const state=providers?.find(item=>item.id===selected);
 connected=state?.execution==='ready';
 const detail=state?.reason==='LEGACY_BLOCKED'&&state.plan==='not-granted'?'로그인 완료 · 플랜 사용 권한 없음 · 생성 보류':reasonLabels[state?.reason]||'사용 가능';
 $('connection').textContent=state?providerLabels[state.id]+' · '+detail:'연결 방식을 선택해 주세요.';
 $('provider').disabled=busy;$('brief').readOnly=busy||!connected;refreshSend();
}
function refreshSend(){ $('generate').disabled=busy||!connected||!$('brief').value.trim(); }
$('provider').onchange=()=>{selected=$('provider').value;renderConnection();};
function status(){
 const ticket=++statusSequence;
 api.status().then(r=>{
  if(ticket!==statusSequence)return;
  const s=read(r);
  if(Array.isArray(s.providers)){
   const prior=providers;providers=s.providers;$('provider').hidden=false;
   if(!prior){
    const candidates=providers.filter(item=>item.auth==='authenticated');
    if(candidates.length===1)selected=candidates[0].id;
    $('provider').value=selected;
   }
   for(const option of $('provider').options){
    const state=providers.find(item=>item.id===option.value);
    if(state)option.textContent=providerLabels[state.id]+(state.auth==='authenticated'?' · 연결됨':'');
   }
   renderConnection();
  }else{
   connected=s.connected;$('connection').textContent=connected?s.provider+' · '+s.model:'AI 미연결';
   $('brief').readOnly=busy||!connected;refreshSend();
  }
  const n=s.assistantNotice;
  $('notification').hidden=!n||!n.count;$('notification-text').textContent=n&&n.count?'오늘 확인할 업무 '+n.count+'건':'';
 }).catch(()=>{
  if(ticket!==statusSequence)return;
  connected=false;$('brief').readOnly=true;refreshSend();$('connection').textContent='연결 상태를 확인하지 못했어요.';
 });
}
function compose(){ $('compose').hidden=false;$('suggestions').hidden=false;$('result-screen').hidden=true;$('history').hidden=true;$('spacer').hidden=false;$('brief').focus();}
function result(){ $('compose').hidden=true;$('suggestions').hidden=true;$('result-screen').hidden=false;$('history').hidden=true;$('spacer').hidden=true;}
async function send(){if(busy||!connected||!$('brief').value.trim()||composing)return;const text=$('brief').value,ticket=++epoch;busy=true;$('provider').disabled=true;$('generate').disabled=true;$('brief').readOnly=true;$('cancel').hidden=false;$('suggestions').hidden=true;$('notice').textContent='수다리가 생각하고 있어요…';try{const v=read(await api.execute({brief:text,month:1,schoolType:'coeducational',...(providers?{provider:selected}:{})}));if(ticket!==epoch)return;if(typeof v.text!=='string')throw Error('답변을 확인하지 못했어요.');turns.push({request:text,response:v.text});if(turns.length>10)turns.shift();$('result').textContent=v.text;$('brief').value='';result();$('notice').textContent='답변이 준비됐어요.';syncDirty();}catch(e){if(ticket===epoch){$('notice').textContent=e.reason==='ACCOUNT_CHANGED'?e.message:e.message+' 입력을 확인하고 전송을 다시 눌러 주세요.';compose();}}finally{if(ticket===epoch){busy=false;$('provider').disabled=false;$('cancel').hidden=true;$('brief').readOnly=!connected;$('generate').disabled=!connected||!$('brief').value.trim();}}}
$('brief').addEventListener('input',()=>{syncDirty();$('generate').disabled=busy||!connected||!$('brief').value.trim();});$('brief').addEventListener('compositionstart',()=>composing=true);$('brief').addEventListener('compositionend',()=>composing=false);$('brief').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!composing){e.preventDefault();send();}});$('generate').onclick=send;
$('cancel').onclick=()=>{epoch++;busy=false;$('provider').disabled=false;api.cancel();$('brief').value='';$('brief').readOnly=!connected;refreshSend();$('cancel').hidden=true;$('notice').textContent='요청을 취소했어요.';compose();syncDirty();};
for(const button of document.querySelectorAll('[data-example]'))button.onclick=()=>{if(busy||!connected)return;if(!$('brief').value)$('brief').value=button.dataset.example;syncDirty();$('generate').disabled=false;$('brief').focus();};
$('copy').onclick=()=>{const selection=getSelection(),range=document.createRange();range.selectNodeContents($('result'));selection.removeAllRanges();selection.addRange(range);let ok=false;try{ok=document.execCommand('copy');}catch{}$('notice').textContent=ok?'답변을 복사했어요.':'답변을 선택했어요. Ctrl+C로 복사하세요.';};
$('result').addEventListener('input',syncDirty);$('revise').onclick=()=>{if(busy)return;const prefix='다음 문안을 수정해 주세요. 수정 방향: ';$('brief').value=prefix+String.fromCharCode(10)+String.fromCharCode(10)+$('result').textContent;compose();$('brief').setSelectionRange(prefix.length,prefix.length);$('brief').scrollTop=0;syncDirty();$('generate').disabled=!connected;};$('next').onclick=()=>{compose();$('notice').textContent='새 요청을 입력해 주세요.';};
$('history-toggle').onclick=()=>{if(busy)return;$('compose').hidden=true;$('suggestions').hidden=true;$('result-screen').hidden=true;$('history').hidden=false;$('spacer').hidden=true;$('history').textContent='';if(!turns.length)$('history').textContent='이번 창에서 작성한 대화가 없어요.';for(const turn of turns){const article=document.createElement('article');article.textContent='나: '+turn.request+String.fromCharCode(10)+'수다리: '+turn.response;$('history').append(article);}const back=document.createElement('button');back.textContent='요청으로 돌아가기';back.onclick=compose;$('history').append(back);};
$('reset').onclick=()=>{if(busy)return;$('reset-check').hidden=false;};$('reset-keep').onclick=()=>{$('reset-check').hidden=true;};$('reset-confirm').onclick=()=>{epoch++;api.cancel();turns.length=0;$('brief').value='';$('result').textContent='';$('history').textContent='';$('reset-check').hidden=true;compose();$('notice').textContent='새 대화를 시작해요.';syncDirty();$('generate').disabled=true;};
const navigate=target=>api.navigate(target).then(read).catch(e=>{$('notice').textContent=e.message;});$('settings').onclick=()=>navigate('settings');$('tasks').onclick=()=>navigate('tasks');$('close').onclick=()=>api.close();api.onExit(id=>api.exit(id,!!$('brief').value||!!$('result').textContent||turns.length>0));window.addEventListener('focus',status);status();
</script></html>`;}
