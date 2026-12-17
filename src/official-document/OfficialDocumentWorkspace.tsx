import {OfficialImageInput} from '../../electron-p0/renderer/official-document/OfficialImageInput';
import {useUpdateWorkGuard} from '../components/workspace/UpdateWorkGuard';
import {useWorkConfirmation} from '../../electron-p0/renderer/WorkConfirmation';
import {buildCreatePrompt,buildSummaryPrompt} from './promptBuilder';
import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Clipboard,FileText,RefreshCw} from 'lucide-react';
import {composeOfficialDocumentDraft,createEmptyOfficialDocumentInput,generateOfficialDocumentDraft} from './documentGenerator';
import {editOfficialDocumentBody} from './officialDocumentDraftEditing';
import {officialDocumentFieldDefinitions,officialDocumentPurposes,officialDocumentWorkAreas} from './options';
import {extractOfficialDocumentSummary,formatOfficialDocumentSummary} from './summaryExtractor';
import {inspectOfficialDocumentPrivacy} from './privacyGuard';
import type {OfficialDocumentDraft,OfficialDocumentInput,OfficialDocumentInputField} from './types';
import {blankOfficialDraft,importedOfficialDraft,officialDraftSnapshot,officialDraftSaveIssues} from './localDocumentFlow';
import './official-document.css';
import type {OfficialWorkflowContext} from './electronWorkflow';
import {BrandLogo} from '../branding/BrandLogo';
import {WorkspaceHeader} from '../components/workspace/WorkspaceHeader';
import {cancelOfficialDocumentEngineJob,importOfficialHwp,officialHwpxSaveIssues,probeOfficialDocumentEngine,saveOfficialHwpx,type OfficialDocumentEngineJob,type OfficialDocumentEngineStatus} from './officialDocumentHwpx';
import {OfficialDocumentReview} from './OfficialDocumentReview';

type Mode='create'|'summary';
export function OfficialDocumentWorkspace({onClose,renderAiTools,renderAiWorkflow,dropped,onDropDone}:{readonly onClose:()=>void;readonly renderAiTools?:(text:string)=>ReactNode;readonly renderAiWorkflow?:(context:OfficialWorkflowContext)=>ReactNode;readonly dropped?:import('../../electron-p0/file-drop-protocol').DropDelivery;readonly onDropDone?:()=>void}){
 const confirm=useWorkConfirmation();
 const generation=useRef(0);
 const [session,setSession]=useState(0),[handoffBusy,setHandoffBusy]=useState(false),[aiDirty,setAiDirty]=useState(false);
 const [imageStale,setImageStale]=useState(false);
 const [imageOrigin,setImageOrigin]=useState(false),[imagePending,setImagePending]=useState(false),[imageRevision,setImageRevision]=useState(0);
 const [busy,setBusy]=useState(false);
 const work=window.electronWork,files=work?.officialDocument;
 const documents=window.electronDocuments;
 const [engineStatus,setEngineStatus]=useState<OfficialDocumentEngineStatus>('checking');
 const [engineJob,setEngineJob]=useState<OfficialDocumentEngineJob|null>(null);
 const engineJobRef=useRef<OfficialDocumentEngineJob|null>(null);
 const engineImportButtonRef=useRef<HTMLButtonElement|null>(null),engineSaveButtonRef=useRef<HTMLButtonElement|null>(null),draftBodyRef=useRef<HTMLTextAreaElement|null>(null);
 const updateEngineJob=(job:OfficialDocumentEngineJob|null)=>{engineJobRef.current=job;setEngineJob(job);};
 const [engineBusy,setEngineBusy]=useState(false);
 const [mode,setMode]=useState<Mode>('create');
 const [input,setInput]=useState<OfficialDocumentInput>(()=>createEmptyOfficialDocumentInput());
 const [draft,setDraft]=useState<OfficialDocumentDraft|null>(null);
 const [source,setSource]=useState('');
 const [sourceName,setSourceName]=useState('가져온 공문');
 const [sourceNeedsApplyConfirmation,setSourceNeedsApplyConfirmation]=useState(false);
 const [lastSaved,setLastSaved]=useState<{snapshot:string;fileName:string}|null>(null);
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState('로컬 편집·파일 저장은 외부 전송 없이 동작합니다.');
 useEffect(()=>{let active=true;void probeOfficialDocumentEngine(documents).then(status=>{if(active)setEngineStatus(status);});return()=>{active=false;};},[documents]);
 useEffect(()=>{generation.current++;void files?.cancel();},[source,draft,files]);
 useEffect(()=>()=>{generation.current++;void files?.cancel();void cancelOfficialDocumentEngineJob(documents,engineJobRef.current);},[documents,files]);
 const importFile=async()=>{
  if(!files||busy)return;
  if(source.trim()&&!(await confirm({title:'공문 작업실',message:'현재 원문을 가져온 텍스트로 바꿀까요?',action:'계속 진행',danger:true})))return;
  const token=++generation.current;setBusy(true);
  try{const r=dropped?await work!.fileDrop!.official({token:dropped.token}):await files.pick();if(token!==generation.current)return;if(!r.ok){setNotice(r.error.message);return;}if(r.data){setImageStale(false);setImageOrigin(false);setSourceNeedsApplyConfirmation(false);setSource(r.data.text);setSourceName(r.data.sourceName);setMode('summary');setNotice(`${r.data.sourceName} 텍스트를 가져왔습니다. 원본 서식·표 구조는 보존하지 않습니다. 편집하려면 ‘가져온 원문으로 편집’을 눌러 주세요.`);}else setNotice('가져오기를 취소했습니다. 기존 원문과 원고는 유지했습니다.');}
  catch{setNotice('가져오지 못했습니다. 기존 원문은 유지했습니다.');}finally{setBusy(false);if(dropped)onDropDone?.();}
 };
 const saveFile=async()=>{
  if(!files||!draft||busy)return;
  const issues=officialDraftSaveIssues(draft);if(issues.length){setNotice(issues.join(' '));return;}
  const snapshot=officialDraftSnapshot(draft),token=++generation.current;setBusy(true);setSaving(true);
  try{const r=await files.save(JSON.parse(snapshot));if(token!==generation.current){if(r.ok&&r.data){setLastSaved({snapshot,fileName:r.data.fileName});setNotice(`${r.data.fileName} 저장이 취소 요청 전에 완료됐습니다. 현재 원고와 파일을 확인해 주세요.`);}return;}
   if(!r.ok)setNotice(r.error.message);else if(r.data){setLastSaved({snapshot,fileName:r.data.fileName});setNotice(`${r.data.fileName} 저장 완료`);}else setNotice('저장을 취소했습니다. 원고는 유지했습니다.');
  }catch{if(token===generation.current)setNotice('저장하지 못했습니다. 원고는 유지했습니다.');}finally{setBusy(false);setSaving(false);}
 };
 const importHwp=async()=>{
  if(engineStatus!=='available'||engineBusy||busy)return;
  const token=++generation.current;setEngineBusy(true);
  try{const result=await importOfficialHwp(documents,{onJob:updateEngineJob});if(token!==generation.current)return;if(result===null){setNotice('HWP/HWPX 가져오기를 취소했습니다. 기존 원문과 편집 원고는 유지했습니다.');return;}if(!inspectOfficialDocumentPrivacy(result.text).isSafe){setNotice('개인정보 가능 항목이 있어 가져오기를 중단했습니다. 기존 원문과 원고는 유지했습니다.');return;}setImageStale(false);setImageOrigin(false);setSourceNeedsApplyConfirmation(true);setSource(result.text);setSourceName(result.file.name);setMode('summary');setNotice(`${result.file.name} 내용을 검토 영역에 가져왔습니다. 기존 편집 원고는 변경하지 않았습니다. 내용을 확인한 뒤 ‘가져온 원문으로 편집’을 눌러 적용하세요.`);}
  catch(error){if(token===generation.current)setNotice(error instanceof Error?error.message:'HWP/HWPX를 가져오지 못했습니다. 기존 원고는 유지했습니다.');}
  finally{setEngineBusy(false);updateEngineJob(null);setTimeout(()=>engineImportButtonRef.current?.focus(),0);}
 };
 const saveHwpx=async()=>{
  if(engineStatus!=='available'||engineBusy||busy||!draft)return;
  const issues=officialHwpxSaveIssues(draft);if(issues.length){setNotice(issues.join(' '));return;}
  const snapshot=officialDraftSnapshot(draft),token=++generation.current;setEngineBusy(true);
  try{const result=await saveOfficialHwpx(documents,draft,{onJob:updateEngineJob});if(token!==generation.current)return;if(result===null){setNotice('HWPX 저장을 취소했습니다. 현재 원고는 유지했습니다.');return;}setLastSaved({snapshot,fileName:result.name});setNotice(`HWPX 사본 저장 완료 · ${result.name}`);}
  catch(error){if(token===generation.current)setNotice(error instanceof Error?error.message:'HWPX를 저장하지 못했습니다. 현재 원고는 유지했습니다.');}
  finally{setEngineBusy(false);updateEngineJob(null);setTimeout(()=>engineSaveButtonRef.current?.focus(),0);}
 };
 const confirmReplace=()=>confirm({title:'공문 작업실',message:'현재 편집 원고를 새 원고로 바꿀까요? 기존 저장 파일은 변경하지 않습니다.',action:'원고 바꾸기',danger:true});
 const replaceDraft=(value:OfficialDocumentDraft)=>{setDraft(value);setLastSaved(null);setMode('create');};
 const hasInput=officialDocumentFieldDefinitions.some(field=>input[field.name].trim());
 useUpdateWorkGuard('공문작업실',Boolean(imagePending||busy||engineBusy||saving||handoffBusy||aiDirty||source.trim()||hasInput||(draft&&officialDraftSnapshot(draft)!==lastSaved?.snapshot)));
 const close=async()=>{if(busy||engineBusy||handoffBusy)return;if((imagePending||aiDirty||source.trim()||hasInput||(draft&&officialDraftSnapshot(draft)!==lastSaved?.snapshot))&&!(await confirm({title:'공문 작업실',message:'저장하지 않은 입력이나 가져온 원문이 있습니다. 작업실을 닫으면 임시 입력은 사라집니다. 닫을까요?',action:'작업실 닫기',danger:true})))return;onClose();};
 const version=JSON.stringify([session,mode,input,source,draft,imageRevision]);
 const current=useRef(version);current.current=version;
 const workflow:OfficialWorkflowContext={version,sessionId:session,imageText:imageOrigin,source,draft,input,busy:busy||handoffBusy||imageStale,onBusyChange:setHandoffBusy,onDirtyChange:setAiDirty,apply:async(expected,title,body,append)=>{
  if(current.current!==expected||busy||handoffBusy)return false;
  if(!(await confirm({title:'공문 작업실',message:append?'선택한 AI 문구를 현재 본문 끝에 추가할까요? 원문과 기존 파일은 변경하지 않습니다.':'검토한 AI 제안을 현재 편집 원고에 적용할까요? 원문과 기존 파일은 변경하지 않습니다.',action:'원고에 적용',danger:false})))return false;
  if(current.current!==expected)return false;
  const base=draft??blankOfficialDraft();setDraft(editOfficialDocumentBody({...base,title:append?base.title:title},append?base.body+'\n'+body:body));setMode('create');setNotice('AI 제안을 임시 원고에 반영했습니다. 사실·서식·붙임을 검토한 뒤 별도로 저장하세요.');return true;
 }};
 const saveIssues=draft?officialDraftSaveIssues(draft):[];
 const hwpxSaveIssues=draft?officialHwpxSaveIssues(draft):[];
 const summary=useMemo(()=>source.trim()?extractOfficialDocumentSummary(source):null,[source]);
 const privacy=useMemo(()=>inspectOfficialDocumentPrivacy(mode==='create'?JSON.stringify({input,draft}):source),[input,draft,mode,source]);
 const update=(field:OfficialDocumentInputField,value:string)=>setInput(current=>({...current,[field]:value}));
 const copy=async(value:string)=>{try{await navigator.clipboard.writeText(value);setNotice('클립보드에 복사했습니다.');}catch{setNotice('복사하지 못했습니다. 내용을 직접 선택해 복사해 주세요.');}};
 return <main className="od-workspace" aria-busy={busy||engineBusy||handoffBusy}>
  <WorkspaceHeader className="od-header" title="공문작업실" identity={<BrandLogo className="od-brand"/>} onBack={close} backDisabled={busy||engineBusy||handoffBusy} actions={<span className="od-local">이 PC에서 편집 · AI 전송은 별도 확인</span>}/>
  <div className="od-actions od-document-actions">{files&&<button type="button" disabled={busy||engineBusy||handoffBusy} onClick={()=>void importFile()}>{dropped?`드롭 파일 가져오기 · ${dropped.files[0]?.name}`:'PDF/HWPX/ODT 가져오기'}</button>}<button ref={engineImportButtonRef} type="button" disabled={engineStatus!=='available'||busy||engineBusy||handoffBusy} onClick={()=>void importHwp()}>HWP/HWPX 안전하게 가져오기</button>{engineStatus==='checking'&&<span role="status">한글 문서 기능 확인 중…</span>}{engineStatus==='unavailable'&&<span role="status">한글 문서 기능은 현재 비활성입니다. 기존 ODT 기능은 계속 사용할 수 있습니다.</span>}{dropped&&<button type="button" disabled={busy||engineBusy||handoffBusy} onClick={()=>{void work?.fileDrop?.cancel({token:dropped.token});onDropDone?.();}}>드롭 파일 취소</button>}</div>
  <nav className="od-tabs" aria-label="공문 작업"><button type="button" disabled={handoffBusy} aria-pressed={mode==='create'} onClick={()=>setMode('create')}>신규 공문 작성</button><button type="button" disabled={handoffBusy} aria-pressed={mode==='summary'} onClick={()=>setMode('summary')}>공문 핵심정리</button></nav>
  {mode==='summary'&&<ol className="od-flow" aria-label="공문 처리 순서"><li><b>1</b> 공문 입력</li><li><b>2</b> 내용 확인</li><li><b>3</b> 업무 등록</li></ol>}
  <div hidden={mode!=='summary'}><OfficialImageInput key={session} locked={aiDirty||handoffBusy} onPending={setImagePending} onInvalidate={()=>{setImageStale(v=>v||imageOrigin);setImageOrigin(false);setImageRevision(v=>v+1);}} onText={async text=>{if(source.trim()&&source!==text&&!await confirm({title:'공문 OCR 원문',message:'기존 원문을 확인한 OCR 텍스트로 바꿀까요? 이전 입력은 별도로 복사해 보관할 수 있습니다.',action:'원문 반영'}))return false;setSource(text);setImageStale(false);setImageOrigin(true);setImageRevision(v=>v+1);setMode('summary');setNotice('가림 적용본 OCR 원문입니다. 오인식과 개인정보를 확인하세요.');return true;}}/></div>
  {imageStale&&<p role="alert">이미지·가림이 바뀌었습니다. 다시 OCR하거나 기존 원문을 직접 검토하세요. <button onClick={async()=>{if(await confirm({title:'공문 원문 확인',message:'기존 OCR 원문의 개인정보와 변경된 이미지 차이를 직접 확인했나요? 이후에도 AI 전송문 확인이 필요합니다.',action:'기존 원문 사용'}))setImageStale(false);}}>기존 원문 직접 검토 후 사용</button></p>}
  {!privacy.isSafe&&<div className="od-warning" role="alert">개인정보 가능 항목: {privacy.findings.join(', ')}. 실제 자료를 입력하지 말고 내용을 다시 확인해 주세요.</div>}
  <p className="od-status" role="status" aria-live="polite" aria-atomic="true">{notice}</p>{busy&&<button type="button" onClick={()=>{generation.current++;void files?.cancel();setNotice('파일 처리를 취소했습니다. 기존 원문과 편집 원고는 유지했습니다.');}}>파일 처리 취소</button>}{engineBusy&&<button type="button" onClick={()=>{generation.current++;void cancelOfficialDocumentEngineJob(documents,engineJob);setNotice('한글 문서 처리를 취소했습니다. 기존 원문과 편집 원고는 유지했습니다.');}}>한글 문서 처리 취소</button>}
  {mode==='create'?<div className="od-grid"><section className="od-form"><div className="od-section-title"><FileText size={18}/><h2>작성 정보</h2></div>
   <div className="od-fields" inert={busy||handoffBusy}><label>문서 목적<select value={input.purpose} onChange={e=>setInput({...input,purpose:e.target.value as OfficialDocumentInput['purpose']})}>{officialDocumentPurposes.map(value=><option key={value}>{value}</option>)}</select></label><label>업무 영역<select value={input.workArea} onChange={e=>setInput({...input,workArea:e.target.value as OfficialDocumentInput['workArea']})}>{officialDocumentWorkAreas.map(value=><option key={value}>{value}</option>)}</select></label>
   {officialDocumentFieldDefinitions.map(field=>{const multiline='multiline' in field&&field.multiline;return <label className={multiline?'is-wide':''} key={field.name}>{field.label}{multiline?<textarea rows={3} value={input[field.name]} placeholder={field.placeholder} onChange={e=>update(field.name,e.target.value)}/>:<input value={input[field.name]} placeholder={field.placeholder} onChange={e=>update(field.name,e.target.value)}/>}</label>;})}</div>
   <div className="od-actions"><button type="button" disabled={busy||engineBusy||handoffBusy} onClick={async()=>{if((imagePending||aiDirty||draft||source.trim()||hasInput)&&!(await confirm({title:'공문 작업실',message:'현재 임시 원고와 원문을 지우고 새 작업을 시작할까요? 기존 저장 파일은 변경하지 않습니다.',action:'새 작업 시작',danger:true})))return;setSession(v=>v+1);setImageStale(false);setImageOrigin(false);setImagePending(false);setInput(createEmptyOfficialDocumentInput());setDraft(null);setSource('');setSourceName('가져온 공문');setLastSaved(null);setNotice('새 작업을 시작합니다.');}}><RefreshCw size={15}/>새 작업</button><button type="button" disabled={busy||engineBusy||handoffBusy} onClick={async()=>{if(draft&&!await confirmReplace())return;replaceDraft(blankOfficialDraft());setNotice('빈 문서를 만들었습니다. 제목과 본문을 직접 입력해 주세요.');}}>빈 문서 작성</button><button className="is-primary" type="button" disabled={busy||engineBusy||handoffBusy} onClick={async()=>{if(draft&&!await confirmReplace())return;replaceDraft(generateOfficialDocumentDraft(input));setNotice('기본 초안을 만들었습니다. 저장·발송 전 직접 검토해 주세요.');}}>기본 초안 만들기</button></div>
  </section><section className="od-paper"><h2>문서 미리보기</h2>{draft?<><label>제목<input disabled={saving||engineBusy||handoffBusy} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><label>본문<textarea ref={draftBodyRef} disabled={saving||engineBusy||handoffBusy} rows={18} value={draft.body} onChange={e=>setDraft(editOfficialDocumentBody(draft,e.target.value))}/></label><label>붙임 (본문 연동)<textarea aria-label="본문 연동 붙임" rows={4} value={draft.attachments} readOnly/></label><p>붙임은 본문에서 수정하면 함께 갱신됩니다. 원본 표·서식은 보존하지 않습니다.</p><details><summary>저장 내용 미리보기</summary><pre aria-label="ODT 저장 내용 미리보기">{draft.title+'\n\n'+draft.body}</pre></details><p role="status" data-od-save-state>{lastSaved?.snapshot===officialDraftSnapshot(draft)?`파일 저장 완료 · ${lastSaved.fileName}`:lastSaved?'저장 후 수정됨 · 현재 원고는 아직 저장하지 않았습니다.':'임시 원고 · 아직 파일로 저장하지 않았습니다.'}</p>{saveIssues.length>0&&<ul aria-label="ODT 저장 전 확인">{saveIssues.map(issue=><li key={issue}>{issue}</li>)}</ul>}<div className="od-actions">{files&&<button type="button" disabled={busy||engineBusy||handoffBusy||saveIssues.length>0} onClick={()=>void saveFile()}>ODT 새 파일 저장</button>}<button ref={engineSaveButtonRef} type="button" disabled={engineStatus!=='available'||busy||engineBusy||handoffBusy||hwpxSaveIssues.length>0} onClick={()=>void saveHwpx()}>HWPX 새 사본 저장</button><button type="button" onClick={()=>void copy(draft.title)}><Clipboard size={15}/>제목 복사</button><button type="button" onClick={()=>void copy(draft.body)}><Clipboard size={15}/>본문 복사</button><button type="button" onClick={()=>void copy(composeOfficialDocumentDraft(draft))}><Clipboard size={15}/>전체 복사</button></div></>:<div className="od-empty">왼쪽 정보를 확인하고 기본 초안을 만드세요.</div>}</section></div>
  :<div className="od-grid od-review-grid"><section className="od-form"><h2>2. 가져온 원고 검토</h2><p id="od-apply-change">합성 또는 비식별 자료만 사용하세요. 아래 추출 원문을 직접 확인한 뒤에만 현재 편집 원고에 적용합니다.</p><button type="button" aria-describedby="od-apply-change" disabled={busy||engineBusy||handoffBusy||!source.trim()} onClick={async()=>{if(sourceNeedsApplyConfirmation&&!(await confirm({title:'가져온 공문 적용',message:'검토한 HWP/HWPX 원문 추출 텍스트를 새 편집 원고로 적용할까요? 현재 편집 원고는 바뀌지만 기존 저장 파일과 원본 문서는 변경하지 않습니다.',action:'원고에 적용'})))return;if(draft&&!await confirmReplace())return;replaceDraft(importedOfficialDraft(source,sourceName));setSourceNeedsApplyConfirmation(false);setNotice('확인한 추출 텍스트를 편집 원고로 반영했습니다. 표 서식과 병합 셀은 복원하지 않았습니다.');setTimeout(()=>draftBodyRef.current?.focus(),0);}}>가져온 원문으로 편집</button><label className="od-source-label">추출 원문 전체<textarea disabled={engineBusy||handoffBusy} aria-label="받은 공문 원문" rows={12} value={source} onChange={e=>setSource(e.target.value)} placeholder="핵심을 정리할 합성 공문 원문을 붙여넣으세요."/></label><details><summary>로컬 핵심정리 보기</summary>{summary?<><pre>{formatOfficialDocumentSummary(summary)}</pre><button type="button" onClick={()=>void copy(formatOfficialDocumentSummary(summary))}><Clipboard size={15}/>정리 복사</button></>:<p>원문을 입력하면 대상·일정·제출 항목을 로컬에서 정리합니다.</p>}</details></section><OfficialDocumentReview text={source}/></div>}
  <div className="od-review-stage" key="official-ai-review">  {renderAiWorkflow?.(workflow)}
  {!renderAiWorkflow&&renderAiTools?.(mode==='summary'?buildSummaryPrompt(source):draft?draft.title+'\n\n'+draft.body:buildCreatePrompt(input))}
</div>
 </main>;
}
