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
 const handledClose=useRef(0);
 useEffect(()=>{onPendingChange?.(pending);return()=>onPendingChange?.(false);},[pending,onPendingChange]);
 useEffect(()=>{if(closeRequest===undefined||closeRequest<=handledClose.current)return;handledClose.current=closeRequest;if(pending){setError('파일 등록을 마치거나 선택 취소 후 닫아 주세요.');onCloseRequestResolved?.(false);}else{onClose();onCloseRequestResolved?.(true);}},[closeRequest]);
 async function call(request:FinishedRequest):Promise<FinishedResult>{if(!api)throw Error('이 실행본에는 완성 이미지 연결이 없습니다.');const r=await api.call(request);if(!r.ok)throw Error(r.error.message);return r.data;}
 function accept(data:FinishedResult){if(data&&typeof data==='object'&&'project'in data){setSnapshot(data);setChosen(data.project.id);setOldRevision(0);setOldImage('');return data;}return undefined;}
 async function list(){const data=await call({action:'list'});if(Array.isArray(data))setRows(data);}
 useEffect(()=>{let active=true;if(api)void api.call({action:'list'}).then(r=>{if(active&&r.ok&&Array.isArray(r.data))setRows(r.data);if(active&&!r.ok)setError(r.error.message);}).catch(()=>{if(active)setError('프로젝트 목록을 읽지 못했습니다.');});return()=>{active=false;};},[api]);
 async function perform(fn:()=>Promise<void>){setBusy(true);setError('');setMessage('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'작업을 완료하지 못했습니다.');}finally{setBusy(false);}}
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
  <header><span>AI 완성 이미지로 제작</span><h2>완성된 디자인을 원본 그대로</h2><p>ChatGPT Skill 등에서 제작한 A4 1장과 카드뉴스 7장을 가져오세요. 이미지 속 글자를 직접 편집하지 않습니다. 수정한 이미지를 해당 페이지의 새 버전으로 등록하세요.</p></header>
  {!api&&<p role="alert">완성 이미지 저장 연결을 사용할 수 없습니다. 기존 템플릿 편집은 계속 이용할 수 있습니다.</p>}
  <div className="finished-controls"><label>제작 월<input type="month" value={month} disabled={busy} onChange={e=>setMonth(e.target.value)}/></label><button disabled={!api||pending||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)} onClick={()=>void perform(async()=>{accept(await call({action:'create',month}));await list();setMessage('이 PC에 완성 이미지 프로젝트를 만들었습니다.');})}>새 이미지 프로젝트</button>
   <label>저장한 완성 이미지 프로젝트<select value={chosen} disabled={pending} onChange={e=>setChosen(e.target.value)}><option value="">프로젝트 선택</option>{rows.map(r=><option key={r.id} value={r.id}>{r.month} · {r.id.slice(-6)}</option>)}</select></label><button disabled={!api||pending||!chosen} onClick={()=>void perform(async()=>{accept(await call({action:'load',id:chosen}));setMessage('보관된 원본과 승인 이력을 불러왔습니다.');})}>프로젝트 불러오기</button>
  </div>
  {snapshot&&<>
   <div className="finished-controls"><strong>{snapshot.project.month} 제작본</strong><button disabled={pending} onClick={()=>void perform(async()=>{accept(await call({action:'save',...context!}));setMessage('프로젝트와 이미지 원본이 이 PC에 저장되어 있습니다. 앱을 다시 실행해도 불러올 수 있습니다.');})}>프로젝트 저장</button><span>등록·교체·승인은 원본을 포함해 이 PC에 바로 저장됩니다.</span></div>
   <div className="finished-controls"><label className="finished-file">완성 PNG 가져오기<input aria-label="완성 이미지 PNG 선택" type="file" accept="image/png" multiple disabled={busy} onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';setMapped(false);setError('');if(files.length>8){setError('한 번에 8장까지 선택해 주세요.');return;}setPendingFiles(files.map((file,i)=>({file,page:files.length===1?page:FINISHED_PAGES[i]})));}}/></label><span>현재 선택: {FINISHED_LABELS[page]} · 한 장 선택 시 이 페이지의 새 버전으로 등록합니다.</span></div>
   {pendingFiles.length>0&&<fieldset className="finished-mapping" disabled={busy}><legend>완성 페이지 역할 확인</legend>{pendingFiles.map((entry,i)=><label key={i}><span>{entry.file.name}</span><select aria-label={`${entry.file.name} 페이지 역할`} value={entry.page} onChange={e=>{setMapped(false);setPendingFiles(p=>p.map((x,j)=>j===i?{...x,page:e.target.value as FinishedPage}:x));}}>{FINISHED_PAGES.map(p=><option key={p} value={p}>{FINISHED_LABELS[p]}</option>)}</select></label>)}<label><input type="checkbox" checked={mapped} onChange={e=>setMapped(e.target.checked)}/>A4·표지·본문 순서와 교체할 페이지를 확인했습니다.</label><div className="finished-controls"><button disabled={!mapped||new Set(pendingFiles.map(p=>p.page)).size!==pendingFiles.length} onClick={()=>void perform(upload)}>확인한 페이지 등록·저장</button><button onClick={()=>{setPendingFiles([]);setMapped(false);}}>선택 취소</button></div></fieldset>}
   <nav className="finished-page-grid" aria-label="완성 페이지 목록">{FINISHED_PAGES.map(p=>{const v=snapshot.project.pages[p].at(-1);return <button key={p} aria-pressed={p===page} disabled={pending} onClick={()=>{setPage(p);setOldRevision(0);setOldImage('');}}><strong>{FINISHED_LABELS[p]}</strong>{snapshot.images[p]?<img src={source(snapshot.images[p]!)} alt={`${FINISHED_LABELS[p]} 미리보기`}/>:<span className="finished-empty">PNG 미등록</span>}<span>{v?`버전 ${v.revision} · ${v.approvedAt?'승인됨':'검토 필요'}`:'미등록'}</span></button>;})}</nav>
   <section className="finished-review" aria-label="선택한 페이지 검토"><h3>{FINISHED_LABELS[page]} · 페이지별 확인</h3>{image&&current?<>
    <p>원본 {current.width}×{current.height}px · {(current.bytes/1024/1024).toFixed(2)} MiB · 버전 {current.revision}</p><code>SHA-256 {current.sha256}</code>
    <div className="finished-controls"><button disabled={pending} onClick={()=>setLarge(true)}>원본 크게 보기</button><button disabled={pending||!!current.approvedAt} onClick={()=>void perform(async()=>{accept(await call({action:'approve',...context!,page}));setMessage('현재 버전의 승인 상태를 확인했습니다.');})}>{current.approvedAt?'현재 버전 승인됨':'현재 페이지 승인'}</button><label>이전 버전<select aria-label="비교할 이전 버전" disabled={busy} value={oldRevision} onChange={e=>{const revision=Number(e.target.value);setOldRevision(revision);setOldImage('');if(revision)void perform(async()=>{const r=await call({action:'view',id:snapshot.project.id,page,revision});if(r&&'bytesBase64'in r)setOldImage(r.bytesBase64);});}}><option value={0}>비교할 버전 선택</option>{versions.slice(0,-1).map(v=><option value={v.revision} key={v.revision}>버전 {v.revision}{v.approvedAt?' · 당시 승인됨':''}</option>)}</select></label><button disabled={pending||!oldRevision} onClick={()=>void perform(async()=>{accept(await call({action:'restore',...context!,page,revision:oldRevision}));setMessage('이전 이미지를 새 버전으로 복원했습니다. 다시 검토·승인해 주세요.');})}>이전 버전을 새 버전으로 복원</button></div>
    <div className="finished-comparison"><figure><figcaption>현재 버전 {current.revision}</figcaption><img src={source(image)} alt={`${FINISHED_LABELS[page]} 현재 원본`}/></figure>{oldImage&&<figure><figcaption>이전 버전 {oldRevision}</figcaption><img src={source(oldImage)} alt={`${FINISHED_LABELS[page]} 이전 원본`}/></figure>}</div>
    <p>한글·연도와 월·학교 식별자·삽화·출처를 확인하세요. 인쇄 전 실제 크기에서 글자 가독성을 확인해 주세요. 주제 내용이 바뀌었다면 A4와 관련 카드도 따로 확인하세요.</p>
   </>:<p>이 페이지의 완성 PNG를 가져오세요. 기존 삽화 칸에 넣지 않고 페이지 전체로 보관합니다.</p>}</section>
   <section aria-label="승인된 이미지 출력"><h3>PNG·PDF 출력</h3><p>현재 버전이 승인된 페이지만 출력합니다. PNG는 원본 바이트 그대로, PDF는 자르거나 늘리지 않고 페이지에 맞춰 배치합니다.</p><div className="finished-controls">{(['a4-png','card-pngs','a4-pdf','cards-pdf'] as const).map((selection,i)=><button key={selection} disabled={pending||!(selection.startsWith('a4')?a4Approved:cardsApproved)} onClick={()=>void perform(()=>output(selection))}>{['A4 PNG 출력','카드뉴스 PNG 7장 출력','A4 PDF 출력','카드뉴스 PDF 출력'][i]}</button>)}</div></section>
  </>}
  {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
  {large&&image&&<SurfaceDialog title={`${FINISHED_LABELS[page]} 원본 확인`} onClose={()=>setLarge(false)}><img className="finished-original" src={source(image)} alt="완성 이미지 원본 확대"/><p>평면 PNG입니다. 텍스트 수정은 새 이미지 버전으로 등록하세요.</p></SurfaceDialog>}
 </section>;
}
