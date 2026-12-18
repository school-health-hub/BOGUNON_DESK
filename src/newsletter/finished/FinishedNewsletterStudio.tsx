import {monthlyTopics} from '../../../electron-p0/newsletter-archive';
import {useUpdateWorkGuard} from '../../components/workspace/UpdateWorkGuard';
import {useEffect,useState,useRef} from 'react';
import {Sparkles,FolderOpen,PenLine,Newspaper,GalleryHorizontalEnd,Check,RotateCcw} from 'lucide-react';
import {issuePages,FINISHED_PAGES,FINISHED_LABELS,type IssueProgress,type FinishedPage,type FinishedSnapshot,type FinishedRequest,type FinishedResult,type FinishedBridge,type FinishedSelection} from '../../../electron-p0/finished-newsletter-protocol';
import {inspectUserImage} from '../userImageImport';
import {SurfaceDialog} from '../../../electron-p0/renderer/SurfaceDialog';
import './finished-newsletter.css';
type Props={aiSettingsOpen?:boolean;onOpenAiSettings?:()=>void;onTemplate?:()=>void;api?:FinishedBridge;onPendingChange?:(pending:boolean)=>void;onClose:()=>void;closeRequest?:number;onCloseRequestResolved?:(closed:boolean)=>void};
const source=(base64:string)=>`data:image/png;base64,${base64}`;
function base64(bytes:Uint8Array){let text='';for(const b of bytes)text+=String.fromCharCode(b);return btoa(text);}
function PagePreview({image,label,ratio}:{image:string;label:string;ratio:number}){
 const [zoom,setZoom]=useState(1);
 const viewport=useRef<HTMLDivElement>(null);
 const fit=()=>{setZoom(1);viewport.current?.scrollTo?.(0,0);};
 return <>
  <div className="issue-zoom">
   <button disabled={zoom<=1} aria-label="축소" onClick={()=>setZoom(z=>Math.max(1,z-.5))}>−</button>
   <span>{zoom*100}%</span>
   <button disabled={zoom>=8} aria-label="확대" onClick={()=>setZoom(z=>Math.min(8,z+.5))}>+</button>
   <button onClick={fit}>화면 맞춤</button>
  </div>
  <div className="issue-viewport" ref={viewport} tabIndex={0} aria-label={label}>
   <div style={{width:`min(${100*zoom}cqw, ${100*zoom*ratio}cqh)`,aspectRatio:String(ratio)}}><img src={source(image)} alt={label}/></div>
  </div>
 </>;
}
export function FinishedNewsletterStudio({aiSettingsOpen,onOpenAiSettings,onTemplate,api=window.electronWork?.newsletter?.finished,onPendingChange,onClose,closeRequest,onCloseRequestResolved}:Props){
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
 const [provider,setProvider]=useState('');
 const refreshId=useRef(0);
 const [models,setModels]=useState<readonly string[]>([]);
 const [model,setModel]=useState('');
 const [limited,setLimited]=useState(false);
 const [generating,setGenerating]=useState(false);
 const [progress,setProgress]=useState<Partial<Record<FinishedPage,IssueProgress['phase']>>>({});
 const [interrupted,setInterrupted]=useState(false);
 async function refreshModels(){
  setLimited(false);
  setModel('');
  setModels([]);
  setProvider('');
  const id=++refreshId.current;
  const response=await window.electronWork?.ai?.status();
  if(id===refreshId.current&&response?.ok&&response.data.connected){
   setProvider(response.data.provider==='gemini'?'Gemini':'OpenAI');
   setModels(response.data.imageModels.map(item=>item.id));
   setModel(response.data.imageModels.some(m=>m.id===response.data.imageModel)?response.data.imageModel??'':'');
  }
 }
 useEffect(()=>{if(!aiSettingsOpen)void refreshModels().catch(()=>setError('AI 연결을 확인하세요.'));},[aiSettingsOpen]);
 useEffect(()=>setLimited(false),[snapshot?.head]);
 const [library,setLibrary]=useState(false);
 const [format,setFormat]=useState<'a4'|'cards'|'all'>('all');
 const [single,setSingle]=useState<FinishedPage>();
 const target=single??format;
 const [topics,setTopics]=useState(()=>monthlyTopics(Number(month.slice(-2))));
 const recommendations=month&&Number(month.slice(-2))>=1&&Number(month.slice(-2))<=12?monthlyTopics(Number(month.slice(-2))):[];
 const selectedPages=issuePages(target);
 const count=selectedPages.length;
 const completed=selectedPages.filter(p=>progress[p]==='generated').length;
 const validMonth=/^20\d{2}-(0[1-9]|1[0-2])$/.test(month);
 const [editing,setEditing]=useState(true);
 useEffect(()=>setInterrupted(false),[month,topics,target,editing,snapshot?.project.id]);
 const [reopened,setReopened]=useState(false);
 const [active,setActive]=useState(0);
 const form=useRef<HTMLDivElement>(null);
 const review=useRef<HTMLDivElement>(null);
 function changeMonth(value:string){
  setMonth(value);setTopics(value&&Number(value.slice(-2))>=1&&Number(value.slice(-2))<=12?monthlyTopics(Number(value.slice(-2))):Array(6).fill(''));setActive(0);
 }
 function editTopic(index:number,value:string){setTopics(prev=>prev.map((t,i)=>i===index?value:t));}
 useEffect(()=>setLimited(false),[month,topics,target,editing]);
 const settings={topics:topics.map(t=>t.trim()),format};
 async function saveProject(){
  if(!context)await createProject();
  else accept(await call({action:'save',...context,settings}));
  setReopened(false);setMessage('제작 월, 건강 주제와 제작 유형을 이 PC에 저장했습니다.');
 }
 async function createProject(){
  const result=accept(await call({action:'create',month,settings}));
  await list();return result;
 }
 async function generate(){
  if(!limited||!model||!validMonth||topics.some(t=>!t.trim()))return;
  setLimited(false);
  const project=snapshot??await createProject();
  if(!project)return;
  setProgress({});setInterrupted(false);setGenerating(true);
  const unsubscribe=api?.onProgress?.(({page,phase})=>{
   if(selectedPages.includes(page))setProgress(previous=>({...previous,[page]:phase}));
  });
  try{
   if(accept(await call({action:'generate',id:project.project.id,expected:project.head,model,limitedBillingConfirmed:true,target,...(single?{singlePage:true}:{}),topics:settings.topics}))){
    setReopened(false);setPage(issuePages(target)[0]);setEditing(false);
    setMessage('완성 이미지 '+count+'장을 새 버전으로 등록했습니다. 페이지별로 확인하고 승인해 주세요.');
    requestAnimationFrame(()=>review.current?.scrollIntoView?.({block:'start'}));
   }
  }catch(error){
   setInterrupted(true);
   throw error;
  }finally{unsubscribe?.();setGenerating(false);}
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
  <header className="issue-top">
   <h2><Sparkles size={23}/> 보건소식지 AI 자동 제작</h2>
   <div>
    {snapshot&&<button disabled={pending} onClick={()=>{setReopened(false);setSnapshot(undefined);setChosen('');setPage('a4');setSingle(undefined);setFormat('all');changeMonth(month);setEditing(true);setMessage('');setError('');setLibrary(false);}}>새로 만들기</button>}
    <button aria-expanded={library} disabled={pending} onClick={()=>setLibrary(!library)}><FolderOpen size={16}/>프로젝트 열기</button>
    {onTemplate&&<button disabled={pending} onClick={onTemplate}><PenLine size={15}/>템플릿에서 직접 편집</button>}
    <button disabled={pending} onClick={onClose}>보건 업무로</button>
   </div>
  </header>
  {library&&<div className="finished-project-bar">
   <label className="finished-project-select">저장한 완성 이미지 프로젝트<select value={chosen} disabled={pending} onChange={e=>setChosen(e.target.value)}><option value="">프로젝트 선택</option>{rows.map(r=><option key={r.id} value={r.id}>{r.month+' · '+r.id.slice(-6)}</option>)}</select></label>
   <button disabled={!api||pending||!chosen} onClick={()=>void perform(async()=>{const loaded=accept(await call({action:'load',id:chosen}));if(loaded){setReopened(!loaded.project.settings);changeMonth(loaded.project.month);
    if(loaded.project.settings)setTopics([...loaded.project.settings.topics]);
    setFormat(loaded.project.settings?.format??'all');setSingle(undefined);setPage(FINISHED_PAGES.find(p=>loaded.images[p])??'a4');setEditing(!Object.keys(loaded.images).length);setLibrary(false);}})}>프로젝트 불러오기</button>
  </div>}
  {!api&&<p role="alert">저장 연결을 확인해 주세요. 템플릿은 직접 편집할 수 있습니다.</p>}
  {editing&&<div className="issue-form" ref={form}>
   <div className="issue-content">
    <div className="issue-month"><label>제작 월 <input type="month" min="2000-01" max="2099-12" value={month} disabled={pending||!!snapshot} onChange={e=>changeMonth(e.target.value)}/></label>
     <span>Google Drive 과거 소식지 요약을 바탕으로 추천합니다. 실시간 조회는 하지 않습니다.</span></div>
    <h3>{month?Number(month.slice(-2))+'월 ':''}건강 주제 <small>6개</small></h3>
    <p>{reopened?'지난 제작본의 주제는 이미지에만 남아 있습니다. 다시 만들기 전에 추천 주제를 원본에 맞게 수정해 주세요.':'아래 칸에 직접 입력하거나, 바꿀 칸을 선택한 뒤 추천 주제를 눌러 주세요.'}</p>
    <div className="issue-topics">{topics.map((t,i)=><label key={i} className={active===i?'chosen':''}><b>{i+1}</b><input aria-label={'주제 '+(i+1)} maxLength={48} disabled={pending} placeholder="주제 직접 입력" value={t} onFocus={()=>setActive(i)} onChange={e=>editTopic(i,e.target.value)}/></label>)}</div>
    <div className="issue-suggestions"><strong>추천 주제</strong><button disabled={pending||!month} onClick={()=>setTopics(recommendations)}><RotateCcw size={13}/>추천대로 채우기</button></div>
    <div className="issue-chips">{recommendations.map(t=><button key={t} disabled={pending} onClick={()=>{const other=topics.indexOf(t);setTopics(topics.map((v,i)=>i===active?t:i===other?topics[active]:v));setActive((active+1)%6);}}>{t}</button>)}</div>
   </div>
   <div className="issue-settings">
    <h3>제작 유형</h3>
    {single?<p>{FINISHED_LABELS[single]} 한 장만 다시 만듭니다.</p>:
     <div className="issue-formats">{(['a4','cards'] as const).map(k=><button key={k} disabled={pending||target===k} aria-pressed={target==='all'||target===k} onClick={()=>setFormat(target==='all'?(k==='a4'?'cards':'a4'):'all')}>{k==='a4'?<Newspaper size={19}/>:<GalleryHorizontalEnd size={19}/>} {k==='a4'?'A4 소식지 1장':'카드뉴스 7장'} <Check size={16}/></button>)}</div>}
    <div className="issue-model"><strong>연결된 AI · {provider||'미연결'}</strong><button disabled={pending} onClick={()=>void perform(refreshModels)}>다시 확인</button></div>
    {models.length?<select aria-label="이미지 모델" disabled={pending} value={model} onChange={e=>{setLimited(false);setModel(e.target.value);}}><option value="">이미지 모델 선택</option>{models.map(id=><option key={id} value={id}>{id}</option>)}</select>:<div><p>{provider?'이 계정에서 지원되는 이미지 모델을 찾지 못했습니다.':'OpenAI 또는 Gemini를 연결해 주세요.'}</p>
     {onOpenAiSettings&&<button disabled={pending} onClick={onOpenAiSettings}>AI 설정 열기</button>}</div>}
    <p>선택한 AI에 주제와 제작 자료를 전송합니다. {models.length>0&&'생성 권한은 요청 시 확인됩니다. '} 최대 {count}회 요청하며 비용이 발생할 수 있습니다. 앱에서 잔액을 확인할 수 없습니다.</p>
    <label className="issue-consent"><input type="checkbox" checked={limited} disabled={!model||pending} onChange={e=>setLimited(e.target.checked)}/>무료 할당량 또는 보유 크레딧이 충분하고 초과 결제와 자동 충전을 차단했습니다.</label>
    {(generating||interrupted)&&<section className="issue-progress" aria-label="페이지별 제작 현황">
     <strong aria-live="polite">{interrupted?'제작 중단 · 이번 요청은 저장되지 않았습니다':completed===count?'프로젝트에 저장 중':completed===0&&!Object.keys(progress).length?'전송 승인 대기 중':'생성 완료 '+completed+' / '+count+'장'}</strong>
     <ul>{selectedPages.map(p=>{
      const phase=progress[p];
      const label=phase==='generated'?'생성 완료':phase==='stopped'?'중단':interrupted?'미완료':phase==='generating'?'제작 중':'대기';
      return <li key={p} data-phase={phase}>{FINISHED_LABELS[p]} · {label}</li>;
     })}</ul>
    </section>}
    {generating?<button onClick={()=>void call({action:'cancelGeneration',...context!}).catch(()=>setError('취소 요청을 전달하지 못했습니다.'))}>생성 중지</button>:<button className="finished-primary" disabled={!api||!model||!limited||pending||!validMonth||topics.some(t=>!t.trim())} onClick={()=>void perform(generate)}><Sparkles size={17}/>AI로 {count}장 만들기</button>}
    <button disabled={pending||!api||!validMonth||topics.some(t=>!t.trim())} onClick={()=>void perform(saveProject)}>프로젝트 저장</button>
    {snapshot&&<button disabled={pending} onClick={()=>setEditing(false)}>검토로 돌아가기</button>}
   </div>
  </div>}
  {!snapshot&&<div className="issue-import"><button disabled={!api||pending||!validMonth} onClick={()=>void perform(async()=>{if(await createProject())setEditing(false);})}>완성 이미지 가져오기 · 외부 작업</button></div>}
  <div className="finished-feedback" aria-live="polite">{error?<p role="alert">{error}</p>:message?<p role="status">{message}</p>:null}</div>
  {snapshot&&<div ref={review} className="issue-review">
   <div className="finished-import-bar"><strong>{snapshot.project.month} · 검토 및 출력</strong><button disabled={pending} onClick={()=>{setSingle(undefined);setEditing(true);requestAnimationFrame(()=>form.current?.scrollIntoView?.());}}>제작 설정</button>
   <button disabled={pending} onClick={()=>{if(snapshot.project.settings){
     setTopics([...snapshot.project.settings.topics]);setFormat(snapshot.project.settings.format);
    }
    setSingle(page);setEditing(true);setLimited(false);requestAnimationFrame(()=>form.current?.scrollIntoView?.());}}>이 페이지만 다시 만들기</button></div>
   <details className="issue-external"><summary>외부에서 8장 제작하기</summary>
   <div className="finished-import-bar">
    {waiting?<><span>추가 비용 없이 이미지를 만들 수 있는 Codex에서 작업 폴더를 열고 제작 요청서를 실행해 주세요. 결과 폴더에 PNG 8장이 모이면 자동 등록됩니다.</span>
     <button onClick={()=>{stopRequested.current=true;}}>대기 중지</button></>:<>
     <span>선택한 월의 기본 추천 주제와 디자인 예시를 사용합니다.</span>
     <button disabled={pending} onClick={()=>void perform(produce)}>외부 작업 준비 · 자동 등록</button></>}
   </div></details>
   <div className="finished-import-bar"><span>등록·교체·승인은 이 PC에 바로 저장됩니다.</span>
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
      <div className={'finished-comparison'+(oldImage?' is-comparing':'')}><figure><figcaption>현재 버전 {current.revision}</figcaption><PagePreview key={page+current.revision} image={image} ratio={current.width/current.height} label={FINISHED_LABELS[page]+' 현재 원본'}/></figure>{oldImage&&<figure><figcaption>이전 버전 {oldRevision}</figcaption><div><img src={source(oldImage)} alt={FINISHED_LABELS[page]+' 이전 원본'}/></div></figure>}</div>
      <details className="finished-technical"><summary>원본 정보</summary><p>{current.width}×{current.height}px · {(current.bytes/1024/1024).toFixed(2)} MiB</p><code>{current.sha256}</code></details>
      <p className="finished-review-hint">한글·날짜·학교 식별자·출처를 확인하세요. 교체한 페이지는 다시 승인해야 합니다.</p>
     </>:<div className="finished-no-image"><strong>완성 PNG를 선택해 주세요.</strong><p>현재 페이지: {FINISHED_LABELS[page]}<br/>한 장 선택 시 이 페이지의 새 버전으로 등록합니다.</p></div>}
    </section>
   </div>
   <section className="finished-output-bar" aria-label="승인된 이미지 출력"><div><strong>PNG·PDF 출력</strong><small>현재 버전이 승인된 페이지만 출력합니다.</small></div><div className="finished-output-actions">{(['a4-png','card-pngs','a4-pdf','cards-pdf'] as const).map((selection,i)=><button key={selection} disabled={pending||!(selection.startsWith('a4')?a4Approved:cardsApproved)} onClick={()=>void perform(()=>output(selection))}>{['A4 PNG 출력','카드뉴스 PNG 7장 출력','A4 PDF 출력','카드뉴스 PDF 출력'][i]}</button>)}</div></section>
  </div>}
  {large&&image&&current&&<SurfaceDialog overlayClassName="issue-full" title={FINISHED_LABELS[page]+' 원본 확인'} onClose={()=>setLarge(false)}><PagePreview image={image} ratio={current.width/current.height} label="완성 이미지 원본 확대"/></SurfaceDialog>}
 </section>;
}
