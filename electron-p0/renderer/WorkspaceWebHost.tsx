import {useEffect,useRef,useState} from 'react';
import {CalendarDays,ClipboardList,ExternalLink,Package,UsersRound,Settings,HeartHandshake} from 'lucide-react';
import {WorkspaceHeader,WorkspaceShell} from './ui/WorkspaceShell';
import {WORKSPACE_WEB_DESTINATIONS,WORKSPACE_WEB_ORIGIN,type WorkspaceWebApi,type WorkspaceWebDestination} from '../workspace-web-protocol';
import './workspace-web.css';

const cards=[
 ['events',CalendarDays,'학교에서 공유하는 일정을 확인하고 등록합니다.'],
 ['tasks',ClipboardList,'학교 공동 업무와 진행 상태를 관리합니다.'],
 ['handover',HeartHandshake,'인수인계 내용을 확인하고 이어서 작업합니다.'],
 ['inventory',Package,'공동 물품과 재고를 관리합니다.'],
 ['instructor',UsersRound,'근무계획·기록, 급여·보험료·예산, 새 학년도 설정을 이용합니다.'],
 ['account',Settings,'기존 자료 이전, 강사 초대, 구성원·학교·관리자 인수인계는 WEB에서 진행합니다.'],
] as const;
export function WorkspaceWebHost({api,onClose}:{api?:WorkspaceWebApi;onClose:()=>void}){
 const[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[ready,setReady]=useState(false);
 const locked=useRef(false),live=useRef(false);
 useEffect(()=>{live.current=true;setReady(false);void api?.status().then(s=>{if(live.current)setReady(s.available&&s.origin===WORKSPACE_WEB_ORIGIN&&s.transport==='system-browser');}).catch(()=>{if(live.current)setNotice('학교 업무 연결을 준비하지 못했습니다. 앱을 다시 열어 주세요.');});return()=>{live.current=false;};},[api]);
 const open=async(destination:WorkspaceWebDestination)=>{
  if(!api||!ready||locked.current)return;locked.current=true;setBusy(true);setNotice('');
  try{const result=await api.open(destination);if(live.current)setNotice(result.opened?'브라우저 열기를 요청했습니다. WEB에서 계정과 학교를 확인한 뒤 작업해 주세요.':result.message);}
  catch{if(live.current)setNotice('브라우저를 열지 못했습니다. 기존 개인 자료는 변경되지 않았습니다.');}
  finally{locked.current=false;if(live.current)setBusy(false);}
 };
 return <WorkspaceShell name="school-web-production"><section className="desk-workspace-web" aria-label="우리 보건실 운영 연결">
  <WorkspaceHeader title="우리 보건실" context="학교 공동 업무" onBack={onClose} description="BOGUNON WEB과 같은 서버 자료를 사용합니다."/>
  <div className="desk-workspace-web-body"><section className="desk-workspace-web-intro">
   <div><span className="desk-workspace-web-eyebrow">BOGUNON · 학교 공유</span><h2>학교 업무를 이어서 시작하세요</h2>
   <p>기본 브라우저에서 BOGUNON에 로그인한 계정의 소속 학교·역할·이용기간에 따라 이용합니다.</p>
   <p>DESK 계정과 브라우저 계정은 다를 수 있습니다. WEB 상단에서 계정과 학교를 먼저 확인해 주세요.</p></div>
   <button type="button" className="desk-workspace-web-primary" disabled={!ready||busy} onClick={()=>void open('home')}>우리 보건실 열기 <ExternalLink size={17} aria-hidden="true"/></button>
  </section>
  <div className="desk-workspace-web-grid">{cards.map(([id,Icon,description])=><article key={id}>
   <Icon size={24} aria-hidden="true"/><h3>{WORKSPACE_WEB_DESTINATIONS[id].label}</h3><p>{description}</p>
   <button type="button" disabled={!ready||busy} onClick={()=>void open(id)}>{WORKSPACE_WEB_DESTINATIONS[id].label} 열기 <ExternalLink size={15} aria-hidden="true"/></button>
  </article>)}</div>
  <aside className="desk-workspace-web-privacy"><strong>개인 자료는 이 PC에 그대로</strong><p>개인 일정·메모·Inventory·MY FINANCE는 자동 공유하거나 이전하지 않습니다. 공동 자료를 DESK에 이중 저장하지 않습니다.</p><p>학교 변경·권한 확인·로그아웃은 열린 WEB에서 진행합니다. DESK에서 브라우저의 로그인 상태나 공동 저장 성공을 대신 판정하지 않습니다.</p><small>{WORKSPACE_WEB_ORIGIN}</small></aside>
  <p role="status" aria-live="polite">{notice||(!api?'학교 업무 연결을 준비하지 못했습니다. 앱을 다시 열어 주세요.':'')}</p>
  </div></section></WorkspaceShell>;
}
