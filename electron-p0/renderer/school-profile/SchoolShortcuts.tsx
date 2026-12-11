import {useEffect,useState} from 'react';
import {ExternalLink,Monitor} from 'lucide-react';
import {SCHOOL_SYSTEMS,type SchoolSystem,type ShortcutBridge,type ShortcutState} from '../../school-launcher';
import type {ShortcutVisibility} from '../../admin-protocol';
import './school-shortcuts.css';

export const shortcutSystems=Object.keys(SCHOOL_SYSTEMS) as SchoolSystem[];
export function ShortcutToggles({value,onChange,disabled}:{value:ShortcutVisibility;onChange:(next:ShortcutVisibility)=>void;disabled?:boolean}){
 return <fieldset className="school-shortcut-flags" disabled={disabled}><legend>업무 시스템 바로가기</legend>
  {shortcutSystems.map(system=><label key={system}>{SCHOOL_SYSTEMS[system]}
   <input type="checkbox" role="switch" checked={value[system]} onChange={e=>onChange({...value,[system]:e.target.checked})}/>
  </label>)}
 </fieldset>;
}

export function PaletteSchoolShortcuts({api}:{api:ShortcutBridge}){
 const [view,setView]=useState<ShortcutState>(),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{let live=true;void api.load().then(result=>{
  if(!live)return;
  if(result.ok)setView(result.data);else setNotice(result.error.message);
 }).catch(()=>{if(live)setNotice('바로가기를 불러오지 못했습니다.');});return()=>{live=false;};},[api]);
 if(!view)return notice?<p role="alert">{notice}</p>:null;
 const visible=shortcutSystems.filter(system=>view.visibility[system]);
 if(!view.schoolName&&!visible.some(system=>view.available[system]))return null;
 return <section className="school-shortcuts-palette" aria-label="학교 업무 시스템">
  <h3><Monitor size={18} aria-hidden="true"/> 학교 업무 시스템</h3>
  {view.schoolName&&<p>{view.schoolName}</p>}
  <div className="school-shortcut-modes" aria-label="접속 환경">{(['school','evpn'] as const).map(mode=>
   <button key={mode} type="button" aria-pressed={mode===view.environment} disabled={busy||view.readonly||!api.environment} onClick={async()=>{
    if(mode===view.environment||!api.environment)return;
    setBusy(true);setNotice('');
    try{const result=await api.environment(mode,view.revision);if(!result.ok)throw Error(result.error.message);setView(result.data);}
    catch(e){setNotice(e instanceof Error?e.message:'접속 환경을 바꾸지 못했습니다.');const latest=await api.load().catch(()=>null);if(latest?.ok)setView(latest.data);}
    finally{setBusy(false);}
   }}>{mode==='school'?'학교에서':'외부 · eVPN'}</button>
  )}</div>
  <div className="school-shortcut-links">{visible.map(system=>
   <button key={system} type="button" disabled={busy||view.readonly||!api.open||!view.available[system]} onClick={async()=>{
    if(!api.open)return;setBusy(true);setNotice('');
    try{const result=await api.open(system,view.revision);if(!result.ok)throw Error(result.error.message);
     setNotice(result.data.status==='launched'?'기본 브라우저를 열었습니다.':result.data.status==='canceled'?'열기를 취소했습니다.':'주소 설정과 기관 안내를 확인하세요.');}
    catch(e){setNotice(e instanceof Error?e.message:'공식 사이트를 열지 못했습니다.');const latest=await api.load().catch(()=>null);if(latest?.ok)setView(latest.data);}
    finally{setBusy(false);}
   }}>{SCHOOL_SYSTEMS[system]} {view.available[system]?<ExternalLink size={15} aria-hidden="true"/>:<small>주소 미등록</small>}</button>
  )}</div>
  <p>공식 시스템에서 직접 로그인합니다.</p>{notice&&<p role="status">{notice}</p>}
 </section>;
}
