import {useRendererExitGuard} from '../../../src/components/workspace/RendererExitGuard';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {Sudari} from './sudari/Sudari';
import './task-calendar.css';
import {LocalTasksPanel,type LocalTaskRequest} from '../local-tasks/LocalTasksPanel';
import {GOOGLE_CALENDAR_ENABLED} from '../../calendar-release';
import {BogunonCalendarRuntime} from '../bogunon-calendar/BogunonCalendarRuntime';
import {ClockWidget} from '../../../src/widgets/ClockWidget';
import {TodaySummaryWidget} from '../../../src/widgets/TodaySummaryWidget';
import {TodayTasksWidget} from '../../../src/widgets/TodayTasksWidget';
import {CalendarWidget} from '../../../src/widgets/CalendarWidget';
import {isModernRoseStarter,projectModernRoseStarter,modernRoseGridMetrics,modernRoseGridWidth,modernRoseLauncherPosition} from './modern-rose-layout';
import type {CSSProperties} from 'react';
import {AlignStartVertical,Check,MonitorUp,Plus,Undo2,X} from 'lucide-react';
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {DesktopWidgetLayout} from '../../../src/components/dashboard/DesktopWidgetLayout';
import {WidgetSettingsPanel,type WidgetSettingsDraft} from '../../../src/components/dashboard/WidgetSettingsPanel';
import {DesktopPanelProvider} from '../../../src/components/desktop/DesktopPanelContext';
import {WidgetSessionProvider} from '../../../src/dashboard/WidgetSessionContext';
import {createDefaultDashboardLayout} from '../../../src/dashboard/layouts';
import {parseDashboardLayoutValue} from '../../../src/dashboard/storage';
import {mergeRenderedGridLayout,resolveDeskGeometry} from '../../../src/dashboard/deskGeometry';
import {widgetDefinitions as sharedWidgetDefinitions,widgetRegistry} from '../../../src/dashboard/widgetRegistry';
import {GoogleCalendarRuntime} from '../google-calendar/GoogleCalendarRuntime';
import {LocalCalendarPanel} from '../local-calendar/LocalCalendarPanel';
import {WorkConfirmationProvider} from '../WorkConfirmation';
import {LocalCalendarProvider} from '../local-calendar/LocalCalendarProvider';
import {LocalWorkspaceProvider} from '../adapters/workspace';
import {MemoWidget,PersistentMemoProvider} from '../adapters/PersistentMemo';
import {LocalTaskComposer} from '../local-tasks/LocalTaskComposer';
import {QuickMemoSurface} from '../QuickMemoSurface';
import {AppDock} from '../../../src/dock/AppDock';
import {createDefaultDockLayout,parseDockLayoutValue} from '../../../src/dock/storage';
import {onlineHealthRoomDock} from '../online-health-room-dock';
import {CompactSchoolLauncher} from '../school-profile/CompactSchoolLauncher';
import type {LauncherPosition} from '../../school-launcher-position';
import type {DashboardLayout,WidgetLayout,WidgetType} from '../../../src/dashboard/types';
import type {DockLayout} from '../../../src/dock/types';
import type {PaletteSurface} from '../../palette-protocol';
import {withPaletteGrid,positionPaletteWidgetMenu,resizePaletteWidget,starterGridMetrics,visibleStarterLayout,fitPaletteWidgets,projectStarterWidgets} from './palette-ux-layout';

const widgetDefinitions=[...sharedWidgetDefinitions,widgetRegistry['school-systems']];
const fitWidgets=fitPaletteWidgets;
const arrangeWidgets=(widgets:readonly WidgetLayout[],maxRows:number):readonly WidgetLayout[]=>{
 let x=0,y=0,row=0;
 const arranged=widgets.map(widget=>{
  if(!widget.visible||widget.type==='school-systems')return widget;
  if(x+widget.w>12){x=0;y+=row;row=0;}
  const next={...widget,x,y};
  x+=widget.w;row=Math.max(row,widget.h);
  return next;
 });
 return y+row<=maxRows?arranged:widgets;
};
const withOwnership=(layout:DashboardLayout,ownedWidgetIds:readonly string[]):DashboardLayout=>{const owned=new Set(ownedWidgetIds);return{...layout,widgets:layout.widgets.map(widget=>({...widget,visible:owned.has(widget.id)&&widget.visible}))};};
const cardSettingsWidgetTypes=new Set<WidgetType>(['quick-memo','upcoming-schedule','weekly-schedule','quick-launcher','dday','today-tasks']);

export function PaletteApp(){
 const {notice:exitNotice,dismiss:dismissExitNotice}=useRendererExitGuard(window.electronWorkExit);
 const interactive=useRef(false),settingsTrigger=useRef<HTMLButtonElement|null>(null),menuRef=useRef<HTMLElement|null>(null),controlsRef=useRef<HTMLDivElement|null>(null);
 const [layout,setLayout]=useState<DashboardLayout|null>(null),[dock,setDock]=useState<DockLayout|null>(null),[surface,setSurface]=useState<PaletteSurface|null>(null),[error,setError]=useState(false),[editing,setEditing]=useState(false),[settingsActive,setSettingsActive]=useState(false),[saving,setSaving]=useState(false),[libraryOpen,setLibraryOpen]=useState(false),[toolboxOpen,setToolboxOpen]=useState(false),[selected,setSelected]=useState<string|null>(null),[settingsWidgetId,setSettingsWidgetId]=useState<string|null>(null);
 // Handoff controls visibility; each tool retains its own dirty-work exit guard.
 useUpdateWorkGuard('바탕화면 편집',editing||saving);
 const [sudariControls,setSudariControls]=useState<HTMLDivElement|null>(null);
 const [onlineHealthRoom,setOnlineHealthRoom]=useState<import('../../online-health-room-protocol.js').OnlineHealthRoomSettings>({enabled:false,url:''});
 const [viewport,setViewport]=useState(()=>({width:window.innerWidth,height:window.innerHeight}));
 useEffect(()=>{const resize=()=>setViewport({width:window.innerWidth,height:window.innerHeight});window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);},[]);
 const [calendar,setCalendar]=useState<{date?:string;eventKey?:string;compact?:boolean;settings?:boolean;anchor?:DOMRect}|null>(null);
 const [taskDetail,setTaskDetail]=useState<LocalTaskRequest|null>(null);
 const [taskComposer,setTaskComposer]=useState<{key:string;date?:string;title?:string}|null>(null);
 const taskGuard=useRef<(()=>Promise<boolean>)|null>(null);
 const calendarGuard=useRef<(()=>Promise<boolean>)|null>(null);
 const navigatingCalendar=useRef(false);
 const openCalendar=async(next:NonNullable<typeof calendar>)=>{
  if(navigatingCalendar.current)return;
  navigatingCalendar.current=true;
  try{if(taskGuard.current&&!await taskGuard.current())return;if(!calendarGuard.current||await calendarGuard.current()){setTaskComposer(null);setCalendar(next);}}
  finally{navigatingCalendar.current=false;}
 };
 const [primaryWorkFolderName,setPrimaryWorkFolderName]=useState<string>();
 const [linkNotice,setLinkNotice]=useState<string|null>(null);
 const [memoOpen,setMemoOpen]=useState(false);
 const [editTop,setEditTop]=useState(0);
 const [menuPosition,setMenuPosition]=useState<Readonly<{left:number;top:number}>|null>(null);
 const load=useCallback(async()=>{const [settings,readSurface,online]=await Promise.all([window.electronPalette.readSettings(),window.electronPalette.readSurface(),window.electronPalette.readOnlineHealthRoom()]);const fallback=settings?parseDashboardLayoutValue(settings.dashboard):createDefaultDashboardLayout(),stored=parseDashboardLayoutValue(readSurface.layout),nextDock=settings?parseDockLayoutValue(settings.dock):createDefaultDockLayout();if(!fallback||!nextDock)throw new Error('Desktop Palette settings unavailable');const nextSurface=readSurface.dockVisible&&readSurface.ownedWidgetIds.length===0&&!stored?await window.electronPalette.writeLayout(fallback):readSurface;setPrimaryWorkFolderName(readSurface.primaryWorkFolderName);setSurface(nextSurface);setLayout(withOwnership(parseDashboardLayoutValue(nextSurface.layout)??fallback,nextSurface.ownedWidgetIds));setDock(nextDock);setOnlineHealthRoom(online);},[]);
 useEffect(()=>{let active=true;void load().catch(()=>{if(active)setError(true);});const dispose=window.electronPalette.onSurfaceChanged(()=>{if(active)void load().catch(()=>setError(true));});return()=>{active=false;dispose();};},[load]);
 useEffect(()=>window.electronPalette.onSettingsActive(setSettingsActive),[]);
 useEffect(()=>{if(!layout||!dock||!surface||error)return;let active=true;const publish=async()=>{const dialog=[...document.querySelectorAll<HTMLElement>('.rose-overlay .rose-dialog')].at(-1);const widgets=[...document.querySelectorAll<HTMLElement>('[data-widget-type],[data-palette-interactive]')];const targets=dialog?dialog.closest('.is-nonmodal')?[...widgets,dialog]:[dialog]:widgets;const regions=settingsActive?[]:targets.map(element=>{const {x,y,width,height}=element.getBoundingClientRect();return{x,y,width,height};}).filter(region=>region.width>0&&region.height>0);try{await window.electronPalette.setHitRegions(regions);if(active){await document.fonts.ready;await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));if(active)await window.electronPalette.ready();}}catch{if(active)setError(true);}};const resize=new ResizeObserver(()=>void publish()),mutation=new MutationObserver(()=>void publish());resize.observe(document.documentElement);mutation.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['style']});void publish();return()=>{active=false;resize.disconnect();mutation.disconnect();};},[layout,dock,surface,error,editing,libraryOpen,settingsActive,calendar]);
 useEffect(()=>{const set=(value:boolean)=>{if(interactive.current===value)return;interactive.current=value;void window.electronPalette.setInteractive(value);};const move=(event:MouseEvent)=>set(event.target instanceof Element&&event.target.closest('[data-widget-type],[data-palette-interactive],.rose-overlay .rose-dialog')!==null);const focus=()=>set(document.activeElement instanceof Element&&document.activeElement.closest('[data-widget-type],[data-palette-interactive],.rose-overlay .rose-dialog')!==null);document.addEventListener('mousemove',move);document.addEventListener('focusin',focus);document.addEventListener('focusout',focus);return()=>{document.removeEventListener('mousemove',move);document.removeEventListener('focusin',focus);document.removeEventListener('focusout',focus);void window.electronPalette.setInteractive(false);};},[]);
 useLayoutEffect(()=>{
  const controls=controlsRef.current;
  if(!editing||settingsActive||!controls){setEditTop(0);return;}
  let frame:number|null=null;
  const measure=()=>{
   frame=null;
   setEditTop(Math.ceil(controls.getBoundingClientRect().bottom)+8);
  };
  const schedule=()=>{if(frame===null)frame=requestAnimationFrame(measure);};
  measure();
  const observer=new ResizeObserver(schedule);
  observer.observe(controls,{box:'border-box'});
  window.addEventListener('resize',schedule);
  return()=>{observer.disconnect();window.removeEventListener('resize',schedule);if(frame!==null)cancelAnimationFrame(frame);};
 },[editing,settingsActive]);
 useLayoutEffect(()=>{
  if(!selected||!editing||settingsActive)return;
  const card=[...document.querySelectorAll<HTMLElement>('[data-widget-id]')].find(element=>element.dataset.widgetId===selected);
  const menu=menuRef.current;
  if(!card||!menu)return;
  let frame:number|null=null;
  const measure=()=>{
   frame=null;
   const rect=card.getBoundingClientRect();
   const next=positionPaletteWidgetMenu(rect,{width:menu.offsetWidth,height:menu.offsetHeight},{width:window.innerWidth,height:window.innerHeight});
   setMenuPosition(previous=>previous?.left===next.left&&previous.top===next.top?previous:next);
  };
  const schedule=()=>{if(frame===null)frame=requestAnimationFrame(measure);};
  const transition=(event:TransitionEvent)=>{if(event.target===card)schedule();};
  measure();
  // RGL can commit a new transform after the parent layout effect. Observe
  // only the selected card's style, and never observe our own menu writes.
  const transform=new MutationObserver(schedule);
  transform.observe(card,{attributes:true,attributeFilter:['style']});
  const size=new ResizeObserver(schedule);
  size.observe(card,{box:'border-box'});
  size.observe(menu,{box:'border-box'});
  card.addEventListener('transitionend',transition);
  card.addEventListener('transitioncancel',transition);
  window.addEventListener('resize',schedule);
  return()=>{
   transform.disconnect();size.disconnect();
   card.removeEventListener('transitionend',transition);
   card.removeEventListener('transitioncancel',transition);
   window.removeEventListener('resize',schedule);
   if(frame!==null)cancelAnimationFrame(frame);
  };
 },[selected,editing,settingsActive,layout,surface,editTop]);
 if(error)return <main className="palette-status" role="alert" data-palette-interactive>Desktop Palette를 열지 못했습니다.<button type="button" onClick={()=>window.location.reload()}>다시 시도</button><button type="button" onClick={()=>void window.electronSudari?.action('quit')}>완전 종료</button></main>;
 if(!layout||!dock||!surface)return <main className="palette-status" role="status">위젯을 불러오는 중…</main>;
 const modernGrid=layout.gridProfile==='modern-rose-c',modernStarter=isModernRoseStarter(layout);
 const starter=!modernGrid&&visibleStarterLayout(layout.widgets);
 const compactStarter=starter&&(viewport.width<1100||viewport.height<840);
 const schoolWidget=layout.widgets.find(widget=>widget.type==='school-systems'&&widget.visible);
 const maxRows=Math.max(modernGrid?11:10,Math.floor((viewport.height-(surface.dockVisible?184:96))/52));
 const projected=(modernStarter?projectModernRoseStarter(layout):starter?projectStarterWidgets(layout.widgets,viewport.width,viewport.height):fitWidgets(resolveDeskGeometry(layout,window.innerWidth).widgets,maxRows)).filter(widget=>widget.type!=='school-systems');
 const visible=projected.filter(widget=>widget.visible),rows=visible.reduce((max,widget)=>Math.max(max,widget.y+widget.h),1);
 const reservedTop=editing&&!settingsActive?editTop:0;
 const roseMetrics=modernRoseGridMetrics(viewport.height,surface.dockVisible,rows,reservedTop);
 const metrics=modernGrid?roseMetrics:starterGridMetrics(viewport.height,surface.dockVisible,rows,Math.max(0,reservedTop-58));
 const gridStyle={
  '--palette-edit-top':reservedTop+'px',
  ...(modernGrid?{'--mrc-grid-width':modernRoseGridWidth(viewport.width)+'px','--mrc-grid-top':roseMetrics.top+'px'}:{}),
 } as CSSProperties;
 const open=async()=>window.electronPalette.openWorkspace();
 const persist=async(next:DashboardLayout)=>{setSaving(true);try{const updated=await window.electronPalette.writeLayout(next);setSurface(updated);setLayout(next);}catch{setError(true);}finally{setSaving(false);}};
 const updateLayout=(rendered:Parameters<typeof mergeRenderedGridLayout>[2])=>{if(!editing||settingsActive)return;void persist(mergeRenderedGridLayout(layout,projected,rendered));};
 const saveLauncherPosition=async(position:LauncherPosition)=>{
  if(!schoolWidget||editing||settingsActive||saving)throw Error('지금은 위치를 저장할 수 없습니다.');
  const next={...layout,widgets:layout.widgets.map(widget=>widget.id===schoolWidget.id?{...widget,settings:{launcherPosition:position}}:widget)};
  setSaving(true);
  try{const updated=await window.electronPalette.writeLayout(next);setSurface(updated);setLayout(withOwnership(parseDashboardLayoutValue(updated.layout)??next,updated.ownedWidgetIds));}
  finally{setSaving(false);}
 };
 const resizeSelected=(w:number,h:number)=>{if(!selected)return;const base={...layout,widgets:projected};const next=resizePaletteWidget(base,selected,{w,h},Math.max(maxRows,rows),true);if(next===base){setLinkNotice('화면 경계나 다른 위젯과 겹칩니다. 위치를 옮기거나 크기를 줄여 주세요.');return;}void persist(withPaletteGrid(layout,next.widgets));};
 const selectedWidget=projected.find(widget=>widget.id===selected);
 const runAction=async(id:import('../../../src/desktop/types').DesktopActionId)=>{
  const bridge=window.electronPalette;
  setLinkNotice(null);
  try{
   if(taskComposer&&id!=='home'){setLinkNotice('할 일을 저장하거나 취소한 뒤 다른 기능을 열어 주세요.');return;}
   switch(id){
    case 'home':
     if(taskGuard.current&&!await taskGuard.current())return;
     if(calendarGuard.current&&!await calendarGuard.current())return;
     setTaskComposer(null);setCalendar(null);setToolboxOpen(false);setMemoOpen(false);await open();return;
    case 'bogunon':
     if(!await bridge.openBogunon())setLinkNotice('BOGUNON 연결 설정을 확인해 주세요.');
     return;
    case 'work-folder': {
     const result=await bridge.openWorkFolder();
     if(result==='unconfigured')setLinkNotice('등록된 업무 폴더가 없습니다. 업무 폴더를 먼저 등록해 주세요.');
     if(result==='unavailable')setLinkNotice('업무 폴더를 열 수 없습니다. 폴더 위치를 확인하고 다시 등록해 주세요.');
     return;
    }
    case 'quick-memo':setMemoOpen(true);return;
    case 'settings':await bridge.openSettings();return;
    case 'online-health-room': {
     const result=await bridge.openOnlineHealthRoom();
     if(result==='needs-configuration')await bridge.openSettings('onlineHealthRoom');
     if(result==='disabled')setLinkNotice('설정에서 온라인 보건실 사용을 켜 주세요.');
     return;
    }
    case 'toolbox':setToolboxOpen(value=>!value);return;
    case 'official-document':case 'purchase-helper':case 'record-helper':case 'newsletter':
     setToolboxOpen(false);await bridge.openTool(id);return;
    default:setLinkNotice('이 기능은 Desktop Palette의 빠른 실행에서 지원하지 않습니다.');
   }
  }catch{setLinkNotice('기능을 열지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.');}
 };
 const edit=async()=>{await window.electronPalette.beginEdit();setEditing(true);setSelected(null);};
 const finish=async(commit:boolean)=>{setSaving(true);try{const updated=await window.electronPalette.finishEdit(commit);setEditing(false);setLibraryOpen(false);setSettingsWidgetId(null);setSelected(null);setSurface(updated);await load();}catch{setError(true);}finally{setSaving(false);}};
 const action=async(input:Parameters<typeof window.electronPalette.updateWidget>[0])=>{setSaving(true);try{const updated=await window.electronPalette.updateWidget(input);setSurface(updated);await load();}catch{setError(true);}finally{setSaving(false);}};
 const applyStarter=async()=>{
  setSaving(true);
  try{await window.electronPalette.applyStarter();await load();setSelected(null);}
  catch{setLinkNotice('기본 배치를 적용하지 못했습니다. 위젯 목록을 확인해 주세요.');}
  finally{setSaving(false);}
 };
 const openTasks=async()=>{try{await window.electronPalette.openTool('local-tasks');}
  catch{setLinkNotice('할 일 화면을 열지 못했습니다.');}};
 const composeTask=async(date?:string,title?:string)=>{if(calendarGuard.current&&!await calendarGuard.current())return;setCalendar(null);setMemoOpen(false);setTaskComposer(current=>current??{key:crypto.randomUUID(),date,title});};
 const ownerOf=(widgetId:string)=>surface.profiles.find(profile=>profile.ownedWidgetIds.includes(widgetId));
 const settingsWidget=settingsWidgetId===null?undefined:layout.widgets.find(widget=>widget.id===settingsWidgetId);
 const closeWidgetSettings=()=>{setSettingsWidgetId(null);requestAnimationFrame(()=>{if(settingsTrigger.current?.isConnected)settingsTrigger.current.focus();else document.querySelector<HTMLButtonElement>('.palette-edit-controls button')?.focus();});};
 const saveWidgetSettings=async(draft:WidgetSettingsDraft)=>{if(!settingsWidget)throw new Error('설정할 위젯을 찾지 못했습니다.');const owner=ownerOf(settingsWidget.id);let updated=surface;if(owner?.profileKey!==draft.targetProfileKey)updated=await window.electronPalette.updateWidget({action:owner?'move':'claim',widgetId:settingsWidget.id,targetProfileKey:draft.targetProfileKey});if(draft.visible!==settingsWidget.visible)updated=await window.electronPalette.updateWidget({action:draft.visible?'show':'hide',widgetId:settingsWidget.id});setSurface(updated);await load();};
 return <WidgetSessionProvider><GoogleCalendarRuntime><BogunonCalendarRuntime><WorkConfirmationProvider><LocalCalendarProvider><LocalWorkspaceProvider><PersistentMemoProvider><DesktopPanelProvider captureOfficial={editing||settingsActive?undefined:async files=>{try{const bytes=await Promise.all(files.map(async f=>new Uint8Array(await f.arrayBuffer())));const r=await window.electronPalette.captureOfficial(bytes);if(!r.ok)setLinkNotice(r.message??'공문 이미지를 가져오지 못했습니다.');}catch{setLinkNotice('공문 이미지를 가져오지 못했습니다. 기존 입력은 유지됩니다.');}}} notify={setLinkNotice} openInbox={openTasks} openQuickAddTask={(date,title)=>void composeTask(date,title)} openBogunonTask={async(id,date)=>setTaskDetail({key:crypto.randomUUID(),id,date:date??undefined})} openQuickAddEventForDate={date=>void openCalendar({date,compact:true})}
   openCalendarDay={(date,anchor)=>void openCalendar({date,anchor,compact:true})}
   openCalendarEvent={(date,eventKey,anchor)=>void openCalendar({date,eventKey,anchor,compact:true})}
   openCalendarSettings={GOOGLE_CALENDAR_ENABLED?anchor=>void openCalendar({anchor,settings:true,compact:true}):undefined} openQuickAddFromMemo={title=>void composeTask(undefined,title)} openQuickMemoUrl={open} runDesktopAction={runAction} primaryWorkFolderName={primaryWorkFolderName} workFolderFavorites={[]} openWorkFolderFavorite={open}>
  <main inert={settingsActive} style={gridStyle} className={`desktop-palette workspace-shell modern-rose-workspace ${layout.appearance.cardStyle==='flat'?'mrc-flat ':''}${layout.appearance.cornerStyle==='compact'?'mrc-compact-corners ':''}${modernGrid?'modern-rose-grid ':''}${starter?'palette-starter ':''}${compactStarter?'palette-starter-compact ':''}${editing&&!settingsActive?'is-edit-mode':'is-view-mode'}`} aria-label="BOGUNON DESK 바탕화면 위젯"><DesktopWidgetLayout bounded maxRows={Math.max(maxRows,rows)} widgets={projected} width={modernGrid?modernRoseGridWidth(viewport.width):starter?Math.max(1,viewport.width-32):Math.max(320,viewport.width)} compact={false} editing={editing&&!settingsActive} selectedId={settingsActive?null:selected} metrics={metrics} onLayoutChange={updateLayout} onHide={id=>void action({action:'hide',widgetId:id})} onOpenSettings={(id,trigger)=>{settingsTrigger.current=trigger;setSelected(null);setSettingsWidgetId(id);}} onSelect={setSelected} settingsEnabled={widget=>cardSettingsWidgetTypes.has(widget.type)} settingsWidgetId={settingsActive?null:settingsWidgetId} renderContent={widget=>widget.type==='clock'?<ClockWidget modern/>:widget.type==='today-summary'?<TodaySummaryWidget modern/>:widget.type==='monthly-calendar'?<CalendarWidget modern/>:widget.type==='today-tasks'?<TodayTasksWidget modern/>:undefined}/>{visible.length===0&&!schoolWidget&&!settingsActive&&<div className="palette-empty" data-palette-interactive><strong>이 모니터는 비어 있습니다.</strong><span>편집 모드에서 필요한 위젯을 추가하세요.</span><button type="button" onClick={()=>void edit()}>위젯 선택</button></div>}
  {schoolWidget&&window.electronSchoolShortcuts&&<CompactSchoolLauncher key={surface.profileKey} api={window.electronSchoolShortcuts} position={modernRoseLauncherPosition(layout,viewport,surface.dockVisible,projected)} viewport={viewport} disabled={editing||settingsActive||saving} onPositionChange={saveLauncherPosition} onConfigure={()=>window.electronPalette.openSettings('school')}/>}
  {!settingsActive&&<div ref={controlsRef} className="palette-edit-controls" data-palette-interactive>{!editing?<><button type="button" onClick={()=>void edit()}>위젯 편집</button>{surface.dockVisible&&<div ref={setSudariControls}/>}</>:<><button type="button" onClick={()=>setLibraryOpen(true)}><Plus size={15}/>위젯 추가</button><button type="button" disabled={saving} title="다른 모니터의 기본 위젯도 이 화면으로 옮깁니다. 취소하면 이전 배치로 돌아갑니다." onClick={()=>void applyStarter()}>기본 업무 배치</button><button type="button" onClick={()=>void persist(withPaletteGrid(layout,arrangeWidgets(projected,maxRows)))}><AlignStartVertical size={15}/>배치 정리</button>{!surface.dockVisible&&<button type="button" onClick={()=>void window.electronPalette.setDockMonitor()}><MonitorUp size={15}/>Dock 이 화면으로</button>}<button type="button" onClick={()=>void finish(false)}><Undo2 size={15}/>취소</button><button type="button" onClick={()=>void finish(true)}><Check size={15}/>완료</button></>}{saving&&<span role="status">저장 중…</span>}</div>}
  {!settingsActive&&editing&&selected&&<aside ref={menuRef} className="palette-widget-menu" style={menuPosition??undefined} data-palette-interactive aria-label="선택한 위젯 메뉴"><strong>{widgetDefinitions.find(item=>`widget-${item.type}`===selected)?.title??'선택한 위젯'}</strong>{selectedWidget&&<><span>크기 조절</span><div className="palette-widget-size-controls"><button type="button" onClick={()=>resizeSelected(selectedWidget.w-1,selectedWidget.h)}>너비 −</button><button type="button" onClick={()=>resizeSelected(selectedWidget.w+1,selectedWidget.h)}>너비 +</button><button type="button" onClick={()=>resizeSelected(selectedWidget.w,selectedWidget.h-1)}>높이 −</button><button type="button" onClick={()=>resizeSelected(selectedWidget.w,selectedWidget.h+1)}>높이 +</button></div>{selectedWidget.type==='monthly-calendar'&&<button type="button" onClick={()=>resizeSelected(4,5)}>컴팩트 크기</button>}</>}<button type="button" onClick={()=>void action({action:'hide',widgetId:selected})}>이 모니터에서 숨기기</button><button type="button" onClick={()=>void persist({...layout,widgets:fitWidgets(layout.widgets,maxRows)})}>화면 안으로 가져오기</button>{surface.profiles.filter(profile=>profile.connected&&profile.profileKey!==surface.profileKey).map(profile=><button key={profile.profileKey} type="button" onClick={()=>void action({action:'move',widgetId:selected,targetProfileKey:profile.profileKey})}>{profile.label}로 이동</button>)}</aside>}
  {!settingsActive&&libraryOpen&&<section className="palette-widget-library" data-palette-interactive role="dialog" aria-modal="false" aria-label="현재 모니터 위젯 선택"><header><div><strong>이 모니터에 위젯 추가</strong><span>위젯은 한 모니터에만 배치됩니다.</span></div><button type="button" aria-label="위젯 목록 닫기" onClick={()=>setLibraryOpen(false)}><X size={16}/></button></header><div>{widgetDefinitions.map(definition=>{const id=`widget-${definition.type}`,owner=ownerOf(id),here=owner?.profileKey===surface.profileKey,visibleHere=layout.widgets.find(widget=>widget.id===id)?.visible===true;return <article key={id}><definition.icon size={18}/><div><strong>{definition.title}</strong><span>{here?(visibleHere?'이 모니터에 표시 중':'이 모니터에서 숨김'):owner?`${owner.label}에 배치됨`:'배치되지 않음'}</span></div>{here?<button type="button" disabled={visibleHere} onClick={()=>void action({action:'show',widgetId:id})}>{visibleHere?'사용 중':'다시 표시'}</button>:<button type="button" onClick={()=>void action({action:owner?'move':'claim',widgetId:id,targetProfileKey:surface.profileKey})}>{owner?'이동':'추가'}</button>}</article>;})}</div></section>}
  {!settingsActive&&settingsWidget&&<WidgetSettingsPanel widget={settingsWidget} monitorLabel={surface.profiles.find(profile=>profile.profileKey===surface.profileKey)?.label??'현재 모니터'} monitorOptions={surface.profiles} ownerProfileKey={ownerOf(settingsWidget.id)?.profileKey??surface.profileKey} onCancel={closeWidgetSettings} onSave={saveWidgetSettings}/>}
  {!settingsActive&&toolboxOpen&&<section className="palette-toolbox" data-palette-interactive aria-label="업무 도구 선택"><header><strong>업무 도구</strong><button type="button" aria-label="업무 도구 닫기" onClick={()=>setToolboxOpen(false)}><X size={16}/></button></header><button type="button" onClick={()=>{setToolboxOpen(false);void window.electronPalette.openTool('school-health-room');}}>우리 보건실 열기</button><button type="button" onClick={()=>{setToolboxOpen(false);void openCalendar({});}}>일정 관리 열기</button>{([['official-document','공문작업실'],['purchase-helper','품의 도우미'],['record-helper','Record Helper'],['inventory-local','물품 관리'],['education-video','교육영상 Finder'],['newsletter','보건소식지 제작소']] as const).map(([id,title])=><button key={id} type="button" onClick={()=>{setToolboxOpen(false);void window.electronPalette.openTool(id);}}>{title} 열기</button>)}</section>}
  {!settingsActive&&(linkNotice||exitNotice)&&<div className="palette-link-notice" role="alert" data-palette-interactive>{linkNotice||exitNotice}<button type="button" aria-label="안내 닫기" onClick={()=>{setLinkNotice(null);dismissExitNotice();}}><X size={14}/></button></div>}
  {surface.dockVisible&&<Sudari controls={sudariControls} view={viewport} blocked={editing||settingsActive||!!calendar||!!taskDetail||!!taskComposer||memoOpen||toolboxOpen} openTasks={openTasks} openCalendar={()=>openCalendar({})} openDesk={()=>runAction('home')}/>}
  {surface.dockVisible&&!settingsActive&&<div className="palette-dock-region" data-palette-interactive><AppDock dockLayout={onlineHealthRoomDock(dock,onlineHealthRoom.enabled)} activeActionId="home" onAction={value=>void runAction(value)}/></div>}</main>
  {memoOpen&&!settingsActive&&<QuickMemoSurface onClose={()=>setMemoOpen(false)}><MemoWidget compact/></QuickMemoSurface>}
  {taskDetail&&<LocalTasksPanel desktop request={taskDetail} onClose={()=>setTaskDetail(null)}/>}
  {taskComposer&&<LocalTaskComposer key={taskComposer.key} date={taskComposer.date} title={taskComposer.title} desktop navigationGuard={taskGuard} onClose={()=>setTaskComposer(null)} onSaved={()=>setLinkNotice('할 일을 저장했습니다.')}/>}
  {calendar&&<LocalCalendarPanel key={JSON.stringify([calendar.date,calendar.eventKey,calendar.settings,calendar.compact])} date={calendar.date} initialEventKey={calendar.eventKey}
    palette navigationGuard={calendarGuard} compact={calendar.compact} initialSettings={calendar.settings} anchor={calendar.anchor} onClose={()=>setCalendar(null)}/>}
 </DesktopPanelProvider></PersistentMemoProvider></LocalWorkspaceProvider></LocalCalendarProvider></WorkConfirmationProvider></BogunonCalendarRuntime></GoogleCalendarRuntime></WidgetSessionProvider>;
}
