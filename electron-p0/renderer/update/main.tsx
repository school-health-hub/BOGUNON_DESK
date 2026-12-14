import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BrandSymbolIcon} from '../../../src/branding/BrandLogo';
import {SurfaceDialog} from '../SurfaceDialog';
import type {UpdateState} from '../../update-protocol.js';
import './update.css';

const descriptions:Record<UpdateState['phase'],string>={
  unavailable:'이 환경에서는 자동 업데이트를 사용할 수 없습니다.',
  idle:'새 버전을 확인해 주세요.',
  checking:'새 버전이 있는지 확인하는 중입니다.',
  current:'최신 버전을 사용 중입니다.',
  available:'새 버전을 내려받을 수 있습니다.',
  downloading:'새 버전을 내려받고 있습니다.',
  ready:'다운로드를 완료했습니다.',
  installing:'설치 프로그램을 여는 중입니다.',
  failed:'업데이트 작업을 완료하지 못했습니다.',
};

export function releaseHighlights(notes:string|undefined){
  return (notes??'').split(/\r?\n/)
    .map(line=>line.trim())
    .filter(line=>line&&!/^#{1,6}\s|^(?:BOGUNON DESK|v?\d+\.\d+\.\d+)\b|^[-*_]{3,}$/.test(line))
    .map(line=>line.replace(/^(?:[-*•]|\d+[.)])\s+/,'').trim())
    .filter(Boolean)
    .slice(0,3)
    .map(line=>line.length>46?line.slice(0,45).trimEnd()+'…':line);
}

export function UpdateWindow(){
  const [state,setState]=useState<UpdateState|null>(null);
  const [submitting,setSubmitting]=useState(false);
  const [error,setError]=useState('');
  const installButton=useRef<HTMLButtonElement>(null);
  const submitted=useRef<string|undefined>(undefined);
  const actionPending=useRef(false);
  const wasConfirming=useRef(false);
  const confirmationId=state?.confirmationId;
  useEffect(()=>{
    if(confirmationId)return;
    const dismiss=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!event.defaultPrevented)window.electronUpdate.dismiss();};
    window.addEventListener('keydown',dismiss);
    return()=>window.removeEventListener('keydown',dismiss);
  },[confirmationId]);
  useEffect(()=>{
    let active=true;
    let received=false;
    const dispose=window.electronUpdate.onState(value=>{
      received=true;
      if(active)setState(value);
    });
    void window.electronUpdate.status().then(value=>{if(active&&!received)setState(value);})
      .catch(()=>{if(active&&!received)setError('업데이트 상태를 읽지 못했습니다. 다시 시도해 주세요.');});
    return()=>{active=false;dispose();};
  },[]);
  useEffect(()=>{
    if(confirmationId)wasConfirming.current=true;
    else if(wasConfirming.current&&!submitting){
      installButton.current?.focus();
      wasConfirming.current=false;
    }
  },[confirmationId,submitting]);

  async function run(action:'check'|'download'|'install'){
    if(actionPending.current)return;
    actionPending.current=true;
    setSubmitting(true);
    setError('');
    try{setState(await window.electronUpdate[action]());}
    catch{setError('업데이트 작업에 실패했습니다. 다시 시도해 주세요.');}
    finally{actionPending.current=false;setSubmitting(false);}
  }

  function answer(approved:boolean){
    if(!confirmationId||submitted.current===confirmationId)return;
    submitted.current=confirmationId;
    setError('');
    void window.electronUpdate.confirmInstall(confirmationId,approved).catch(()=>{
      submitted.current=undefined;
      setError('설치 선택을 전달하지 못했습니다. 다시 시도해 주세요.');
    });
  }

  const phase=state?.phase;
  const highlights=releaseHighlights(state?.notes);
  const hasCandidate=Boolean(state?.nextVersion&&phase!=='current');
  return <>
    <main className="update-card" aria-label="앱 업데이트">
      <header className="update-header">
        <span className="update-mark"><BrandSymbolIcon size={32}/></span>
        <div><h1>BOGUNON DESK 업데이트</h1><p role="status">{phase?descriptions[phase]:'업데이트 상태 확인 중…'}</p></div>
      </header>
      <section className="update-body">
        {state?.outcome==='completed'&&<p role="status">{state.currentVersion} 업데이트를 마쳤습니다.</p>}
        {state?.outcome==='recovery'&&<p role="alert">설치 또는 다시 열기에 문제가 있었습니다. 실행 중인 버전을 확인해 주세요.</p>}
        {state?.outcome==='uncertain'&&<p role="alert">이전 설치 결과를 확인하지 못했습니다. 설치 프로그램이 실행 중이라면 마칠 때까지 기다려 주세요.</p>}
        <h2>{phase==='available'?'새 업데이트가 있어요':phase==='ready'?'다운로드 완료':phase==='current'?'최신 버전입니다':'앱 업데이트'}</h2>
        <p className="update-version">현재 {state?.currentVersion??'확인 중'}{hasCandidate&&<> <span aria-hidden="true">→</span> 새 버전 {state?.nextVersion}</>}</p>
        {phase==='downloading'&&<div className="update-progress">
          {state?.progress!==undefined&&<p>{state.progress}%</p>}
          {state?.receivedBytes!==undefined&&state.totalBytes!==undefined&&<p>{(state.receivedBytes/2**20).toFixed(2)} / {(state.totalBytes/2**20).toFixed(2)} MiB</p>}
          {state?.bytesPerSecond!==undefined&&<p>평균 {(state.bytesPerSecond/2**10).toLocaleString('ko-KR',{maximumFractionDigits:1})} KiB/s</p>}
          <progress aria-label="다운로드 진행률" max="100" value={state?.progress}/>
        </div>}
        {hasCandidate&&phase!=='downloading'&&phase!=='installing'&&<section className="update-highlights" aria-label="주요 변경 사항">
          <div className="update-highlights-heading">
            <h3>주요 변경 사항</h3>
            <button type="button" className="update-link" onClick={()=>void window.electronUpdate.openReleaseDetails().catch(()=>setError('릴리스 상세 페이지를 열지 못했습니다.'))}>자세히 보기</button>
          </div>
          {highlights.length?<ul>{highlights.map((line,index)=><li key={index}>{line}</li>)}</ul>:<p>표시할 변경 사항이 없습니다.</p>}
        </section>}
        {phase==='ready'&&!state?.installSupported&&<p role="status">이 환경에서는 앱에서 바로 설치할 수 없습니다.</p>}
        {state?.message&&<p role={phase==='failed'?'alert':'status'}>{state.message}</p>}
        {error&&!confirmationId&&<p role="alert">{error}</p>}
      </section>
      <footer className="update-actions">
        <button type="button" onClick={()=>window.electronUpdate.dismiss()}>{phase==='downloading'?'계속 작업':phase==='failed'?'닫기':'나중에 하기'}</button>
        {(phase==='idle'||phase==='current'||phase==='failed'||(!phase&&error))&&<button type="button" className="update-primary" disabled={submitting} onClick={()=>void run('check')}>{phase==='failed'||error?'다시 시도':'업데이트 확인'}</button>}
        {phase==='available'&&<button type="button" className="update-primary" disabled={submitting} onClick={()=>void run('download')}>업데이트 받기</button>}
        {phase==='downloading'&&<button type="button" onClick={()=>void window.electronUpdate.cancel().then(setState).catch(()=>setError('다운로드를 취소하지 못했습니다. 다시 시도해 주세요.'))}>다운로드 취소</button>}
        {phase==='ready'&&state?.installSupported&&<button type="button" ref={installButton} className="update-primary" disabled={submitting} onClick={()=>void run('install')}>새 버전 설치하기</button>}
      </footer>
    </main>
    {confirmationId&&<SurfaceDialog title="업데이트 설치 전 확인" onClose={()=>answer(false)}
      overlayClassName="update-install-overlay" initialFocus="[data-install-cancel]"
      role="alertdialog" describedBy="install-description" hideCloseButton>
      <div id="install-description">
        <p>설치를 시작하면 BOGUNON DESK가 종료됩니다.</p>
        <p>저장하지 않은 작업이 있다면 먼저 저장해 주세요.</p>
      </div>
      {error&&<p role="alert">{error}</p>}
      <footer className="update-actions">
        <button type="button" data-install-cancel onClick={()=>answer(false)}>계속 작업</button>
        <button type="button" className="update-primary" onClick={()=>answer(true)}>저장 완료, 설치</button>
      </footer>
    </SurfaceDialog>}
  </>;
}
document.body.classList.add('electron-soft-rose');
const root=document.getElementById('root');
if(root)createRoot(root).render(<React.StrictMode><UpdateWindow/></React.StrictMode>);
