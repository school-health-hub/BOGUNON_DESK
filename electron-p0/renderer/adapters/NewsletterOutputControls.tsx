import {useEffect,useId,useRef,useState} from 'react';
import type {NewsletterProject} from '../../../src/newsletter/schema';
import type {NewsletterDesignState} from '../../../src/newsletter/rendering/designSchema';
import type {NewsletterAssetResolver} from '../../../src/newsletter/rendering/assetResolution';
import {referencedDesignAssets} from '../../../src/newsletter/rendering/assetResolution';
import {serializeStudioDocument} from '../../../src/newsletter/studioDocument';
import type {NewsletterExportSelection} from '../../protocol';
import {NEWSLETTER_HWPX_LIMITATIONS,cancelNewsletterHwpx,saveNewsletterHwpx,type NewsletterHwpxJob} from '../../../src/newsletter/newsletterHwpx';
type Props={project:NewsletterProject;design:NewsletterDesignState;ready:boolean;blockedReason:string;assetResolver?:NewsletterAssetResolver};
export function NewsletterOutputControls({project,design,ready,blockedReason,assetResolver}:Props){
 const reasonId=useId();
 const lockLabelId=useId();
 const lock=useRef<HTMLDialogElement>(null);
 const [selection,setSelection]=useState<NewsletterExportSelection>('a4-pdf'),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [hwpxBusy,setHwpxBusy]=useState(false),[hwpxMessage,setHwpxMessage]=useState(''),[hwpxFailure,setHwpxFailure]=useState('');
 const hwpxJob=useRef<NewsletterHwpxJob|null>(null),hwpxButton=useRef<HTMLButtonElement>(null),returnHwpxFocus=useRef(false);
 useEffect(()=>()=>{void cancelNewsletterHwpx(window.electronDocuments,hwpxJob.current);},[]);
 useEffect(()=>{if(!hwpxBusy&&returnHwpxFocus.current){returnHwpxFocus.current=false;hwpxButton.current?.focus();}},[hwpxBusy]);
 const save=async()=>{
  const dialog=lock.current;
  if(!ready||dialog===null||dialog.open)return;
  setBusy(true);setMessage('출력 검증·생성 중…');
  try{
   dialog.showModal();
  const assets=await Promise.all(referencedDesignAssets(design,design.designRevision).map(async a=>{
   const reference=`asset:${a.sha256}`;if(!assetResolver||a.localReference!==reference)throw Error('이미지 원본을 다시 연결해 주세요.');const bytes=await assetResolver.resolve(reference);let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return {reference,bytesBase64:btoa(binary)};
  }));
  const result=await window.electronWork.newsletter.exportOutput({document:serializeStudioDocument({project,design}),selection,assets});
  setMessage(result.ok?(result.data.saved?`출력물을 저장했습니다. ${(result.data.names??[]).join(' · ')}`:'출력 저장을 취소했습니다.'):result.error.message);
 }catch{setMessage('출력 준비에 실패했습니다. 이미지 원본과 승인 상태를 확인해 주세요.');}finally{if(dialog.open)dialog.close();setBusy(false);}};
 const saveHwpx=async()=>{if(hwpxBusy)return;const snapshot={project,design};returnHwpxFocus.current=true;setHwpxBusy(true);setHwpxMessage('HWPX 원고 저장 준비 중…');setHwpxFailure('');try{const result=await saveNewsletterHwpx(window.electronDocuments,snapshot,{onJob:job=>{hwpxJob.current=job;}});setHwpxMessage(result===null?'HWPX 원고 저장을 취소했습니다.':`${result.name} HWPX 원고를 저장했습니다.`);}catch{setHwpxMessage('');setHwpxFailure('HWPX 원고를 저장하지 못했습니다. 기존 소식지와 파일은 변경되지 않았습니다.');}finally{hwpxJob.current=null;setHwpxBusy(false);}};
 const cancelHwpx=async()=>{await cancelNewsletterHwpx(window.electronDocuments,hwpxJob.current);};
 return <><fieldset className="control-stack"><legend>PNG·PDF 출력</legend><label>출력 형식<select aria-label="출력 형식" value={selection} disabled={busy} onChange={e=>setSelection(e.target.value as NewsletterExportSelection)}><option value="a4-png">A4 PNG · 2480×3508</option><option value="a4-pdf">A4 PDF · 1페이지</option><option value="card-pngs">카드 PNG · 7장 · 새 묶음 폴더</option><option value="cards-pdf">카드 PDF · 7페이지</option></select></label><button type="button" className="p0-newsletter-export" aria-describedby={!ready?reasonId:undefined} disabled={!ready||busy} onClick={()=>void save()}>{busy?'출력 검증·생성 중…':'출력 위치 선택·저장'}</button>{!ready&&<small id={reasonId} role="status">출력 대기: {blockedReason}</small>}<small>승인된 자산으로만 출력합니다. 카드 PNG는 새 묶음 폴더에 보관하며 기존 폴더를 덮어쓰지 않습니다.</small><p role="status" data-export-status>{message}</p><dialog ref={lock} className="newsletter-output-lock" aria-labelledby={lockLabelId} onCancel={event=>event.preventDefault()}><strong id={lockLabelId}>출력 검증·생성 중…</strong><p>현재 미리보기와 일치하도록 출력이 끝날 때까지 편집을 잠급니다.</p></dialog></fieldset><fieldset className="control-stack" aria-busy={hwpxBusy}><legend>수정 가능한 원고</legend><p>현재 검토·반영된 제목과 원고의 snapshot을 새 HWPX로 저장합니다. PNG·PDF 디자인 출력과는 별도입니다.</p><ul>{NEWSLETTER_HWPX_LIMITATIONS.map(item=><li key={item}>{item}</li>)}</ul><div><button ref={hwpxButton} type="button" className="p0-newsletter-hwpx" disabled={hwpxBusy} onClick={()=>void saveHwpx()}>{hwpxBusy?'HWPX 원고 생성 중…':'HWPX 원고 저장'}</button>{hwpxBusy&&<button type="button" onClick={()=>void cancelHwpx()}>HWPX 저장 취소</button>}</div><p role="status" aria-live="polite" data-hwpx-status>{hwpxMessage}</p>{hwpxFailure&&<p role="alert">{hwpxFailure}</p>}</fieldset></>;
}
