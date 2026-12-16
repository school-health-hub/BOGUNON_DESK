import {useEffect,useRef,useState} from 'react';
import {Building2,ExternalLink,ShieldCheck} from 'lucide-react';
import type {AdminDialogReview} from '../admin-protocol';
import {SurfaceDialog} from './SurfaceDialog';

export function AdminReviewHost(){
 const api=window.electronAdminReview;
 const [review,setReview]=useState<AdminDialogReview|null>(null),reviewRef=useRef<AdminDialogReview|null>(null),answeringRef=useRef(false),[answering,setAnswering]=useState(false);
 reviewRef.current=review;
 useEffect(()=>{
  if(!api)return;
  const unsubscribe=api.onRequest(next=>{if(reviewRef.current){api.answer({id:next.id,accepted:false});return;}reviewRef.current=next;answeringRef.current=false;setAnswering(false);setReview(next);});
  return()=>{unsubscribe();const pending=reviewRef.current;if(pending)api.answer({id:pending.id,accepted:false});};
 },[api]);
 if(!api||!review)return null;
 const answer=(accepted:boolean)=>{if(answeringRef.current)return;answeringRef.current=true;setAnswering(true);reviewRef.current=null;api.answer({id:review.id,accepted});setReview(null);};
 const portal=review.kind==='portal'?review.portal:undefined;
 const descriptionId=`admin-review-${review.id}`;
 return <SurfaceDialog title={review.title} role="alertdialog" describedBy={descriptionId} overlayClassName="admin-review" initialFocus="[data-admin-review-cancel]" closeDisabled={answering} closeOnBackdrop onClose={()=>answer(false)}>
  <div id={descriptionId} className="admin-review-body">
   {portal?<><div className="admin-review-lead"><span aria-hidden="true"><Building2 size={22}/></span><p>업무포털을 기본 브라우저에서 열까요?</p></div>
    <dl className="admin-review-facts"><div><dt>대상 시스템</dt><dd>{portal.system}</dd></div><div><dt>현재 학교</dt><dd>{portal.schoolRegistered?portal.school:'학교 미등록'}</dd></div><div><dt>접속 환경</dt><dd>{portal.environment}</dd></div><div><dt>실제 접속 URL</dt><dd className="admin-review-url">{portal.url}</dd></div></dl>
    <div className="admin-review-guidance"><p><ExternalLink size={17} aria-hidden="true"/> 학교 외부에서는 eVPN이 필요할 수 있습니다.</p><p><ShieldCheck size={17} aria-hidden="true"/> 로그인 정보·인증서·비밀번호를 저장하지 않으며 자동 로그인이나 업무 처리를 하지 않습니다.</p><p>사용자가 등록한 주소이며, BOGUNON DESK가 공식 출처를 보증하지 않습니다.</p></div></>:<p className="admin-review-detail">{review.detail}</p>}
  </div>
  <footer className="admin-review-actions"><button type="button" data-admin-review-cancel disabled={answering} onClick={()=>answer(false)}>취소</button><button type="button" className="rose-primary" disabled={answering} onClick={()=>answer(true)}>{review.action}</button></footer>
 </SurfaceDialog>;
}
