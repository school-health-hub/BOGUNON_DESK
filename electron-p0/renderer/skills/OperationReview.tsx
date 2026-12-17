import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import type {SkillRun} from '../../skill-protocol';
import type {SafetyResult,AiSafetyBridge} from '../../main/ai-safety/protocol';
import {SafeOfficialSummary} from '../official-document/SafeOfficialSummary';
import {formatImageAnalysis} from '../official-document/imageAnalysis';
import {createEmptyOfficialDocumentInput} from '../../../src/official-document/documentGenerator';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {DocumentReview} from './DocumentReview';
export function OperationReview({run,text,onDirtyChange}:{run:SkillRun;text:string|null;onDirtyChange?:(dirty:boolean)=>void}){
 const [source,setSource]=useState(''),[result,setResult]=useState<SafetyResult|null>(null),[busy,setBusy]=useState(false),[local,setLocal]=useState(false),[edited,setEdited]=useState(text??''),[notice,setNotice]=useState('');
 const writingField=useRef<HTMLTextAreaElement|null>(null),summaryField=useRef<HTMLPreElement|null>(null);
 const operations=window.electronSkillOperations;
 const bridge=useMemo<AiSafetyBridge|undefined>(()=>operations?{prepare:input=>operations.prepare(run.runId,input),approve:input=>operations.approve(run.runId,input),execute:input=>operations.execute(run.runId,input),cancel:()=>operations.cancel(run.runId)}:undefined,[operations,run.runId]);
 const pending=useCallback((_value:boolean)=>{},[]),dirty=useCallback((_value:boolean)=>{},[]);
 useEffect(()=>{onDirtyChange?.(!!source||!!edited||!!result||busy);return()=>onDirtyChange?.(false);},[source,edited,result,busy,onDirtyChange]);
 useUpdateWorkGuard('수다리 AI 작성 검토',!!source||!!edited||!!result||busy);
 if(run.result.kind!=='operation')return null;
 const copy=async(value:string)=>{try{await navigator.clipboard.writeText(value);setNotice('검토 문안을 복사했습니다. 저장·발송은 별도입니다.');}catch{if(writingField.current){writingField.current.focus();writingField.current.select();}else if(summaryField.current){const range=document.createRange();range.selectNodeContents(summaryField.current);const selection=window.getSelection();selection?.removeAllRanges();selection?.addRange(range);}setNotice('문안을 선택했습니다. Ctrl+C로 복사한 뒤 기존 업무 도구에서 활용하세요.');}};
 return <section aria-label="수다리 AI 업무 검토"><p>AI 제안은 검토용입니다. 기존 업무·일정·문서에 자동 저장하거나 발송하지 않습니다.</p>
 {run.result.operation==='assist.text'?<>{text===null?<p role="status">독립 작성창에서 주제·목적·제목·주요 내용을 직접 입력해 주세요. 기존 문서나 클립보드는 자동으로 가져오지 않습니다.</p>:<><label>검토·편집할 작성 결과<textarea ref={writingField} rows={8} value={edited} onChange={e=>setEdited(e.target.value)}/></label><button onClick={()=>void copy(edited)}>검토 문안 복사</button></>}</>:<>
 <p>지원 업무: 보건교육 자료 제출 · 연수 결과 보고 · 교육 일정 안내. 일반 공문 전체, 이미지·첨부의 자동 분석은 지원하지 않습니다.</p>
 <label>검토할 공문 업무 항목<textarea aria-label="검토할 공문 업무 항목" rows={6} value={source} disabled={busy||!!result} onChange={e=>setSource(e.target.value)}/></label>
 <SafeOfficialSummary bridge={bridge} context={{source,version:source,sessionId:0,draft:null,input:createEmptyOfficialDocumentInput(),busy:!!result,apply:()=>false,onBusyChange:setBusy,onDirtyChange:dirty}} onResult={setResult} onPendingChange={pending} onBusyChange={setBusy}/>
 <button disabled={busy} onClick={()=>setLocal(true)}>지원 범위 밖의 공문은 로컬 핵심정리</button>
 {local&&<DocumentReview onDraft={()=>setNotice('업무 등록 도움 메뉴에서 직접 검토 후 등록하세요.')}/>}
 {result&&<><h3>제한 공문 요약 결과 · 원문 대조 필요</h3><pre ref={summaryField} style={{whiteSpace:'pre-wrap'}}>{formatImageAnalysis(result.analysis)}</pre><button onClick={()=>void copy(formatImageAnalysis(result.analysis))}>요약 문안 복사</button><p>명시된 근거·날짜만 검토하세요. 업무 후보화 및 자동 등록은 제공하지 않습니다.</p></>}
 </>}
 <p role="status">{notice}</p></section>;
}
