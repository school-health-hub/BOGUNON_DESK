import {useEffect,useState} from 'react';
import type {SudariUpdateStatus} from '../../../update-protocol.js';
import {SurfaceDialog} from '../../SurfaceDialog';

export type SudariUpdateBridge = {
  status():Promise<SudariUpdateStatus>;
  onChange(listener:()=>void):()=>void;
  check():Promise<void>;
  download():Promise<void>;
  cancel():Promise<void>;
  install():Promise<void>;
  answer(id:string,accepted:boolean):Promise<void>;
};

export function useSudariUpdate(api:SudariUpdateBridge|undefined) {
  const [status,setStatus]=useState<SudariUpdateStatus|null>(null);
  const [dismissed,setDismissed]=useState('');
  useEffect(()=>{
    if(!api)return;
    let active=true;
    let sequence=0;
    const refresh=()=>{
      const request=++sequence;
      void api.status().then(value=>{if(active&&request===sequence)setStatus(value);}).catch(()=>{});
    };
    const unsubscribe=api.onChange(refresh);
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    refresh();
    return ()=>{active=false;unsubscribe();window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[api]);

  if(!status)return null;
  const {state,outcome,presentation,suppressed}=status;
  const active=['available','downloading','ready','installing','failed'].includes(state.phase);
  const visibleOutcome=active?undefined:outcome;
  const family=state.phase==='checking'||state.phase==='current'||state.phase==='idle'?'check':state.phase;
  const key=JSON.stringify([presentation,visibleOutcome,state.nextVersion,family]);
  const visible=Boolean(state.confirmationId)||(!document.hidden&&!suppressed&&key!==dismissed&&
    (presentation>0||visibleOutcome||active));
  return {status:{...status,outcome:visibleOutcome},visible,dismiss:()=>setDismissed(key)};
}

const stateCopy={
  unavailable:'이 환경에서는 자동 업데이트를 이용할 수 없어요.',
  idle:'새 버전을 확인할 수 있어요.',
  checking:'새 버전이 있는지 확인하고 있어요.',
  current:'최신 버전을 사용하고 있어요.',
  available:'새 버전이 나왔어요.',
  downloading:'새 버전을 내려받고 있어요.',
  ready:'다운로드와 파일 검증을 마쳤어요.',
  installing:'앱을 종료하고 설치를 진행해요. 설치가 확인되면 다시 열어요.',
  failed:'업데이트를 완료하지 못했어요.',
};

export function SudariUpdateCard({api,status,dismiss,style}:{
  api:SudariUpdateBridge;
  status:SudariUpdateStatus;
  dismiss():void;
  style:React.CSSProperties;
}) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  const {state,outcome}=status;
  const {phase,confirmationId}=state;
  useEffect(()=>{
    if(!confirmationId)return;
    return ()=>{void api.answer(confirmationId,false).catch(()=>{});};
  },[api,confirmationId]);
  const run=async(action:'check'|'download'|'cancel'|'install')=>{
    setBusy(true);setError(false);
    try{await api[action]();}catch{setError(true);}finally{setBusy(false);}
  };
  const answer=(accepted:boolean)=>{
    if(confirmationId)void api.answer(confirmationId,accepted).catch(()=>setError(true));
  };
  return <>
    <section className="sudari-panel sudari-panel-compact sudari-update-panel" data-palette-interactive aria-label="수다리 업데이트" style={style}>
      <div className="sudari-compact">
        <header><strong>수다리 업데이트</strong></header>
        <p role={phase==='failed'||outcome==='recovery'?'alert':'status'}>
          {outcome==='completed'?`${state.currentVersion} 업데이트를 마쳤어요!`:
            outcome==='recovery'?'설치 또는 다시 열기에 문제가 있었어요. 실행 중인 버전을 확인해 주세요.':
            outcome==='uncertain'?'이전 설치 결과를 아직 확인하지 못했어요. 설치가 끝날 때까지 다시 실행하거나 설치하지 마세요.':
            stateCopy[phase]}
        </p>
        {!outcome&&state.nextVersion&&<p>현재 {state.currentVersion} · 새 버전 {state.nextVersion}</p>}
        {!outcome&&state.notes&&(phase==='available'||phase==='ready')&&<details><summary>변경 사항</summary><p className="sudari-update-notes">{state.notes}</p></details>}
        {phase==='downloading'&&<><progress aria-label="다운로드 진행률" max={100} value={state.progress}/>{state.progress!==undefined&&<span>{state.progress}%</span>}</>}
        {!outcome&&state.message&&phase!=='installing'&&<p>{state.message}</p>}
        {error&&<p role="alert">업데이트 요청을 완료하지 못했어요. 다시 시도해 주세요.</p>}
        <footer>
          <button type="button" onClick={dismiss}>{phase==='available'||phase==='ready'?'나중에':'닫기'}</button>
          {!outcome&&phase==='available'&&<button type="button" disabled={busy} onClick={()=>void run('download')}>지금 업데이트</button>}
          {!outcome&&phase==='ready'&&state.installSupported&&<button type="button" disabled={busy} onClick={()=>void run('install')}>설치 및 다시 열기</button>}
          {phase==='downloading'&&<button type="button" onClick={()=>void run('cancel')}>다운로드 취소</button>}
          {!outcome&&phase==='failed'&&<button type="button" disabled={busy} onClick={()=>void run('check')}>다시 확인</button>}
        </footer>
      </div>
    </section>
    {confirmationId&&<SurfaceDialog title="업데이트 설치 전 확인" role="alertdialog" onClose={()=>answer(false)} initialFocus="[data-install-cancel]">
      <p>설치를 시작하면 BOGUNON DESK가 종료됩니다. 저장하지 않은 작업이 있다면 먼저 저장해 주세요.</p>
      <button type="button" data-install-cancel onClick={()=>answer(false)}>계속 작업</button>
      <button type="button" onClick={()=>answer(true)}>저장 완료, 설치</button>
    </SurfaceDialog>}
  </>;
}
