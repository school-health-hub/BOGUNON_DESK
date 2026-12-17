import {useEffect,useState} from 'react';
import {ADMIN_SYSTEMS,adminAddresses,adminEnvironment,safeAdminLaunchUrl,type AdminDocument,type AdminEnvironment} from '../../admin-protocol';
import {shortcutSystems} from './SchoolShortcuts';

export function SchoolAddressEditor(){
 const api=window.electronWork.admin;
 const [open,setOpen]=useState(false),[document,setDocument]=useState<AdminDocument>(),[readonly,setReadonly]=useState(false);
 const [mode,setMode]=useState<AdminEnvironment>('school'),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{if(!open||!api)return;let live=true;setDocument(undefined);void api.load().then(result=>{
  if(!live)return;
  if(!result.ok){setNotice(result.error.message);return;}
  setDocument(result.data.document);setMode(adminEnvironment(result.data.document));setReadonly(result.data.recovered);setNotice('');
 }).catch(()=>{if(live)setNotice('주소 설정을 불러오지 못했습니다.');});return()=>{live=false;};},[open,api]);
 if(!api)return null;
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>학교 업무 시스템 주소 직접 설정</summary>
  <p>기관에서 확인한 HTTPS 주소만 등록하세요. eVPN 접속 페이지는 두 환경에서 공통입니다.</p>
  {readonly&&<p role="alert">복구된 주소 설정은 읽기 전용입니다.</p>}
  {open&&document&&<form key={document.revision+mode} onSubmit={async e=>{
   e.preventDefault();if(busy||readonly)return;
   const fields=new FormData(e.currentTarget);setBusy(true);setNotice('');
   try{
    const urls=Object.fromEntries(shortcutSystems.map(system=>{const raw=String(fields.get(system)??'').trim();return [system,raw?safeAdminLaunchUrl(raw):''];}));
    const addresses={portal:urls.portal,neis:urls.neis,edufine:urls.edufine};
    const next={...document,systems:mode==='school'?addresses:document.systems,
     launcher:{environment:adminEnvironment(document),evpn:mode==='evpn'?addresses:adminAddresses(document,'evpn'),entryUrl:urls.evpn}};
    const result=await api.save(next,document.revision);if(!result.ok)throw Error(result.error.message);
    setDocument(result.data.document);setNotice('현재 환경 주소를 저장했습니다.');
   }catch(error){setNotice(error instanceof Error?error.message:'주소를 저장하지 못했습니다.');}
   finally{setBusy(false);}
  }}>
   <label>편집할 환경<select value={mode} disabled={busy} onChange={e=>setMode(e.target.value as AdminEnvironment)}><option value="school">학교망</option><option value="evpn">외부 · eVPN</option></select></label>
   {shortcutSystems.map(system=><label key={system}>{system==='evpn'?'eVPN 접속 페이지':ADMIN_SYSTEMS[system]}
    <input name={system} type="url" maxLength={2048} disabled={busy||readonly}
     defaultValue={system==='evpn'?document.launcher?.entryUrl??'':adminAddresses(document,mode)[system]}/>
   </label>)}
   <button disabled={busy||readonly} type="submit">주소 저장</button>
  </form>}
  {notice&&<p role="status">{notice}</p>}
 </details>;
}
