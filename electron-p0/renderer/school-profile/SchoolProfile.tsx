import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {SchoolSystemAddresses} from './SchoolSystemAddresses';
import {BogunonAccount} from './BogunonAccount';
import type {AdminLoad,ShortcutVisibility} from '../../admin-protocol';
import {DEFAULT_SHORTCUTS,type ShortcutState} from '../../school-launcher';
import {ShortcutToggles} from './SchoolShortcuts';
import {SchoolAddressEditor} from './SchoolAddressEditor';
import {EDUCATION_OFFICES,type SchoolLoad,type SchoolSearch,type SchoolSelection,type OfficeCode} from '../../school-protocol';
import type {IpcResult} from '../../protocol';
import type {AccountState} from '../../account-protocol';
import {SurfaceDialog} from '../SurfaceDialog';
import './school-profile.css';
function read<T>(result:IpcResult<T>):T{if(!result.ok)throw Error(result.error.message);return result.data;}
type ProfileContext={data:SchoolLoad|null;loading:boolean;error:string;refresh:()=>Promise<void>;selected:(selection:SchoolSelection)=>Promise<void>};
const Context=createContext<ProfileContext|null>(null);
export function SchoolProfileProvider({children}:{children:ReactNode}){
 const api=window.electronWork.school,[data,setData]=useState<SchoolLoad|null>(null),[loading,setLoading]=useState(!!api),[error,setError]=useState('');const mounted=useRef(true),generation=useRef(0);
 const refresh=async()=>{if(!api)return;const token=++generation.current;setLoading(true);try{const result=read(await api.load());if(mounted.current&&token===generation.current){setData(result);setError('');}}catch(e){if(mounted.current&&token===generation.current)setError(e instanceof Error?e.message:'학교 설정을 불러오지 못했습니다.');}finally{if(mounted.current&&token===generation.current)setLoading(false);}};
 useEffect(()=>{mounted.current=true;void refresh();return()=>{mounted.current=false;generation.current++;void api?.cancel();};},[api]);
 const selected=async(input:SchoolSelection)=>{if(!api)throw Error('학교 연결이 없습니다.');const result=read(await api.select(input));if(mounted.current){generation.current++;setLoading(false);setData(result);setError(result.addressDefaults==='failed'?'학교는 저장됐지만 기본 주소를 저장하지 못했습니다. 기존 주소는 유지됩니다. 학교 적용을 다시 시도해 주세요.':'');}};
 return <Context.Provider value={{data,loading,error,refresh,selected}}>{children}</Context.Provider>;
}
export function SchoolInitialSetup({suspended=false,onConfigure}:{suspended?:boolean;onConfigure?:()=>void}={}){
 const state=useContext(Context),api=window.electronWork.account;
 const [account,setAccount]=useState<AccountState|null>(null),[checked,setChecked]=useState(!api),[dismissed,setDismissed]=useState(''),[started,setStarted]=useState('');
 useEffect(()=>{let live=true,epoch=0;const load=async()=>{const token=++epoch;try{const r=await api?.status();if(live&&token===epoch){setAccount(r?.ok?r.data:null);setChecked(true);}}catch{if(live&&token===epoch){setAccount(null);setChecked(true);}}};void load();window.addEventListener('focus',load);return()=>{live=false;epoch++;window.removeEventListener('focus',load);};},[api]);
 const verified=account?.status==='signedIn'&&account.schoolStatus==='ready'&&!!account.school;
 const scope=JSON.stringify([account?.user?.id??'local',account?.school?.officeCode??'',account?.school?.schoolCode??'']);
 const key='bogunon:school-setup-dismissed:'+scope;
 const persisted=()=>{try{return localStorage.getItem(key)==='1';}catch{return false;}};
 const dismiss=()=>{setDismissed(scope);try{localStorage.setItem(key,'1');}catch{/* Session dismissal still works if storage is unavailable. */}};
 useEffect(()=>{if(checked&&state?.data&&!state.loading&&!state.error&&!state.data.document.school&&!verified&&dismissed!==scope&&!persisted())setStarted(scope);},[checked,state?.data,state?.loading,state?.error,verified,scope,dismissed]);
 if(!checked||!state?.data||state.loading||state.error||verified||state.data.document.school&&started!==scope||dismissed===scope||persisted()||suspended)return null;
 return <SurfaceDialog title="학교 초기 설정" onClose={dismiss}>
  <SchoolProfileSettings showAddresses={false} initial/>
  <SchoolShortcutPreferences complete={!!state.data.document.school} onComplete={dismiss}/>
  <div className="school-setup-actions"><button type="button" onClick={dismiss}>나중에 설정</button>
   {onConfigure&&<button type="button" onClick={onConfigure}>환경설정에서 주소 편집</button>}</div>
 </SurfaceDialog>;
}
function SchoolShortcutPreferences({complete=false,onComplete}:{complete?:boolean;onComplete?:()=>void}){
 const api=window.electronSchoolShortcuts;
 const [view,setView]=useState<ShortcutState>(),[flags,setFlags]=useState<ShortcutVisibility>(DEFAULT_SHORTCUTS),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{let live=true;if(api)void api.load().then(result=>{
  if(!live)return;if(!result.ok){setNotice(result.error.message);return;}setView(result.data);setFlags(result.data.visibility);
 }).catch(()=>{if(live)setNotice('바로가기 설정을 불러오지 못했습니다.');});return()=>{live=false;};},[api]);
 if(!api?.save)return onComplete&&complete?<button type="button" onClick={onComplete}>설정 완료</button>:null;
 const save=async()=>{
  if(!view||!api.save)return;setBusy(true);setNotice('');
  try{const result=await api.save(flags,view.revision);if(!result.ok)throw Error(result.error.message);setView(result.data);setNotice('바로가기 설정을 저장했습니다.');onComplete?.();}
  catch(e){setNotice(e instanceof Error?e.message:'바로가기 설정을 저장하지 못했습니다.');const latest=await api.load().catch(()=>null);if(latest?.ok)setView(latest.data);}
  finally{setBusy(false);}
 };
 return <section>
  <ShortcutToggles value={flags} onChange={setFlags} disabled={busy||!view||view.readonly}/>
  <p>선택한 항목을 DESK Palette에 표시합니다. 학교 적용 시 공식 확인된 교육청 기본 주소로 빈 항목을 채웁니다. 기본 주소가 없는 항목만 직접 등록하세요.</p>
  <button type="button" disabled={busy||!view||view.readonly||!!onComplete&&!complete} onClick={()=>void save()}>{onComplete?'설정 완료':'표시 설정 저장'}</button>
  {notice&&<p role="status">{notice}</p>}
 </section>;
}
export function SchoolProfileSettings({showAddresses=true,initial=false}:{showAddresses?:boolean;initial?:boolean}={}){
 const state=useContext(Context),api=window.electronWork.school;
 const [verifiedSchool,setVerifiedSchool]=useState(false);
 const [name,setName]=useState(''),[office,setOffice]=useState<OfficeCode|''>(''),[search,setSearch]=useState<SchoolSearch|null>(null),[busy,setBusy]=useState(false),[searching,setSearching]=useState(false),[notice,setNotice]=useState('');const mounted=useRef(true),epoch=useRef(0),running=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;epoch.current++;void api?.cancel();};},[api]);
 if(!state||!api)return <p>이 실행본에는 공통 학교 프로필 연결이 없습니다.</p>;
 const current=state.data?.document.school;
 const run=async(operation:(token:number)=>Promise<void>)=>{if(running.current)return;running.current=true;setBusy(true);const token=++epoch.current;try{await operation(token);}catch(e){if(mounted.current&&token===epoch.current)setNotice(e instanceof Error?e.message:'학교 설정에 실패했습니다.');}finally{running.current=false;if(mounted.current){setBusy(false);setSearching(false);}}};
 const clearSearch=()=>{epoch.current++;setSearch(null);void api.cancel();};
 return <section className="school-profile" aria-label="공통 학교 프로필" aria-busy={busy||state.loading}>
  {!initial&&<><h2>학교 선택</h2><p>이 PC에서 사용할 학교 정보를 설정합니다. 기존 주소와 업무 자료는 유지합니다.</p></>}
  <BogunonAccount local={state.data} onSchoolApplied={state.refresh} compact={initial} onVerifiedSchool={setVerifiedSchool}/>
  {(!initial||!verifiedSchool)&&current&&<p><strong>현재 학교: {current.schoolName}</strong><br/>{current.officeName}</p>}
  {showAddresses&&<><SchoolShortcutPreferences/><SchoolAddressEditor/><details><summary>교육청 기준 주소 확인</summary><SchoolSystemAddresses school={current??null} blocked={!!state.data?.recovered||busy||state.loading}/></details></>}
  {state.error&&<p role="alert">{state.error}</p>}{state.data?.recovered&&<p role="alert">학교 프로필 백업을 읽었습니다. 원본 보호를 위해 변경을 차단합니다.</p>}
  {!initial&&<button type="button" disabled={busy||state.loading} onClick={()=>void state.refresh()}>학교 정보 다시 불러오기</button>}
  {(!initial||!verifiedSchool&&!current)&&<form onSubmit={event=>{event.preventDefault();void run(async token=>{setSearching(true);setSearch(null);setNotice('NEIS에 학교 이름만 전송해 조회하는 중…');const result=read(await api.search({name:name.trim(),officeCode:office}));if(!mounted.current||token!==epoch.current)return;setSearch(result);setNotice(result.results.length?'결과를 확인하고 학교 선택 버튼을 눌러 주세요. 검색만으로 학교를 변경하지 않습니다.':'조회 결과가 없습니다. 교육청과 학교 이름을 확인해 주세요.');});}}>
   <div className="school-profile-fields"><label>시도교육청<select value={office} disabled={busy} onChange={e=>{clearSearch();setOffice(e.target.value as OfficeCode|'');}}><option value="">전체 교육청</option>{Object.entries(EDUCATION_OFFICES).map(([code,label])=><option key={code} value={code}>{label}</option>)}</select></label>
   <label>학교명<input value={name} minLength={2} maxLength={60} disabled={busy} placeholder="학교 이름만 입력" onChange={e=>{clearSearch();setName(e.target.value);}}/></label></div>
   <p>학교 이름을 공개 학교 정보에서 조회합니다(최대 5건). 학교·교육청·소재지를 확인하세요. 학생·교직원 정보는 입력하지 마세요.</p>
   <button type="submit" disabled={busy||name.trim().length<2}>NEIS 학교 검색</button>{searching&&<button type="button" onClick={()=>{epoch.current++;void api.cancel();setSearch(null);setNotice('학교 검색 취소를 요청했습니다. 기존 학교는 유지됩니다.');}}>학교 검색 취소</button>}
  </form>}
  <p role="status">{notice}</p>
  {search&&<ul className="school-profile-results">{search.results.map(candidate=><li key={candidate.school.officeCode+candidate.school.schoolCode}><div><strong>{candidate.school.schoolName}</strong><p>{candidate.school.officeName} · {candidate.kind} · {candidate.location}<br/>교육청 {candidate.school.officeCode} · 학교 {candidate.school.schoolCode}</p></div><button type="button" disabled={busy||!state.data||state.data.recovered||state.loading} onClick={()=>void run(async()=>{if(!state.data||!window.confirm(`${candidate.school.schoolName}을 공통 학교로 저장할까요? 공식 확인된 기본값으로 학교망·외부 eVPN의 빈 주소만 채웁니다. 기존 주소·복무 초안·Excel·다른 로컬 데이터는 유지합니다. 보존된 주소가 이전 교육청 주소일 수 있으므로 새 학교에 맞는지 확인해 주세요.`))return;await state.selected({searchId:search.searchId,officeCode:candidate.school.officeCode,schoolCode:candidate.school.schoolCode,expectedRevision:state.data.document.revision});if(mounted.current){setSearch(null);setNotice('학교 프로필을 저장했습니다. 기존 주소·초안·업무 데이터는 유지했습니다.');}})}>학교 선택 · {candidate.school.schoolName}</button></li>)}</ul>}
 </section>;
}
export function SchoolLauncherProfile({onConfigure,onApplied,onBusyChange,blocked=false,revision}:{onConfigure:()=>void;onApplied?:(load:AdminLoad)=>void;onBusyChange?:(busy:boolean)=>void;blocked?:boolean;revision?:number}){
 const state=useContext(Context);if(!state)return null;const school=state.data?.document.school;
 return <section className="school-profile school-launcher-profile" aria-label="행정 런처 학교 프로필"><h2>공통 학교</h2>{school?<><strong>{school.schoolName}</strong><p>{school.officeName} · {school.officeCode} / {school.schoolCode}</p><p>학교 적용 시 공식 확인된 기본값으로 빈 주소만 채웁니다. 기존 주소는 이전 교육청 주소일 수 있으므로 아래에서 확인하세요.</p></>:<p>학교를 아직 선택하지 않았습니다. 기존 등록 주소는 계속 사용할 수 있습니다.</p>}{state.error&&<p role="alert">{state.error}</p>}
 <SchoolSystemAddresses school={school??null} revision={revision} onApplied={onApplied} onBusyChange={onBusyChange} blocked={blocked||!!state.data?.recovered||state.loading} onConfigure={onConfigure}/>
 <button type="button" onClick={onConfigure}>현재 환경 주소 설정</button><details><summary>학교 선택·변경</summary><SchoolProfileSettings showAddresses={false}/></details></section>;
}
