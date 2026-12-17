import {Images,FilePenLine,ArrowRight} from 'lucide-react'
import {FinishedNewsletterStudio} from "./finished/FinishedNewsletterStudio"
// Source: newsletter-studio 7e7336b0bf1bd8adf75710e85290e4cdfc7a8813. Electron host I/O only; design/editor/renderer remain unchanged.
import {NewsletterProjectControls} from "../../electron-p0/renderer/adapters/NewsletterProjectControls"
import type {NewsletterHead,NewsletterPreview,NewsletterProjectRecord} from "../../electron-p0/protocol"
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { NewsletterDesignEditor } from "./rendering/NewsletterDesignEditor"
import { addStudioAssetFiles, createStudioAssetResolver, parseStudioDocument, serializeStudioDocument, type StudioDocument } from "./studioDocument"
import "./rendering/fonts/pretendard.css"
import {createBlankNewsletter,newsletterSchoolTypes,type NewsletterSchoolType} from "./newDocument"
import {NewsletterAiProductionPanel} from "./NewsletterAiProductionPanel"
import {createNewsletterAiBaseline} from "./stagedAiProposal"
import {UserImageImportPanel} from "./UserImageImportPanel"
import "./newsletter-studio.css"
import {SurfaceDialog} from "../../electron-p0/renderer/SurfaceDialog"

type NewsletterStudioProps = { readonly onClose: () => void;readonly cancelCloseRequest?:number;readonly closeRequest?:number;readonly exitingApp?:boolean;readonly onPendingChange?:(pending:boolean)=>void;readonly onCloseRequestResolved?:(closed:boolean)=>void;readonly renderAiTools?:(text:string)=>ReactNode;readonly onOpenAiSettings?:()=>void }
function TemplateNewsletterStudio({ onClose,cancelCloseRequest,closeRequest,onCloseRequestResolved,onPendingChange,exitingApp=false,renderAiTools,onOpenAiSettings }: NewsletterStudioProps) {
  const [creating,setCreating]=useState(false)
  const [month,setMonth]=useState(()=>{const now=new Date();return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`})
  const [schoolType,setSchoolType]=useState<NewsletterSchoolType>('coed-high')
  type Draft={key:number;document:StudioDocument;saved:string|null;head:NewsletterHead|null;images:ReadonlyMap<string,Uint8Array>}
  const [drafts,setDrafts]=useState<readonly Draft[]>([])
  const [draftKey,setDraftKey]=useState('')
  const draftSequence=useRef(0)
  const [head,setHead]=useState<NewsletterHead|null>(null)
  const [preview,setPreview]=useState<NewsletterPreview|null>(null)
  const [document, setDocument] = useState<StudioDocument>()
  const [saved, setSaved] = useState<string|null>(null)
  const [unapplied, setUnapplied] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [closeError, setCloseError] = useState("")
  const hasArchivedEdits=drafts.some(draft=>JSON.stringify(draft.document)!==draft.saved);
  const pendingDrafts=exitingApp&&hasArchivedEdits;
  const currentJson = useMemo(() => document === undefined ? null : JSON.stringify(document), [document])
  const [session, setSession] = useState(0)
  const [images, setImages] = useState<ReadonlyMap<string, Uint8Array>>(new Map())
  const [message, setMessage] = useState("")
  const finishClose = () => {
    setConfirmClose(false);setCreating(false);onClose();onCloseRequestResolved?.(true)
  }
  const requestClose = () => {
    if(busy||projectBusy){onCloseRequestResolved?.(false);return}
    if(pendingDrafts || unapplied || (currentJson !== null && currentJson !== saved)){
      setCloseError("");setConfirmClose(true);return
    }
    finishClose()
  }
  useEffect(()=>{
    const bridge=window.electronWork?.newsletter?.ai
    if(document===undefined||bridge===undefined)return
    const sha256=document.design.assetManifest.filter(asset=>asset.registry?.classification==="AI_GENERATED"&&asset.localReference===`asset:${asset.sha256}`).map(asset=>asset.sha256)
    if(sha256.length===0)return
    let active=true
    void bridge.loadProjectAssets({projectId:document.project.projectId,baseline:createNewsletterAiBaseline(document),sha256}).then(result=>{
      if(!active||!result.ok)return
      const restored=new Map(images)
      for(const asset of result.data){const binary=atob(asset.bytesBase64);restored.set(`asset:${asset.sha256}`,Uint8Array.from(binary,value=>value.charCodeAt(0)))}
      setImages(restored)
    })
    return()=>{active=false}
  },[document?.project.projectId,document?.design.designRevision])
  const [busy, setBusy] = useState(false)
  const [projectBusy,setProjectBusy]=useState(false)
  const pending = busy || projectBusy || hasArchivedEdits || unapplied || (currentJson !== null && currentJson !== saved)
  useLayoutEffect(()=>{onPendingChange?.(pending)},[pending,onPendingChange])
  const handledCloseRequest=useRef(0)
  const [fontReady, setFontReady] = useState(typeof window.document.fonts === "undefined")
  useEffect(() => {
    if (window.document.fonts === undefined) return
    let active = true
    void window.document.fonts.load("400 16px Pretendard", "한글 보건소식").then(fonts => {
      if (!active) return
      if (fonts.length === 0) setMessage("한글 글꼴을 불러오지 못했습니다. 편집기를 다시 열어 주세요.")
      else setFontReady(true)
    }, (error: unknown) => { if (active) setMessage(error instanceof Error ? error.message : "한글 글꼴을 불러오지 못했습니다.") })
    return () => { active = false }
  }, [])
  useEffect(()=>{
    if(closeRequest===undefined||handledCloseRequest.current===closeRequest)return
    handledCloseRequest.current=closeRequest
    requestClose()
  },[closeRequest, busy, projectBusy, pendingDrafts, unapplied, currentJson, saved, onClose, onCloseRequestResolved])
  const shown=preview===null?document:parseStudioDocument(JSON.parse(preview.document))
  const resolver = useMemo(() => shown === undefined ? undefined : createStudioAssetResolver(shown.design, images), [shown?.design, images])
  const reviewOnlyConnected = shown?.design.assetManifest.filter(asset => asset.approvalStatus === "reference-only" && asset.localReference !== undefined && images.has(asset.localReference)).length ?? 0
  const archive=():Draft|undefined=>document===undefined?undefined:{key:++draftSequence.current,document,saved,head,images}
  const open = (value: StudioDocument, persisted = true): void => { const previous=archive();if(previous)setDrafts(current=>[...current,previous]);setSaved(persisted?JSON.stringify(value):null);setUnapplied(false);setHead(null);setPreview(null);setDocument(value); setImages(new Map()); setSession(value => value + 1); setMessage("문서를 열었습니다. 별도 이미지가 있으면 원본 파일을 선택해 주세요.") }
  const loaded=(record:NewsletterProjectRecord):void=>{open(parseStudioDocument(JSON.parse(record.document)));setHead(record.head)}
  const stored=(record:NewsletterProjectRecord):void=>{const value=parseStudioDocument(JSON.parse(record.document));setDocument(value);setSaved(JSON.stringify(value));setUnapplied(false);setSession(value=>value+1);setHead(record.head)}
  const perform = async (operation: () => Promise<void>): Promise<void> => {
    setBusy(true)
    try { await operation() }
    catch (error: unknown) { if (error instanceof Error) setMessage(error.message); else throw error }
    finally { setBusy(false) }
  }
  const startNew=()=>void perform(async()=>{
    const value=await createBlankNewsletter({month,schoolType,projectId:`newsletter-${crypto.randomUUID()}`,now:new Date().toISOString()})
    open(value,false);setCreating(false);setMessage(document?'새 소식지를 만들었습니다. 주제와 원고는 직접 작성해 주세요. 이전 작업은 임시 보관했습니다.':'새 소식지를 만들었습니다. 주제와 원고는 직접 작성해 주세요.')
  })
  const reopenDraft=()=>void perform(async()=>{
    const selected=drafts.find(value=>String(value.key)===draftKey);if(!selected)throw Error('임시 보관 작업을 선택해 주세요.')
    const parsed=parseStudioDocument(selected.document),previous=archive()
    setDrafts(current=>[...current.filter(value=>value.key!==selected.key),...(previous?[previous]:[])])
    setDocument(parsed);setSaved(selected.saved);setUnapplied(false);setHead(selected.head);setImages(selected.images);setPreview(null);setSession(value=>value+1);setDraftKey('');setMessage('임시 보관한 원고와 이미지 연결을 다시 열었습니다.')
  })
  const saveJson = async (leave: boolean) => {
    if (document === undefined || unapplied || busy || projectBusy) return
    setBusy(true);setCloseError("")
    try {
      const result = await window.electronWork.newsletter.saveJson({json:serializeStudioDocument(document)})
      if (!result.ok) throw new Error(result.error.message)
      if (!result.data.saved) {
        if (leave) setCloseError("저장을 취소했습니다. 원고는 열려 있습니다.")
        else setMessage("작업 파일 저장을 취소했습니다.")
        return
      }
      setSaved(currentJson);setMessage("작업 파일을 저장했습니다.")
      if (leave) finishClose()
    } catch (error) {
      const detail = error instanceof Error ? error.message : "작업 파일을 저장하지 못했습니다."
      if (leave) setCloseError(detail)
      else setMessage(detail)
    } finally { setBusy(false) }
  }
  const keepEditing = () => {setConfirmClose(false);onCloseRequestResolved?.(false)}
  useEffect(()=>{if(cancelCloseRequest){setConfirmClose(false);setCloseError("");}},[cancelCloseRequest]);
  return <section className="newsletter-product-host" aria-label="보건소식지 제작소">
    <header className="newsletter-file-toolbar"><div className="newsletter-title-group"><button type="button" disabled={busy||projectBusy} onClick={requestClose}>보건 업무로</button><div><span>문서 편집·미리보기·출력</span><h1>보건소식지 제작소</h1></div></div><div className="newsletter-file-actions"><button type="button" className="newsletter-primary-action" disabled={busy||projectBusy||creating||preview!==null} onClick={()=>setCreating(true)}>새 소식지 작성</button>
      <label>작업 파일 열기<input aria-label="원고·디자인 작업 파일 열기" type="file" accept=".json,application/json" disabled={busy||projectBusy||creating||preview!==null} onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file !== undefined) void perform(async () => open(parseStudioDocument(JSON.parse(await file.text())))) }} /></label>
      <button type="button" disabled={document === undefined || unapplied || busy || projectBusy || creating || preview!==null} onClick={() => void saveJson(false)}>작업 파일 저장</button>
      <label>이미지 연결<input aria-label="이미지 원본 연결" type="file" multiple accept="image/png,image/jpeg,image/webp" disabled={document === undefined || busy || projectBusy || creating || preview!==null} onChange={event => { const files = [...(event.target.files ?? [])]; event.target.value = ""; if (document !== undefined) void perform(async () => { setImages(await addStudioAssetFiles(document.design, images, files, {purpose:"review"})); setMessage(`${files.length}개 이미지 원본을 확인해 연결했습니다. 출판 승인 상태는 바뀌지 않았습니다.`) }) }} /></label></div>
    </header>
    {shown!==undefined&&<p role="note">이미지는 원본 파일이 일치할 때만 연결됩니다. 승인되지 않은 이미지는 최종 출력에 사용할 수 없습니다. 원본 파일이 없다면 다시 선택해 주세요.{reviewOnlyConnected>0&&<strong> 검토용 미승인 이미지 {reviewOnlyConnected}개 연결됨 · 출판 승인 대기</strong>}</p>}
    {renderAiTools?.(shown===undefined?'':shown.project.title+'\n\n'+shown.project.canonicalCopy.sections.map(section=>section.userEdit?.text??section.aiGenerated.text).join('\n\n'))}
    {creating&&<form className="newsletter-file-toolbar" aria-label="새 소식지 작성" onSubmit={event=>{event.preventDefault();if(!busy&&!projectBusy)startNew()}}>
      <label>작성 월<input aria-label="작성 월" type="month" required value={month} disabled={busy||projectBusy} onChange={event=>setMonth(event.target.value)}/></label>
      <label>학교 유형<select aria-label="학교 유형" value={schoolType} disabled={busy||projectBusy} onChange={event=>setSchoolType(event.target.value as NewsletterSchoolType)}>{Object.entries(newsletterSchoolTypes).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <p>빈 주제 6개로 시작합니다. 지금 편집 중인 내용은 이 창에서 임시 보관하며, 저장된 파일은 바꾸지 않습니다.</p>
      <button type="submit" disabled={busy||projectBusy}>새 소식지 만들기</button><button type="button" disabled={busy||projectBusy} onClick={()=>setCreating(false)}>새 작성 취소</button>
    </form>}
    {drafts.length>0&&<div className="newsletter-file-toolbar"><label>임시 보관 작업<select aria-label="임시 보관 작업" value={draftKey} disabled={busy||projectBusy||creating||preview!==null} onChange={event=>setDraftKey(event.target.value)}><option value="">작업 선택</option>{drafts.map(value=><option key={value.key} value={value.key}>{value.document.project.title} · 임시 {value.key}</option>)}</select></label><button type="button" disabled={!draftKey||busy||projectBusy||creating||preview!==null} onClick={reopenDraft}>임시 작업 다시 열기</button></div>}
    <p className="newsletter-file-note">임시 보관한 내용은 앱을 종료하면 사라집니다. 종료 전에 작업 파일이나 이 PC의 프로젝트로 저장해 주세요.</p>
    <div inert={busy||creating}>
    <NewsletterProjectControls onBusyChange={setProjectBusy} document={document} head={head} onLoaded={loaded} onSaved={stored} onPreview={setPreview}/>
    </div>
    {preview!==null&&<p role="status">이전 편집본을 보고 있습니다. 복원하기 전에는 현재 원고가 바뀌지 않습니다. 이미지는 복원 후 다시 연결해 주세요.</p>}
    <details className="newsletter-safeguards"><summary>저장·출력 안전 안내</summary><p>출력 전 미리보기를 확인하세요. 이전 프로그램의 원고는 자동으로 가져오지 않습니다.</p><p>작업 파일(.json)에는 원고·디자인·승인 상태가 저장됩니다. 이미지 원본은 포함되지 않으므로 다시 열 때 같은 이미지 파일을 선택해 주세요.</p></details>
    {message.length > 0 && <p role="status">{message}</p>}
    {shown!==undefined&&preview===null&&!creating&&shown.design.designSchemaVersion===2&&<UserImageImportPanel design={shown.design} images={images} topicTitles={shown.project.topics.map(topic=>topic.title)} onApply={(design,nextImages)=>{setDocument({project:shown.project,design});setImages(nextImages);setSession(current=>current+1);setMessage("ChatGPT 사용자 가져오기 이미지를 A4와 주제 카드에 배치했습니다. 최종 출력 승인은 대기 상태입니다.")}}/>}
    {shown!==undefined&&preview===null&&!creating&&<NewsletterAiProductionPanel document={shown} currentAssets={images} bridge={window.electronWork?.newsletter?.ai} onOpenSettings={onOpenAiSettings} onApply={(value,assets)=>{setDocument(value);if(assets!==undefined)setImages(assets);setSession(current=>current+1);setMessage('선택한 AI 내용을 새 편집본에 적용했습니다. 이미지 출처와 승인 상태를 확인해 주세요.')}}/>}
    {shown === undefined ? <p className="newsletter-empty">작업 파일을 열거나 새 소식지를 작성하세요. 이 PC에 저장한 프로젝트도 불러올 수 있습니다. 원고 없이 건강정보를 자동 생성하지 않습니다.</p> : fontReady ? <div inert={preview!==null||creating||busy||projectBusy}><NewsletterDesignEditor key={preview?.token??session} project={shown.project} initialDesign={shown.design} assetResolver={resolver} onUnappliedChange={setUnapplied} onChange={value=>{if(preview===null)setDocument(value)}} /></div> : <p role="status">한글 글꼴을 준비하는 중입니다…</p>}
    {confirmClose&&<SurfaceDialog title="저장하지 않은 원고" onClose={keepEditing} closeDisabled={busy}>
      <p>원고를 저장하고 나갈까요? 저장하지 않으면 {exitingApp?"앱 종료와 함께 편집 내용이 사라집니다.":"이 앱을 실행 중일 때만 편집 내용이 남습니다."}</p>
      {pendingDrafts&&<p>다른 미저장 임시 원고도 있습니다. 저장하려면 계속 편집을 선택하고 임시 작업을 하나씩 다시 열어 저장해 주세요.</p>}
      {unapplied&&<p>저장하려면 계속 편집을 선택한 뒤 원고 반영을 먼저 눌러 주세요.</p>}
      {closeError&&<p role="alert">{closeError}</p>}
      <div className="newsletter-file-actions">
        <button type="button" disabled={busy} onClick={keepEditing}>계속 편집</button>
        <button type="button" disabled={busy||pendingDrafts||unapplied||currentJson===null} onClick={()=>void saveJson(true)}>저장 후 나가기</button>
        <button type="button" disabled={busy} onClick={finishClose}>저장하지 않고 나가기</button>
      </div>
    </SurfaceDialog>}
  </section>
}


export function NewsletterStudio(props:NewsletterStudioProps) {
 const [mode,setMode]=useState<'choice'|'finished'|'template'>('finished');
 const [opened,setOpened]=useState({finished:true,template:false});
 const [pending,setPending]=useState(false);
 const [closeSignals,setCloseSignals]=useState({template:0,finished:0});
 const handledClose=useRef(0);
 const reportPending=useMemo(()=>(value:boolean)=>{setPending(value);props.onPendingChange?.(value);},[props.onPendingChange]);
 useEffect(()=>{if(props.closeRequest===undefined||props.closeRequest<=handledClose.current)return;handledClose.current=props.closeRequest;if(mode==='choice'){props.onClose();props.onCloseRequestResolved?.(true);}else{setCloseSignals(current=>({...current,[mode]:current[mode]+1}));}},[props.closeRequest]);
 const choose=(next:'finished'|'template')=>{setOpened(current=>({...current,[next]:true}));setMode(next);};
 return <section className="newsletter-studio-shell" aria-label="보건소식지 제작 방식 선택">
  {mode!=='choice'&&<nav className="newsletter-workflow-choice" aria-label="제작 방식"><button disabled={pending} onClick={()=>setMode('choice')}>제작 방식 안내</button><button disabled={pending} aria-pressed={mode==='finished'} onClick={()=>choose('finished')}>AI 완성 이미지로 제작</button><button disabled={pending} aria-pressed={mode==='template'} onClick={()=>choose('template')}>템플릿에서 직접 편집</button>{mode!=='template'&&<button disabled={pending} className="newsletter-return" onClick={props.onClose}>보건 업무로</button>}</nav>}
  {pending&&<p className="newsletter-pending-note" role="note">선택한 파일 등록 또는 작업 저장을 마친 뒤 제작 방식을 바꿀 수 있습니다.</p>}
  {mode==='choice'&&<div className="newsletter-workflow-intro">
   <header><span>보건소식지 제작소</span><h1>어떤 방식으로 제작할까요?</h1><p>기존 작업과 이미지 원본은 그대로 유지됩니다.</p></header>
   <div className="newsletter-method-cards">
    <button className="newsletter-method-card" aria-label="AI 완성 이미지로 제작" disabled={pending} onClick={()=>choose('finished')}><Images size={28} aria-hidden="true"/><strong>AI 완성 이미지로 제작</strong><span>기본 제작 · 개인 API와 원본 Skill로 A4 1장과 카드뉴스 7장을 자동 생성합니다.</span><small>자동 등록 · 이미지 가져오기 · 페이지별 검토·승인 · PNG/PDF 출력</small><ArrowRight size={20} aria-hidden="true"/></button>
    <button className="newsletter-method-card" aria-label="템플릿에서 직접 편집" disabled={pending} onClick={()=>choose('template')}><FilePenLine size={28} aria-hidden="true"/><strong>템플릿에서 직접 편집</strong><span>원고 작성과 AI 원고 지원, 삽화 및 Scene/SVG 디자인 편집으로 소식지를 만듭니다.</span><small>기존 원고·디자인 작업 열기 · 직접 편집 · 출력</small><ArrowRight size={20} aria-hidden="true"/></button>
   </div><p>완성 이미지를 편집용 문서로 자동 변환하지 않습니다.</p><button type="button" className="newsletter-choice-return" onClick={props.onClose}>보건 업무로</button>
  </div>}
  <div hidden={mode!=='finished'}>{opened.finished&&<FinishedNewsletterStudio onClose={props.onClose} onPendingChange={mode==='finished'?reportPending:undefined} closeRequest={closeSignals.finished} onCloseRequestResolved={props.onCloseRequestResolved}/>}</div>
  <div hidden={mode!=='template'}>{opened.template&&<TemplateNewsletterStudio {...props} closeRequest={closeSignals.template} onPendingChange={mode==='template'?reportPending:undefined}/>}</div>
 </section>;
}
