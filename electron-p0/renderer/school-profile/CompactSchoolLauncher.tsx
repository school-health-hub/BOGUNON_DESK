import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {School,ChevronDown,LayoutGrid,GraduationCap,Wallet} from 'lucide-react';
import {SCHOOL_SYSTEMS,type ShortcutBridge,type ShortcutState} from '../../school-launcher';
import {launcherGeometry,launcherPositionAt,type LauncherPosition} from '../../school-launcher-position';
import './compact-school-launcher.css';

type Props=Readonly<{api:ShortcutBridge;position?:LauncherPosition;viewport:Readonly<{width:number;height:number}>;disabled?:boolean;onConfigure:()=>Promise<void>;onPositionChange:(position:LauncherPosition)=>Promise<void>}>;
type Drag= {pointerId:number;startX:number;startY:number;origin:LauncherPosition;left:number;top:number;moved:boolean};
const systems=['portal','neis','edufine'] as const;
const icons={portal:LayoutGrid,neis:GraduationCap,edufine:Wallet};
const defaultPosition:LauncherPosition={x:0,y:0};
export function CompactSchoolLauncher({api,position=defaultPosition,viewport,disabled=false,onConfigure,onPositionChange}:Props){
 const root=useRef<HTMLDivElement>(null),toggle=useRef<HTMLButtonElement>(null),drag=useRef<Drag|null>(null),suppressClick=useRef(false),live=useRef(true),request=useRef(0);
 const [view,setView]=useState<ShortcutState>(),[expanded,setExpanded]=useState(false),[local,setLocal]=useState(position),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const popupId=useId();
 const popup=useRef<HTMLElement>(null);
 const [popupHeight,setPopupHeight]=useState(150);
 useLayoutEffect(()=>{
  if(!expanded||!popup.current)return;
  const measure=()=>{if(popup.current)setPopupHeight(Math.max(150,popup.current.getBoundingClientRect().height));};
  measure();if(typeof ResizeObserver==='undefined')return;
  const observer=new ResizeObserver(measure);observer.observe(popup.current);return()=>observer.disconnect();
 },[expanded,notice,viewport.width]);
 useEffect(()=>{live.current=true;return()=>{live.current=false;drag.current=null;request.current++;};},[]);
 useEffect(()=>{if(!drag.current)setLocal(position);},[position]);
 useEffect(()=>{if(disabled){drag.current=null;setLocal(position);setExpanded(false);}},[disabled,position]);
 useEffect(()=>{
  let active=true,ticket=0;
  const refresh=()=>{const current=++ticket;void api.load().then(result=>{if(!active||current!==ticket)return;if(result.ok)setView(previous=>previous&&previous.revision>result.data.revision?previous:result.data);else setNotice(result.error.message);}).catch(()=>{if(active)setNotice('바로가기를 불러오지 못했습니다.');});};
  refresh();const unsubscribe=api.onChange?.(refresh);return()=>{active=false;unsubscribe?.();};
 },[api]);
 useEffect(()=>{
  const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))setExpanded(false);};
  const blur=()=>{setExpanded(false);if(drag.current){setLocal(drag.current.origin);drag.current=null;suppressClick.current=true;}};
  const escape=(event:KeyboardEvent)=>{if(event.key!=='Escape')return;if(drag.current){setLocal(drag.current.origin);drag.current=null;suppressClick.current=true;event.preventDefault();event.stopPropagation();}else if(expanded){setExpanded(false);toggle.current?.focus();event.preventDefault();event.stopPropagation();}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);window.addEventListener('blur',blur);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);window.removeEventListener('blur',blur);};
 },[expanded]);
 const geometry=launcherGeometry(local,viewport,popupHeight);
 const open=async(system:typeof systems[number]|'settings')=>{
  if(!view||busy||disabled)return;
  const ticket=++request.current;setBusy(true);setNotice('');
  try{
   if(system==='settings'||!view.available[system]){await onConfigure();if(live.current&&ticket===request.current)setExpanded(false);return;}
   if(!api.open)throw Error('바로가기를 사용할 수 없습니다.');
   const result=await api.open(system,view.revision);
   if(!live.current||ticket!==request.current)return;
   if(!result.ok)throw Error(result.error.message);
   if(result.data.status==='launched')setExpanded(false);
   else setNotice(result.data.status==='canceled'?'열기를 취소했습니다.':'주소 설정을 확인해 주세요.');
  }catch(error){if(live.current&&ticket===request.current)setNotice(error instanceof Error?error.message:'사이트를 열지 못했습니다.');}
  finally{if(live.current&&ticket===request.current)setBusy(false);}
 };
 const changeEnvironment=async(mode:'school'|'evpn')=>{
  if(!view||!api.environment||busy||disabled||view.readonly||view.environment===mode)return;
  const ticket=++request.current;setBusy(true);setNotice('');
  try{const result=await api.environment(mode,view.revision);if(!live.current||ticket!==request.current)return;if(!result.ok)throw Error(result.error.message);setView(result.data);}
  catch(error){if(live.current&&ticket===request.current)setNotice(error instanceof Error?error.message:'접속 환경을 바꾸지 못했습니다.');}
  finally{if(live.current&&ticket===request.current)setBusy(false);}
 };
 const visibleSystems=systems.filter(system=>!view||view.visibility[system]);
 return <div ref={root} className="compact-school-launcher" data-palette-interactive style={{left:geometry.left,top:geometry.top}}>
  <button ref={toggle} type="button" className="compact-school-launcher__toggle" aria-label="학교 업무 시스템" aria-expanded={expanded} aria-controls={popupId} disabled={disabled||busy}
   title="클릭하여 열기 · 끌어서 위치 이동"
   onPointerDown={event=>{if(event.button!==0||disabled||busy)return;suppressClick.current=false;drag.current={pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,origin:local,left:geometry.left,top:geometry.top,moved:false};event.currentTarget.setPointerCapture?.(event.pointerId);}}
   onPointerMove={event=>{const current=drag.current;if(!current||current.pointerId!==event.pointerId)return;const dx=event.clientX-current.startX,dy=event.clientY-current.startY;if(!current.moved&&Math.hypot(dx,dy)<5)return;current.moved=true;setExpanded(false);setLocal(launcherPositionAt(current.left+dx,current.top+dy,viewport));}}
   onPointerUp={event=>{const current=drag.current;if(!current||current.pointerId!==event.pointerId)return;drag.current=null;event.currentTarget.releasePointerCapture?.(event.pointerId);if(!current.moved)return;suppressClick.current=true;const next=launcherPositionAt(current.left+event.clientX-current.startX,current.top+event.clientY-current.startY,viewport);setLocal(next);setBusy(true);void onPositionChange(next).catch(()=>{if(live.current){setLocal(current.origin);setNotice('위치를 저장하지 못했습니다. 다시 시도해 주세요.');}}).finally(()=>{if(live.current)setBusy(false);});}}
   onPointerCancel={()=>{if(drag.current)setLocal(drag.current.origin);drag.current=null;suppressClick.current=true;}}
   onClick={()=>{if(suppressClick.current){suppressClick.current=false;return;}setExpanded(value=>!value);setNotice('');}}>
   <School size={20} aria-hidden="true"/><span>학교 업무 시스템</span><ChevronDown size={16} className={expanded?'is-expanded':''} aria-hidden="true"/>
  </button>
  {expanded&&<section ref={popup} id={popupId} data-palette-interactive className="compact-school-launcher__popup" aria-label="학교 업무 시스템 바로가기" style={{left:geometry.popup.left-geometry.left,top:geometry.popup.top-geometry.top,width:geometry.popup.width,minHeight:150}}>
   {api.environment&&<div className="compact-school-launcher__modes" role="group" aria-label="접속 환경">{(['school','evpn'] as const).map(mode=><button type="button" key={mode} disabled={!view||busy||view.readonly} aria-pressed={view?.environment===mode} onClick={()=>void changeEnvironment(mode)}>{mode==='school'?'학교망':'외부 · eVPN'}</button>)}</div>}
   <div className="compact-school-launcher__links">{visibleSystems.map(system=>{const Icon=icons[system];return <button type="button" key={system} disabled={!view||busy||view.readonly} onClick={()=>void open(system)}><Icon size={26} aria-hidden="true"/><span>{SCHOOL_SYSTEMS[system]}</span>{view&&!view.available[system]&&<small>주소 설정</small>}</button>;})}</div>
   {view&&!visibleSystems.length&&<button type="button" disabled={busy||view.readonly} onClick={()=>void open('settings')}>표시할 업무 시스템 설정</button>}
   <p className="compact-school-launcher__hint">{view?.environment==='evpn'?'외부 · eVPN':'학교망'} · 기본 브라우저로 열기</p>
   {notice&&<p role="status">{notice}</p>}
  </section>}
  {!expanded&&notice&&<p className="compact-school-launcher__notice" role="status">{notice}</p>}
 </div>;
}
