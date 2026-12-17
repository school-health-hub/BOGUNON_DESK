import {monthlyTopics} from '../../../electron-p0/newsletter-archive';
import {useUpdateWorkGuard} from '../../components/workspace/UpdateWorkGuard';
import {useEffect,useState,useRef} from 'react';
import {FINISHED_PAGES,FINISHED_LABELS,type FinishedPage,type FinishedSnapshot,type FinishedRequest,type FinishedResult,type FinishedBridge,type FinishedSelection} from '../../../electron-p0/finished-newsletter-protocol';
import {inspectUserImage} from '../userImageImport';
import {SurfaceDialog} from '../../../electron-p0/renderer/SurfaceDialog';
import './finished-newsletter.css';
type Props={api?:FinishedBridge;onPendingChange?:(pending:boolean)=>void;onClose:()=>void;closeRequest?:number;onCloseRequestResolved?:(closed:boolean)=>void};
const source=(base64:string)=>`data:image/png;base64,${base64}`;
function base64(bytes:Uint8Array){let text='';for(const b of bytes)text+=String.fromCharCode(b);return btoa(text);}
export function FinishedNewsletterStudio({api=window.electronWork?.newsletter?.finished,onPendingChange,onClose,closeRequest,onCloseRequestResolved}:Props){
 const [month,setMonth]=useState(()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;});
 const [rows,setRows]=useState<readonly {id:string;month:string}[]>([]),[chosen,setChosen]=useState('');
 const [snapshot,setSnapshot]=useState<FinishedSnapshot>(),[page,setPage]=useState<FinishedPage>('a4');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const [pendingFiles,setPendingFiles]=useState<readonly {file:File;page:FinishedPage}[]>([]),[mapped,setMapped]=useState(false);
 const [oldRevision,setOldRevision]=useState(0),[oldImage,setOldImage]=useState(''),[large,setLarge]=useState(false);
 const pending=busy||pendingFiles.length>0;
 useUpdateWorkGuard('보건소식지 완성 이미지',pending);
 const fileInput=useRef<HTMLInputElement>(null);
 const handledClose=useRef(0);
 useEffect(()=>{onPendingChange?.(pending);return()=>onPendingChange?.(false);},[pending,onPendingChange]);
 useEffect(()=>{if(closeRequest===undefined||closeRequest<=handledClose.current)return;handledClose.current=closeRequest;if(pending){setError('파일 등록을 마치거나 선택 취소 후 닫아 주세요.');onCloseRequestResolved?.(false);}else{onClose();onCloseRequestResolved?.(true);}},[closeRequest]);
 async function call(request:FinishedRequest):Promise<FinishedResult>{if(!api)throw Error('이 실행본에는 완성 이미지 연결이 없습니다.');const r=await api.call(request);if(!r.ok)throw Error(r.error.message);return r.data;}
 function accept(data:FinishedResult){if(data&&typeof data==='object'&&'project'in data){setSnapshot(data);setChosen(data.project.id);setOldRevision(0);setOldImage('');return data;}return undefined;}
 async function list(){const data=await call({action:'list'});if(Array.isArray(data))setRows(data);}
 useEffect(()=>{let active=true;if(api)void api.call({action:'list'}).then(r=>{if(active&&r.ok&&Array.isArray(r.data))setRows(r.data);if(active&&!r.ok)setError(r.error.message);}).catch(()=>{if(active)setError('프로젝트 목록을 읽지 못했습니다.');});return()=>{active=false;};},[api]);
 async function perform(fn:()=>Promise<void>){setBusy(true);setError('');setMessage('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'작업을 완료하지 못했습니다.');}finally{setBusy(false);}}
 const [models,setModels]=useState<readonly string[]>([]);
 const [model,setModel]=useState('');
 const [limited,setLimited]=useState(false);
 const [generating,setGenerating]=useState(false);
 async function refreshModels(){
  setLimited(false);
  setModel('');
  setModels([]);
  const response=await window.electronWork?.ai?.status();
  if(response?.ok){
   setModels(response.data.imageModels.map(item=>item.id));
   setModel(response.data.imageModel??'');
  }
 }
 useEffect(()=>{if(snapshot)void refreshModels().catch(()=>setError('AI 연결을 확인하세요.'));},[snapshot?.project.id]);
 useEffect(()=>setLimited(false),[snapshot?.head]);
 async function generate(){
  if(!context||!limited||!model)return;
  setLimited(false);
  setGenerating(true);
  try{
   if(accept(await call({action:'generate',...context,model,limitedBillingConfirmed:true}))){
    setMessage('완성 이미지 8장을 새 버전으로 등록했습니다. 한글과 수달쌤을 확인한 뒤 페이지별로 승인하세요.');
   }
  }finally{setGenerating(false);}
 }
 const [waiting,setWaiting]=useState(false);
 const stopRequested=useRef(false);
 useEffect(()=>()=>{stopRequested.current=true;},[]);
 async function produce(){
  if(!context)return;
  stopRequested.current=false;
  await call({action:'prepare',...context});
  setWaiting(true);
  try{
   while(!stopRequested.current){
    await new Promise(resolve=>setTimeout(resolve,2500));
    if(stopRequested.current)break;
    const result=await call({action:'collect',...context});
    if(accept(result)){
     setMessage('8장을 새 버전으로 저장했습니다. 한글과 수달쌤을 확인한 뒤 페이지별로 승인하세요.');
     return;
    }
   }
   setMessage('자동 등록 대기를 종료했습니다. 작업 폴더는 유지됩니다.');
  }finally{
   setWaiting(false);
   await api?.call({action:'stop',...context});
  }
 }
 const versions=snapshot?.project.pages[page]??[],current=versions.at(-1),image=snapshot?.images[page];
 const context=snapshot?{id:snapshot.project.id,expected:snapshot.head}:null;
 async function upload(){if(!context)return;const files=[];let total=0;
  for(const entry of pendingFiles){if(entry.file.type!=='image/png')throw Error('완성 페이지는 PNG 원본만 등록합니다.');const imported=await inspectUserImage(entry.file);if(imported.bytes.length>12*1024*1024)throw Error('페이지당 12 MiB 이하의 PNG를 선택해 주세요.');total+=imported.bytes.length;if(total>32*1024*1024)throw Error('한 묶음은 32 MiB 이하여야 합니다.');files.push({page:entry.page,bytesBase64:base64(imported.bytes)});}
  accept(await call({action:'import',...context,files}));setPendingFiles([]);setMapped(false);setMessage('선택한 페이지를 새 버전으로 저장했습니다. 다른 페이지와 이전 원본은 유지됩니다.');
 }
 async function output(selection:FinishedSelection){if(!context)return;const r=await call({action:'export',...context,selection});setMessage(r&&'saved'in r&&r.saved?'승인된 원본으로 출력 파일을 저장했습니다.':'출력을 취소했습니다.');}
 const a4Approved=!!snapshot?.project.pages.a4.at(-1)?.approvedAt;
 const cardsApproved=FINISHED_PAGES.slice(1).every(p=>!!snapshot?.project.pages[p].at(-1)?.approvedAt);
 return <section className="finished-newsletter" aria-label="AI 완성 이미지 제작">
  <header className="finished-heading"><div><h2>완성 이미지 관리</h2><p>원본을 보관하고 페이지별로 검토·승인합니다.</p></div><span className="finished-format">A4 1장 + 카드뉴스 7장</span></header>
  {!api&&<p role="alert">완성 이미지 저장 연결을 사용할 수 없습니다. 기존 템플릿 편집은 계속 이용할 수 있습니다.</p>}
  <div className="finished-project-bar">
   <label>제작 월<input type="month" value={month} disabled={busy} onChange={e=>setMonth(e.target.value)}/></label>
   <button disabled={!api||pending||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)} onClick={()=>void perform(async()=>{accept(await call({action:'create',month}));await list();setMessage('이 PC에 완성 이미지 프로젝트를 만들었습니다.');})}>새 이미지 프로젝트</button>
   <label className="finished-project-select">저장한 완성 이미지 프로젝트<select value={chosen} disabled={pending} onChange={e=>setChosen(e.target.value)}><option value="">프로젝트 선택</option>{rows.map(r=><option key={r.id} value={r.id}>{r.month+' · '+r.id.slice(-6)}</option>)}</select></label>
   <button disabled={!api||pending||!chosen} onClick={()=>void perform(async()=>{accept(await call({action:'load',id:chosen}));setMessage('보관된 원본과 승인 이력을 불러왔습니다.');})}>프로젝트 불러오기</button>
   <button disabled={pending||!snapshot} onClick={()=>void perform(async()=>{accept(await call({action:'save',...context!}));setMessage('프로젝트와 이미지 원본이 이 PC에 저장되어 있습니다. 앱을 다시 실행해도 불러올 수 있습니다.');})}>프로젝트 저장</button>
  </div>
  {snapshot?<>
   <div className="finished-import-bar">
    <strong>{snapshot.project.month} · AI 완성 이미지 자동 제작</strong>
    <span>{monthlyTopics(Number(snapshot.project.month.slice(-2))).join(' · ')}</span>
    <span>개인 OpenAI API 또는 Gemini Nano Banana로 최대 8회 요청하며 비용이 발생할 수 있습니다. 앱에서 잔액을 조회할 수 없습니다.</span>
    {models.length?<label>이미지 모델 <select disabled={pending} value={model} onChange={e=>{setLimited(false);setModel(e.target.value);}}>{models.map(id=><option key={id} value={id}>{id}</option>)}</select></label>:<span>AI 설정에서 개인 API 키를 연결한 후 모델을 조회하세요.</span>}
    <button disabled={pending} onClick={()=>void perform(refreshModels)}>모델 새로고침</button>
    <label><input type="checkbox" checked={limited} disabled={!model||pending} onChange={e=>setLimited(e.target.checked)}/>무료 할당량 또는 보유 크레딧이 충분하고 공급자에서 초과 결제와 자동 충전을 차단했습니다.</label>
    {generating?<button onClick={()=>void call({action:'cancelGeneration',...context!}).catch(()=>setError('취소 요청을 전달하지 못했습니다.'))}>생성 중지</button>:
     <button className="finished-primary" disabled={!model||!limited||pending} onClick={()=>void perform(generate)}>A4 1장 + 카드 7장 생성</button>}
   </div>
   <div className="finished-import-bar">
    {waiting?<><span>작업 폴더를 추가 비용 없이 이미지 생성이 가능한 Codex에서 열고 REQUEST.md 실행을 요청하세요. output에 PNG 8장이 모이면 자동 등록됩니다.</span>
     <button onClick={()=>{stopRequested.current=true;}}>대기 중지</button></>:<>
     <span>외부 Codex용 Skill과 원본 마스터 작업 폴더</span>
     <button disabled={pending} onClick={()=>void perform(produce)}>외부 작업 준비 · 자동 등록</button></>}
   </div>
   <div className="finished-import-bar"><strong>{snapshot.project.month} 제작본</strong><span>등록·교체·승인은 이 PC에 바로 저장됩니다.</span>
    <button disabled={busy} onClick={()=>fileInput.current?.click()}>PNG 파일 선택</button>
    <input ref={fileInput} hidden aria-label="완성 이미지 PNG 선택" type="file" accept="image/png" multiple disabled={busy} onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';setMapped(false);setError('');if(files.length>8){setError('한 번에 8장까지 선택해 주세요.');return;}setPendingFiles(files.map((file,i)=>({file,page:files.length===1?page:FINISHED_PAGES[i]})));}}/>
   </div>
   {pendingFiles.length>0&&<fieldset className="finished-mapping" disabled={busy}><legend>등록할 페이지 확인</legend><div className="finished-mapping-files">{pendingFiles.map((entry,i)=><label key={i}><span>{entry.file.name}</span><select aria-label={entry.file.name+' 페이지 역할'} value={entry.page} onChange={e=>{setMapped(false);setPendingFiles(p=>p.map((x,j)=>j===i?{...x,page:e.target.value as FinishedPage}:x));}}>{FINISHED_PAGES.map(p=><option key={p} value={p}>{FINISHED_LABELS[p]}</option>)}</select></label>)}</div><div className="finished-mapping-actions"><label><input type="checkbox" checked={mapped} onChange={e=>setMapped(e.target.checked)}/>A4·표지·본문 순서와 교체할 페이지를 확인했습니다.</label><button disabled={!mapped||new Set(pendingFiles.map(p=>p.page)).size!==pendingFiles.length} onClick={()=>void perform(upload)}>확인한 페이지 등록·저장</button><button onClick={()=>{setPendingFiles([]);setMapped(false);}}>선택 취소</button></div></fieldset>}
   <div className="finished-workarea">
    <nav className="finished-page-grid" aria-label="완성 페이지 목록">{FINISHED_PAGES.map(p=>{const v=snapshot.project.pages[p].at(-1);return <button key={p} aria-pressed={p===page} disabled={pending} onClick={()=>{setPage(p);setOldRevision(0);setOldImage('');}}><strong>{FINISHED_LABELS[p]}</strong>{snapshot.images[p]?<img src={source(snapshot.images[p]!)} alt={FINISHED_LABELS[p]+' 미리보기'}/>:<span className="finished-empty">PNG 미등록</span>}<span className={v?.approvedAt?'finished-approved':'finished-unapproved'}>{v?(v.approvedAt?'승인됨':'검토 필요'):'미등록'}</span></button>;})}</nav>
    <section className="finished-review" aria-label="선택한 페이지 검토">
     <header><h3>{FINISHED_LABELS[page]}</h3><span className={current?.approvedAt?'finished-approved':'finished-unapproved'}>{current?'버전 '+current.revision+' · '+(current.approvedAt?'승인됨':'검토 필요'):'미등록'}</span></header>
     {image&&current?<>
      <div className="finished-review-actions"><button disabled={pending} onClick={()=>setLarge(true)}>원본 크게 보기</button><button className="finished-primary" disabled={pending||!!current.approvedAt} onClick={()=>void perform(async()=>{accept(await call({action:'approve',...context!,page}));setMessage('현재 버전의 승인 상태를 확인했습니다.');})}>{current.approvedAt?'현재 버전 승인됨':'현재 페이지 승인'}</button>
       <label>이전 버전<select aria-label="비교할 이전 버전" disabled={busy} value={oldRevision} onChange={e=>{const revision=Number(e.target.value);setOldRevision(revision);setOldImage('');if(revision)void perform(async()=>{const r=await call({action:'view',id:snapshot.project.id,page,revision});if(r&&'bytesBase64'in r)setOldImage(r.bytesBase64);});}}><option value={0}>비교할 버전 선택</option>{versions.slice(0,-1).map(v=><option value={v.revision} key={v.revision}>{'버전 '+v.revision+(v.approvedAt?' · 당시 승인됨':'')}</option>)}</select></label>
       <button disabled={pending||!oldRevision} onClick={()=>void perform(async()=>{accept(await call({action:'restore',...context!,page,revision:oldRevision}));setMessage('이전 이미지를 새 버전으로 복원했습니다. 다시 검토·승인해 주세요.');})}>이전 버전을 새 버전으로 복원</button>
      </div>
      <div className={'finished-comparison'+(oldImage?' is-comparing':'')}><figure><figcaption>현재 버전 {current.revision}</figcaption><div><img src={source(image)} alt={FINISHED_LABELS[page]+' 현재 원본'}/></div></figure>{oldImage&&<figure><figcaption>이전 버전 {oldRevision}</figcaption><div><img src={source(oldImage)} alt={FINISHED_LABELS[page]+' 이전 원본'}/></div></figure>}</div>
      <details className="finished-technical"><summary>원본 정보 · SHA-256</summary><p>{current.width}×{current.height}px · {(current.bytes/1024/1024).toFixed(2)} MiB</p><code>{current.sha256}</code></details>
      <p className="finished-review-hint">한글·날짜·학교 식별자·출처를 확인하세요. 교체한 페이지는 다시 승인해야 합니다.</p>
     </>:<div className="finished-no-image"><strong>완성 PNG를 선택해 주세요.</strong><p>현재 페이지: {FINISHED_LABELS[page]}<br/>한 장 선택 시 이 페이지의 새 버전으로 등록합니다.</p></div>}
    </section>
   </div>
   <section className="finished-output-bar" aria-label="승인된 이미지 출력"><div><strong>PNG·PDF 출력</strong><small>현재 버전이 승인된 페이지만 출력합니다.</small></div><div className="finished-output-actions">{(['a4-png','card-pngs','a4-pdf','cards-pdf'] as const).map((selection,i)=><button key={selection} disabled={pending||!(selection.startsWith('a4')?a4Approved:cardsApproved)} onClick={()=>void perform(()=>output(selection))}>{['A4 PNG 출력','카드뉴스 PNG 7장 출력','A4 PDF 출력','카드뉴스 PDF 출력'][i]}</button>)}</div></section>
  </>:<div className="finished-no-project"><strong>프로젝트를 선택하거나 새로 만들어 주세요.</strong><p>A4와 카드뉴스를 함께 관리합니다. 기존 템플릿 작업은 바뀌지 않습니다.</p></div>}
  <div className="finished-feedback" aria-live="polite">{error?<p role="alert">{error}</p>:message?<p role="status">{message}</p>:<span>원본 이미지와 승인 이력을 이 PC에 보관합니다.</span>}</div>
  {large&&image&&<SurfaceDialog title={FINISHED_LABELS[page]+' 원본 확인'} onClose={()=>setLarge(false)}><img className="finished-original" src={source(image)} alt="완성 이미지 원본 확대"/><p>평면 PNG입니다. 텍스트 수정은 새 이미지 버전으로 등록하세요.</p></SurfaceDialog>}
 </section>;
}
