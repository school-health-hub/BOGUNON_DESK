import {useState} from 'react';
import {extractOfficialDocumentSummary,formatOfficialDocumentSummary} from '../../../src/official-document/summaryExtractor';
import {parseExplicitOfficialDocumentDate} from '../../../src/official-document/summaryToQuickAddDraft';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
/** Session-only local reuse. No provider, file attachment, execution or store capability. */
export function DocumentReview({onDraft}:{onDraft:(title:string)=>void}){
 const [source,setSource]=useState(''),[result,setResult]=useState<ReturnType<typeof extractOfficialDocumentSummary>|null>(null),[selected,setSelected]=useState<number|null>(null),[handed,setHanded]=useState<number[]>([]);
 useUpdateWorkGuard('공문 로컬 검토',!!source);
 const deadline=result?.deadline;
 const dateStatus=!deadline?.value?'미확인':parseExplicitOfficialDocumentDate(deadline.value)?'원문에 명시됨':'사용자 확인 필요';
 return <section aria-label="공문 로컬 검토"><h3>공문 로컬 핵심정리</h3><p>AI 사용 안 함 · 외부 전송 없음. 기존 공문작업실의 규칙 기반 핵심정리입니다. 파일·이미지는 기존 공문작업실에서 텍스트를 확인한 뒤 필요한 부분만 선택해 입력하세요.</p>
 <label>선택한 공문 텍스트<textarea aria-label="선택한 공문 텍스트" rows={6} maxLength={50000} value={source} onChange={e=>{setSource(e.target.value);setResult(null);setSelected(null);setHanded([]);}}/></label>
 <button disabled={!source.trim()} onClick={()=>{setResult(extractOfficialDocumentSummary(source));setSelected(null);}}>로컬 핵심정리</button>
 <button onClick={()=>{setResult(null);setSelected(null);}}>검토 취소</button>
 {result&&<section aria-label="공문 로컬 핵심정리 결과"><h4>명시 항목 · 원문 대조 필요</h4><pre style={{whiteSpace:'pre-wrap'}}>{formatOfficialDocumentSummary(result)}</pre>
 <p>제출기한: {dateStatus} · {deadline?.value??'확인 필요'}</p><p>날짜 근거: {deadline?.evidence??'없음'}</p>
 <p>상대 날짜·연도 없는 날짜·불가능한 날짜는 변환하거나 등록하지 않습니다. AI 추정: 없음. 제출처와 방법은 기존 추출기에서 한 항목으로 표시되므로 원문에서 구분하세요. 우선순위 제안·관련 일정 추론은 지원 대기입니다.</p>
 {result.actions.map((action,i)=><label key={i}><input type="radio" name="document-action" disabled={handed.includes(i)} checked={selected===i} onChange={()=>setSelected(i)}/>{action.value}<small>원문 근거: {action.evidence}</small></label>)}
 {!result.actions.length&&<p>명시된 수행 업무를 찾지 못했습니다. 자동 업무 후보를 만들지 않습니다.</p>}
 <p>선택한 제목만 기존 등록창으로 전달합니다. 업무 날짜는 직접 확인하고 마감일은 직접 입력하세요. 저장은 등록창에서 확인합니다. 전달한 후보는 이 검토 결과에서 다시 전달할 수 없습니다.</p>
 <button disabled={selected===null||handed.includes(selected)} onClick={()=>{if(selected===null)return;const title=result.actions[selected]?.value;if(!title)return;setHanded([...handed,selected]);setSelected(null);onDraft(title.slice(0,120));}}>선택 업무를 기존 등록창에서 검토</button>
 </section>}
 </section>;
}
