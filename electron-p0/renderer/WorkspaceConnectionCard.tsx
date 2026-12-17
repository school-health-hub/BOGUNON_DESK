import {CalendarDays,ListTodo,NotebookPen,Package,Users,Siren,HeartPulse,ShieldCheck,ExternalLink,LogIn,RefreshCw,LoaderCircle,TriangleAlert,Clock3} from 'lucide-react';
import type {DesktopConnectionStatus} from '../workspace-desktop-protocol';
const previews=[
 [CalendarDays,'공유 일정','학교의 주요 일정과 준비 일정을 확인합니다.'],
 [ListTodo,'공동 업무','담당 업무와 진행 상황을 함께 관리합니다.'],
 [NotebookPen,'인수인계','전달사항과 읽음 상태를 확인합니다.'],
 [Package,'물품·의약품 관리','학교 물품·의약품의 입고·사용·재고와 유효기간을 관리합니다.'],
 [Users,'보건지원강사 관리','근무기록·정산·출력 자료를 확인합니다.'],
 [Siren,'행사 보건지원','행사별 준비사항과 준비 수량을 관리합니다.'],
 [HeartPulse,'AED 및 안전점검','기기 상태와 안전점검 기록을 확인합니다.'],
] as const;
export function connectionPresentation(status?:DesktopConnectionStatus,busy=false,message=''){
 if(status?.connected)return {kind:'success',label:'계정 연결됨',detail:'소속 학교와 업무 자료를 확인할 수 있습니다.'};
 if(status?.accountStatus==='signingIn')return {kind:'pending',label:'계정 연결 중',detail:'열린 브라우저에서 연결을 완료해 주세요.'};
 if(status?.accountStatus==='signingOut')return {kind:'pending',label:'연결 해제 중',detail:'계정 연결 상태를 확인하고 있습니다.'};
 if(!busy&&!status&&message)return {kind:'error',label:'계정 연결을 확인하지 못했습니다',detail:message};
 if(!status||busy)return {kind:'checking',label:'연결 상태 확인 중',detail:'저장된 계정 연결 상태를 확인하고 있습니다.'};
 if(status.accountStatus==='expired')return {kind:'expired',label:'세션이 만료되었습니다',detail:'다시 연결해 주세요. 이 PC의 개인 자료는 유지됩니다.'};
 if(status.accountStatus==='signedIn')return {kind:'attention',label:'계정 연결됨 · 학교 연결 확인 필요',detail:'로그인은 완료됐습니다. 연결 다시 확인으로 학교 서비스 상태를 확인해 주세요.'};
 if(status.accountStatus==='storageError')return {kind:'error',label:'계정 보안 저장소 확인 필요',detail:'저장된 계정 정보를 확인하지 못했습니다. 기존 암호화 파일과 개인 자료는 초기화하지 않습니다.'};
 if(message||['temporaryError'].includes(status.accountStatus)||status.mode==='unavailable')return {kind:'error',label:'계정 연결을 확인하지 못했습니다',detail:message||status.message||'연결 상태를 확인한 뒤 다시 시도해 주세요.'};
 if(!status.configured)return {kind:'attention',label:'계정 연결 설정 확인 필요',detail:status.message||'앱의 계정 연결 설정을 확인해 주세요.'};
 return {kind:'idle',label:'계정 연결 전',detail:'기존 BOGUNON 계정으로 시작할 수 있습니다.'};
}
export function WorkspaceConnectionCard({status,busy,message,onConnect,onRefresh,onAccount,canOpenWeb}:{status?:DesktopConnectionStatus;busy:boolean;message:string;onConnect:()=>void;onRefresh:()=>void;onAccount:()=>void;canOpenWeb:boolean}){
 const view=connectionPresentation(status,busy,message),pending=view.kind==='pending'||view.kind==='checking';
 const disabled=busy||!status?.configured||['signingIn','signingOut','signedIn','storageError'].includes(status?.accountStatus??'');
 const Icon=pending?LoaderCircle:view.kind==='expired'?Clock3:view.kind==='error'||view.kind==='attention'?TriangleAlert:LogIn;
 return <div className="school-connect-layout">
 <section className="school-connect-card" aria-labelledby="school-connect-title" aria-busy={pending}>
 <span className="school-connect-symbol"><LogIn size={26} aria-hidden="true"/></span>
 <h2 id="school-connect-title">BOGUNON 계정 연결이 필요합니다</h2><p>계정을 연결하고 학교 공동 업무를 함께 관리하세요.</p>
 <div className="school-connect-actions"><button type="button" className="school-primary" disabled={disabled} onClick={onConnect}><LogIn size={17} aria-hidden="true"/>{status?.accountStatus==='signingIn'?'BOGUNON 계정 연결 중':'BOGUNON 계정 연결'}</button><button type="button" className="school-secondary" disabled={busy} onClick={onRefresh}><RefreshCw size={16} aria-hidden="true"/>연결 다시 확인</button></div>
 <div className="school-connect-status" data-state={view.kind} role={view.kind==='error'||view.kind==='expired'?'alert':'status'} aria-live="polite"><Icon size={16} aria-hidden="true"/><div><strong>{view.label}</strong><span>{view.detail}</span></div></div>
 </section>
 <section className="school-previews" aria-labelledby="school-preview-title"><div><h3 id="school-preview-title">연결 후 함께 관리할 수 있는 업무</h3><p>소속 학교와 역할에 따라 이용 범위가 달라집니다.</p></div><div className="school-preview-grid">{previews.map(([PreviewIcon,title,description])=><article key={title}><span><PreviewIcon size={20} aria-hidden="true"/></span><div><h4>{title}</h4><p>{description}</p></div></article>)}</div></section>
 <aside className="school-connect-safety"><ShieldCheck size={20} aria-hidden="true"/><div><strong>개인 자료는 자동으로 공유되지 않습니다</strong><p>이 PC의 개인 일정·메모·물품·MY FINANCE는 별도로 보관합니다.</p></div><button type="button" disabled={busy||!canOpenWeb} onClick={onAccount}>학교·계정 관리 WEB <ExternalLink size={15} aria-hidden="true"/></button></aside>
 </div>;
}
