import {useEffect,useRef,useState} from 'react';
import type {OfficialWorkflowContext} from '../../../src/official-document/electronWorkflow';
import {OfficialDocumentAiConfirmation} from '../../../src/components/desktop/OfficialDocumentAiConfirmation';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {PUBLIC_ACTIONS,PUBLIC_METHODS,PUBLIC_MATERIALS,type SafetyPrepared,type SafetyResult,type SafetyCode} from '../../main/ai-safety/protocol';
import {AiWorkflowFailure,localAiFailure,safeAiFailure,aiFailureMessage,type AiFailureDiagnostic} from '../../ai-failure';
import type {IpcResult} from '../../protocol';
import {SurfaceDialog} from '../SurfaceDialog';
const messages:Record<SafetyCode,string>={PRIVACY_BLOCKED:'개인정보 보호 검증 실패 · 전송 차단. 지원 항목만 남겨 수정하세요.',UNINSPECTABLE:'검사할 수 없는 입력 · 전송 차단',ATTACHMENT_BLOCKED:'첨부파일 검사 불가 · 이미지·파일 전송 차단',NOT_APPROVED:'사용자 전송 승인 대기 · 다시 검토하세요.',EXPIRED:'승인 만료 · 전송본을 다시 검토하세요.',CHANGED:'전송 내용 또는 연결 변경 · 재승인이 필요합니다.',CANCELLED:'실행 취소 · 기존 입력을 유지합니다.'};
export function SafeOfficialSummary({context,onResult,onPendingChange,onBusyChange,bridge}:{bridge?:import('../../main/ai-safety/protocol').AiSafetyBridge;context:OfficialWorkflowContext;onResult:(result:SafetyResult)=>void;onPendingChange:(pending:boolean)=>void;onBusyChange:(busy:boolean)=>void}){
 const api=bridge??window.electronWork?.ai?.safety;
 const [prepared,setPrepared]=useState<SafetyPrepared|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState('지원되는 비식별 업무 항목만 검사합니다. 일반 자유 문장·이미지·첨부는 전송하지 않습니다.'),[failure,setFailure]=useState<AiFailureDiagnostic|null>(null);
 const live=useRef(true),epoch=useRef(0),locked=useRef(false),latest=useRef(context);latest.current=context;
 const read=<T,>(v:IpcResult<T>):T=>{if(!v.ok){throw new AiWorkflowFailure(safeAiFailure(v.error.diagnostic)??localAiFailure('UNKNOWN').diagnostic);}return v.data;};
 const fail=(e:unknown)=>{const d=e instanceof AiWorkflowFailure?e.diagnostic:localAiFailure('UNKNOWN').diagnostic;setFailure(d);setNotice(d.reason==='APPROVAL_EXPIRED'?'승인 만료 · 다시 검토하세요.':d.reason==='APPROVAL_DECLINED'||d.reason==='CANCELLED'?'실행 취소 · 기존 입력을 유지합니다.':d.reason?'전송 차단 · '+d.reason+' · 로컬 정리·등록은 계속할 수 있습니다.':d.code==='RESPONSE_FORMAT'||d.code==='EVIDENCE_MISMATCH'?'AI 응답 검증 실패 · 입력과 이전 결과를 유지합니다.':aiFailureMessage(d.code));};
 const cancel=()=>{epoch.current++;locked.current=false;setPrepared(null);setBusy(false);void api?.cancel();};
 useEffect(()=>{live.current=true;return()=>{live.current=false;epoch.current++;void api?.cancel();};},[api]);
 useEffect(()=>{cancel();setNotice('전송 내용 변경 · 개인정보 재검사와 재승인이 필요합니다.');},[context.version]);
 useEffect(()=>{onPendingChange(!!prepared||busy);return()=>onPendingChange(false);},[prepared,busy,onPendingChange]);
 useEffect(()=>{onBusyChange(busy);return()=>onBusyChange(false);},[busy,onBusyChange]);
 useUpdateWorkGuard('공문 안전 전송 검토',!!prepared||busy);
 const prepare=async()=>{
  if(!api||locked.current||context.busy)return;const ticket=++epoch.current;locked.current=true;setBusy(true);setFailure(null);setNotice('개인정보 검사 중');
  try{const p=read(await api.prepare({source:context.source,attachments:[]}));if(!live.current||ticket!==epoch.current)return;setPrepared(p);setNotice(`마스킹 완료 및 검토 필요 · 비공개 항목 ${p.maskedFields}개 제거 · 전송 후보 검증 완료 · 사용자 전송 승인 대기`);}
  catch(e){if(live.current&&ticket===epoch.current)fail(e);}finally{if(live.current&&ticket===epoch.current){locked.current=false;setBusy(false);}}
 };
 useEffect(()=>{if(!prepared)return;const timer=setTimeout(()=>{cancel();setNotice(messages.EXPIRED);},Math.max(0,prepared.expiresAt-Date.now()));return()=>clearTimeout(timer);},[prepared]);
 const send=async()=>{
  if(!api||!prepared||locked.current||context.busy)return;
  const p=prepared,ticket=++epoch.current,version=context.version;locked.current=true;setBusy(true);setFailure(null);setNotice('사용자 전송 승인 대기 · Main에서 실제 전송본 확인');
  try{const grant=read(await api.approve({requestId:p.requestId}));if(!live.current||ticket!==epoch.current||latest.current.version!==version)return;setPrepared(null);setNotice('AI 실행 중');const result=read(await api.execute({requestId:grant.requestId}));if(live.current&&ticket===epoch.current&&latest.current.version===version){onResult(result);setNotice('AI 응답 검토 필요 · 기존 자료는 자동 변경하지 않았습니다.');}}
  catch(e){if(live.current&&ticket===epoch.current){fail(e);setPrepared(null);}}finally{if(live.current&&ticket===epoch.current){locked.current=false;setBusy(false);}}
 };
 return <section aria-label={bridge?'공문 요약 검토':'공통 안전 텍스트 요약'}><h3>{bridge?'공문 요약 · 지원 업무 항목':'공통 안전 텍스트 요약'}</h3><p>{bridge?'지원하는 업무 항목만 요약합니다. 일반 공문은 로컬 핵심정리, 일반 문안은 글쓰기 도와줘를 이용하세요.':'공유 창의 기존 자유 AI 생성은 권한 분리 검증 전 지원 대기입니다. 일반 공문은 로컬 핵심정리와 업무 등록을 계속 이용하세요.'}</p><p>가져온 원문의 지원 항목만 사용합니다. 기존 API 연결을 재사용합니다. 완전한 익명화를 보장하지 않습니다. ChatGPT와 첨부·이미지 원본은 이 경로에서 지원 대기입니다.</p>
 <details><summary>지원 입력 형식과 검사 범위</summary><p>한 줄에 업무: {PUBLIC_ACTIONS.join(' / ')}. 선택 항목 제출기한: YYYY-MM-DD, 제출방법: {PUBLIC_METHODS.join(' / ')}, 준비자료: {PUBLIC_MATERIALS.join(' / ')}. 이름·식별·건강정보 라벨은 로컬 제거합니다. 그 외 문장은 검사 불가로 차단합니다. 학생·학교 실제 자료를 테스트에 사용하지 마세요.</p></details>
 {!api&&<p role="status">공통 안전 연결 지원 대기</p>}
 <button disabled={!api||busy||context.busy||!context.source.trim()} onClick={()=>void prepare()}>개인정보 검사 및 전송본 검토</button>
 <button disabled={!api||busy} onClick={()=>{cancel();setNotice(messages.ATTACHMENT_BLOCKED);}}>첨부·이미지 전송 지원 상태</button>
 {(busy||prepared)&&<button onClick={()=>{cancel();setNotice(messages.CANCELLED);}}>안전 요청 취소</button>}
 <p role="status" data-safety-state>{notice}</p>
 {failure&&<details open aria-label="안전 요청 오류 확인 정보"><summary>오류 확인 정보</summary><p>{aiFailureMessage(failure.code)} · 오류 코드: {failure.code} · 실패 단계: {failure.stage} · 요청 ID: {failure.requestId}</p></details>}
 {prepared&&<section aria-label="마스킹 및 전송 후보"><p>개인정보 마스킹 결과 · 비공개 항목 {prepared.maskedFields}개 제거</p><pre style={{whiteSpace:'pre-wrap'}}>{prepared.masked}</pre><p>실제 전송 후보 · 재검사 완료</p><pre style={{whiteSpace:'pre-wrap'}}>{prepared.candidate}</pre><p>{prepared.provider} · {prepared.model} · 첨부 없음 · {prepared.purpose}</p><p>검토 내용 변경은 원문에서 수정 후 재검사하세요. 승인 유효기간은 준비 후 120초입니다.</p>
 <SurfaceDialog title="안전 전송 후보 검토" onClose={()=>{cancel();setNotice(messages.CANCELLED);}}><p data-safety-destination>{prepared.provider} · {prepared.model} · {prepared.purpose} · 첨부 없음</p><p>마스킹 항목 {prepared.maskedFields}개 제거 · 재검사 완료 · 실제 전송 후보 검증 완료</p><pre style={{whiteSpace:'pre-wrap'}}>{prepared.candidate}</pre><p>전체 전송문은 아래에서 확인하세요. 내용을 바꾸려면 취소 후 원문에서 수정하고 재검사·재승인하세요.</p><OfficialDocumentAiConfirmation embedded readOnly confirmation={{outboundText:prepared.preview,providerLabel:`${prepared.provider} · ${prepared.model} · 첨부 없음 · ${prepared.purpose}`}} onCancel={()=>{cancel();setNotice(messages.CANCELLED);}} onConfirm={()=>void send()}/></SurfaceDialog>
 </section>}
 </section>;
}
