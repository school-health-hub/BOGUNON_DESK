// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import type {ReactNode} from 'react';
import type {DashboardLayout} from '../../src/dashboard/types';
import {createDefaultDashboardLayout} from '../../src/dashboard/layouts';
import {createDefaultDockLayout} from '../../src/dock/storage';
import {getPaletteStarterGeometry} from '../desktop-surface-protocol';
import {PaletteApp} from '../renderer/palette/PaletteApp';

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
