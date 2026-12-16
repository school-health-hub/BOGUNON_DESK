// @vitest-environment jsdom
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import type {ReactNode} from 'react';
import type {DashboardLayout} from '../../src/dashboard/types';
import {createDefaultDashboardLayout} from '../../src/dashboard/layouts';
import {createDefaultDockLayout} from '../../src/dock/storage';
import {getPaletteStarterGeometry} from '../desktop-surface-protocol';
import {PaletteApp} from '../renderer/palette/PaletteApp';
import {reconcileDesktopProfiles} from '../main/desktop-surface-domain';
import {modernRoseLauncherPosition} from '../renderer/palette/modern-rose-layout';
import {launcherGeometry} from '../school-launcher-position';
import {emptyAdmin} from '../admin-protocol';
import {shortcutState} from '../school-launcher';
import {parseDashboardLayoutValue} from '../../src/dashboard/storage';

const providers=vi.hoisted(()=>({pass:({children}:{children:ReactNode})=>children}));
vi.mock('../renderer/google-calendar/GoogleCalendarRuntime',()=>({GoogleCalendarRuntime:providers.pass}));
vi.mock('../renderer/bogunon-calendar/BogunonCalendarRuntime',()=>({BogunonCalendarRuntime:providers.pass}));
vi.mock('../renderer/WorkConfirmation',()=>({WorkConfirmationProvider:providers.pass}));
vi.mock('../renderer/local-calendar/LocalCalendarProvider',()=>({LocalCalendarProvider:providers.pass}));
vi.mock('../renderer/adapters/workspace',()=>({LocalWorkspaceProvider:providers.pass}));
vi.mock('../renderer/adapters/PersistentMemo',()=>({PersistentMemoProvider:providers.pass,MemoWidget:()=>null}));
vi.mock('../../src/components/desktop/DesktopPanelContext',()=>({DesktopPanelProvider:providers.pass}));
vi.mock('../../src/dashboard/WidgetSessionContext',()=>({WidgetSessionProvider:providers.pass}));
vi.mock('../../src/dock/AppDock',()=>({AppDock:()=>null}));
vi.mock('../../src/components/dashboard/DesktopWidgetLayout',()=>({DesktopWidgetLayout:({onSelect}:{onSelect:(id:string)=>void})=><button type="button" onClick={()=>onSelect('widget-monthly-calendar')}>달력 선택</button>}));

afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('the actual Palette resize handler saves the independent launcher unchanged',async()=>{
 const base=createDefaultDashboardLayout();
 const school={x:.25,y:.6};
 const layout={...base,widgets:base.widgets.map(widget=>{
  if(widget.type==='school-systems')return {...widget,visible:true,settings:{launcherPosition:school}};
  const geometry=getPaletteStarterGeometry(widget.id);
  return geometry?{...widget,...geometry,visible:true}:{...widget,visible:false};
 })};
 const surface={profileKey:'qa',layout,ownedWidgetIds:layout.widgets.filter(widget=>widget.visible).map(widget=>widget.id),dockVisible:false,profiles:[{profileKey:'qa',label:'QA',connected:true,ownedWidgetIds:layout.widgets.filter(widget=>widget.visible).map(widget=>widget.id)}]};
 const writeLayout=vi.fn(async(next:DashboardLayout)=>({...surface,layout:next}));
 vi.stubGlobal('electronPalette',{readSettings:async()=>({version:1,dashboard:layout,dock:createDefaultDockLayout()}),readSurface:async()=>surface,readOnlineHealthRoom:async()=>({enabled:false,url:''}),onSurfaceChanged:()=>()=>{},onSettingsActive:()=>()=>{},setHitRegions:async()=>{},ready:async()=>{},setInteractive:async()=>{},beginEdit:async()=>{},writeLayout});
 vi.stubGlobal('ResizeObserver',class {observe(){}disconnect(){}});
 vi.stubGlobal('requestAnimationFrame',(callback:FrameRequestCallback)=>setTimeout(()=>callback(0),0));
 Object.defineProperty(document,'fonts',{configurable:true,value:{ready:Promise.resolve()}});
 render(<PaletteApp/>);
 fireEvent.click(await screen.findByRole('button',{name:'위젯 편집'}));
 await screen.findByRole('button',{name:'완료'});
 fireEvent.click(screen.getByRole('button',{name:'달력 선택'}));
 fireEvent.click(await screen.findByRole('button',{name:'너비 −'}));
 await waitFor(()=>expect(writeLayout).toHaveBeenCalledOnce());
 const saved=writeLayout.mock.calls[0]?.[0];
 expect(saved?.widgets).toHaveLength(layout.widgets.length);
 expect(saved?.widgets.find(widget=>widget.type==='school-systems')).toEqual(layout.widgets.find(widget=>widget.type==='school-systems'));
 expect(saved?.widgets.find(widget=>widget.type==='monthly-calendar')?.w).toBe(6);
});
it('the actual C Palette renders an unsaved launcher above its widget group without writing a layout',async()=>{
 const reconciled=reconcileDesktopProfiles({version:2,mode:'palette',profiles:{},dockProfileKey:null},[{id:1,label:'synthetic',primary:true,workArea:{x:0,y:0,width:1440,height:900},scaleFactor:1}],createDefaultDashboardLayout(),'2026-12-12T00:00:00.000Z');
 const connected=reconciled.displayProfiles.get(1)!,layout=parseDashboardLayoutValue(connected.layout)!;
 const surface={...connected,dockVisible:true,profiles:[{profileKey:connected.profileKey,label:'synthetic',connected:true,ownedWidgetIds:connected.ownedWidgetIds}]};
 const writeLayout=vi.fn();vi.stubGlobal('innerWidth',1440);vi.stubGlobal('innerHeight',900);
 vi.stubGlobal('electronPalette',{readSettings:async()=>({version:1,dashboard:layout,dock:createDefaultDockLayout()}),readSurface:async()=>surface,readOnlineHealthRoom:async()=>({enabled:false,url:''}),onSurfaceChanged:()=>()=>{},onSettingsActive:()=>()=>{},setHitRegions:async()=>{},ready:async()=>{},setInteractive:async()=>{},writeLayout});
 vi.stubGlobal('electronSchoolShortcuts',{load:async()=>({ok:true,data:shortcutState(null,emptyAdmin(),false)})});
 vi.stubGlobal('ResizeObserver',class {observe(){}disconnect(){}});
 vi.stubGlobal('requestAnimationFrame',(callback:FrameRequestCallback)=>setTimeout(()=>callback(0),0));
 Object.defineProperty(document,'fonts',{configurable:true,value:{ready:Promise.resolve()}});
 render(<PaletteApp/>);const toggle=await screen.findByRole('button',{name:'학교 업무 시스템'});
 const root=toggle.closest('.compact-school-launcher') as HTMLElement;
 const expected=launcherGeometry(modernRoseLauncherPosition(layout,{width:1440,height:900},true)!,{width:1440,height:900});
 expect(parseFloat(root.style.left)).toBeCloseTo(expected.left);expect(parseFloat(root.style.top)).toBeCloseTo(expected.top);
 expect(writeLayout).not.toHaveBeenCalled();
});

it('does not let a clean tool handoff veto the actual tool exit guard, while retaining widget editing and saving protection',async()=>{
 const layout=createDefaultDashboardLayout(),surface={profileKey:'quit-qa',layout,ownedWidgetIds:[],dockVisible:false,profiles:[]};
 let handoff:(value:boolean)=>void=()=>{},request:(id:string)=>void=()=>{};const answer=vi.fn(async()=>{});let complete:()=>void=()=>{};
 vi.stubGlobal('electronWorkExit',{ready:async()=>{},answer,onRequest:(listener:(id:string)=>void)=>{request=listener;return()=>{};},onRelease:()=>()=>{}});
 vi.stubGlobal('electronPalette',{readSettings:async()=>({version:1,dashboard:layout,dock:createDefaultDockLayout()}),readSurface:async()=>surface,readOnlineHealthRoom:async()=>({enabled:false,url:''}),onSurfaceChanged:()=>()=>{},onSettingsActive:(listener:(v:boolean)=>void)=>{handoff=listener;return()=>{};},setHitRegions:async()=>{},ready:async()=>{},setInteractive:async()=>{},beginEdit:async()=>{},finishEdit:()=>new Promise(resolve=>{complete=()=>resolve(surface);})});
 vi.stubGlobal('ResizeObserver',class {observe(){}disconnect(){}});vi.stubGlobal('requestAnimationFrame',(callback:FrameRequestCallback)=>setTimeout(()=>callback(0),0));Object.defineProperty(document,'fonts',{configurable:true,value:{ready:Promise.resolve()}});
 render(<PaletteApp/>);await screen.findByRole('button',{name:'위젯 편집'});
 await act(async()=>{handoff(true);});await act(async()=>{request('clean-tool');});await waitFor(()=>expect(answer).toHaveBeenCalledWith('clean-tool',true));
 // Complete the approved lease before exercising a different editing session.
 cleanup();answer.mockClear();render(<PaletteApp/>);fireEvent.click(await screen.findByRole('button',{name:'위젯 편집'}));await screen.findByRole('button',{name:'완료'});
 await act(async()=>{request('dirty-widget');});await waitFor(()=>expect(answer).toHaveBeenCalledWith('dirty-widget',false));
 expect(screen.getByRole('alert').textContent).toContain('저장하지 않았거나 처리 중인 작업');
 // A fresh mounted session starts a delayed save; completion must not be assumed.
 cleanup();answer.mockClear();render(<PaletteApp/>);fireEvent.click(await screen.findByRole('button',{name:'위젯 편집'}));fireEvent.click(await screen.findByRole('button',{name:'완료'}));await screen.findByText('저장 중…');
 await act(async()=>{request('saving-widget');});await waitFor(()=>expect(answer).toHaveBeenCalledWith('saving-widget',false));await act(async()=>complete());
});
