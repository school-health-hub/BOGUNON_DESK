import {createHash} from 'node:crypto';
import {getPaletteStarterGeometry,getModernRoseStarterGeometry,paletteStarterWidgetIds,schoolSystemsWidget} from '../desktop-surface-protocol.js';
import type {DesktopSurfaceDocument,DesktopSurfaceProfile,MonitorIdentity} from '../desktop-surface-protocol.js';

export type DisplaySnapshot=Readonly<{id:number;label:string;primary:boolean;workArea:Readonly<{x:number;y:number;width:number;height:number}>;scaleFactor:number}>;
export type ConnectedProfile=Readonly<{profileKey:string;ownedWidgetIds:readonly string[];layout:unknown|null;dockVisible:boolean}>;
export type ReconciledDesktopProfiles=Readonly<{document:DesktopSurfaceDocument;displayProfiles:ReadonlyMap<number,ConnectedProfile>} >;
type LayoutWidget=Readonly<{id:string;type:string;x:number;y:number;w:number;h:number;visible:boolean}>;

const newPaletteWidget=(id:string):LayoutWidget|undefined=>id===schoolSystemsWidget.id?schoolSystemsWidget:id==='widget-newsletter-shortcut'?{id,type:'newsletter-shortcut',x:0,y:15,w:3,h:2,visible:false}:undefined;

const record=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const layoutWidgets=(layout:unknown):readonly LayoutWidget[]=>{
  if(!record(layout)||!Array.isArray(layout.widgets))return [];
  return layout.widgets.filter((widget):widget is LayoutWidget=>record(widget)&&typeof widget.id==='string'&&typeof widget.type==='string'&&typeof widget.x==='number'&&typeof widget.y==='number'&&typeof widget.w==='number'&&typeof widget.h==='number'&&typeof widget.visible==='boolean');
};
function placeSchoolSystems(layout:unknown,widget:LayoutWidget=schoolSystemsWidget):unknown{
  if(!record(layout)||!Array.isArray(layout.widgets))return layout;
  const widgets:unknown[]=layout.widgets;
  const occupied=layoutWidgets(layout).filter(item=>item.id!==widget.id&&item.visible);
  const put=(slot:LayoutWidget)=>({...layout,widgets:[...widgets.filter(item=>!record(item)||item.id!==widget.id),slot]});
  const free=(slot:LayoutWidget)=>slot.y+slot.h<=40&&!occupied.some(item=>
    slot.x<item.x+item.w&&slot.x+slot.w>item.x&&slot.y<item.y+item.h&&slot.y+slot.h>item.y);
  if(free(widget))return put(widget);
  for(let y=0;y<=40-widget.h;y++)for(const w of [...new Set([widget.w,6])]){
    for(let x=0;x<=12-w;x++){
      const slot={...widget,x,y,w};
      if(free(slot))return put(slot);
    }
  }
  return layout;
}
const withVisibility=(layout:unknown,visibleIds:ReadonlySet<string>):unknown=>{
  if(!record(layout)||!Array.isArray(layout.widgets))return layout;
  return {...layout,widgets:layout.widgets.map(widget=>record(widget)&&typeof widget.id==='string'?{...widget,visible:visibleIds.has(widget.id)}:widget)};
};
const maskVisibility=(layout:unknown,ownedIds:ReadonlySet<string>):unknown=>{
  if(!record(layout)||!Array.isArray(layout.widgets))return layout;
  return {...layout,widgets:layout.widgets.map(widget=>record(widget)&&typeof widget.id==='string'&&typeof widget.visible==='boolean'?{...widget,visible:widget.visible&&ownedIds.has(widget.id)}:widget)};
};
const starterWidgetIds=(layout:unknown):readonly string[]=>{
  const available=new Set(layoutWidgets(layout).map(widget=>widget.id));
  return paletteStarterWidgetIds.filter(id=>available.has(id));
};
const starterLayout=(layout:unknown):unknown=>{
  if(!record(layout)||!Array.isArray(layout.widgets))return layout;
  return {...layout,gridProfile:'modern-rose-c',widgets:layout.widgets.map(widget=>{
    if(!record(widget)||typeof widget.id!=='string')return widget;
    const geometry=getModernRoseStarterGeometry(widget.id);
    return geometry?{...widget,...geometry,visible:true}:{...widget,visible:false};
  })};
};
const fingerprint=(display:DisplaySnapshot)=>`${display.label.normalize('NFKC').trim().toLowerCase()}|${display.workArea.width}x${display.workArea.height}|${display.scaleFactor}`;
const profileKey=(identity:string,displayId:number)=>`monitor:${createHash('sha256').update(`${identity}|${displayId}`).digest('hex').slice(0,20)}`;
const identity=(display:DisplaySnapshot):MonitorIdentity=>({fingerprint:fingerprint(display),label:display.label,lastDisplayId:display.id,workArea:{...display.workArea},scaleFactor:display.scaleFactor});
const profile=(display:DisplaySnapshot,layout:unknown|null,ownedWidgetIds:readonly string[],updatedAt:string):DesktopSurfaceProfile=>({visible:true,layout,dormant:false,ownedWidgetIds:[...ownedWidgetIds],monitor:identity(display),updatedAt});

export function reconcileDesktopProfiles(document:DesktopSurfaceDocument,displays:readonly DisplaySnapshot[],baseLayout:unknown|null,updatedAt:string):ReconciledDesktopProfiles{
  const profiles:Record<string,DesktopSurfaceProfile>=Object.fromEntries(Object.entries(document.profiles).map(([key,value])=>[key,{...value,dormant:true}]));
  const used=new Set<string>(),mapping=new Map<number,ConnectedProfile>();
  const primary=displays.find(display=>display.primary)??displays[0];
  const newDesktop=Object.keys(document.profiles).length===0;
  const initialWidgetIds=starterWidgetIds(baseLayout);
  for(const display of displays){
    const candidates=Object.entries(profiles).filter(([key,value])=>!used.has(key)&&value.monitor.fingerprint===fingerprint(display));
    const exact=Object.entries(profiles).find(([key,value])=>!used.has(key)&&value.monitor.lastDisplayId===display.id),matched=exact??(candidates.length===1?candidates[0]:undefined);
    const key=matched?.[0]??profileKey(fingerprint(display),display.id);
    const existing=matched?.[1];
    const initialize=newDesktop&&display.id===primary?.id;
    const owned=existing?.ownedWidgetIds??(initialize?initialWidgetIds:[]);
    const sourceLayout=initialize?starterLayout(baseLayout):baseLayout;
    let next=existing?{...existing,dormant:false,monitor:identity(display)}:profile(display,maskVisibility(sourceLayout,new Set(owned)),owned,updatedAt);
    if(display.id===primary?.id&&layoutWidgets(next.layout).length>0&&
      !Object.values(document.profiles).some(item=>item.ownedWidgetIds.includes(schoolSystemsWidget.id))){
      let useLayout=next.layout;
      if(initialize&&record(useLayout)&&Array.isArray(useLayout.widgets)){
        useLayout={...useLayout,widgets:useLayout.widgets.map(widget=>record(widget)&&widget.visible===true?{...widget,y:Number(widget.y)+schoolSystemsWidget.h}:widget)};
      }
      const placed=placeSchoolSystems(useLayout);
      if(placed!==useLayout)next={...next,layout:placed,ownedWidgetIds:[...owned,schoolSystemsWidget.id],updatedAt};
    }
    profiles[key]=next;used.add(key);
    mapping.set(display.id,{profileKey:key,ownedWidgetIds:[...next.ownedWidgetIds],layout:next.layout,dockVisible:false});
  }
  const connectedKeys=[...mapping.values()].map(value=>value.profileKey),primaryKey=primary?mapping.get(primary.id)?.profileKey:undefined;
  const dock=selectDockProfile({preferredProfileKey:document.dockProfileKey,connectedProfileKeys:connectedKeys,primaryProfileKey:primaryKey??connectedKeys[0]??null});
  for(const [id,value] of mapping)mapping.set(id,{...value,dockVisible:value.profileKey===dock.activeProfileKey});
  return{document:{...document,profiles,dockProfileKey:dock.preferredProfileKey??dock.activeProfileKey},displayProfiles:mapping};
}

export function moveWidgetOwnership(document:DesktopSurfaceDocument,widgetId:string,targetProfileKey:string,updatedAt:string):DesktopSurfaceDocument{
  if(!document.profiles[targetProfileKey])throw new Error('Unknown target monitor profile');
  const seedLayout=Object.values(document.profiles).find(value=>value.ownedWidgetIds.includes(widgetId)&&value.layout!==null)?.layout??Object.values(document.profiles).find(value=>value.layout!==null)?.layout??null;
  const profiles:Record<string,DesktopSurfaceProfile>={};
  for(const [key,value] of Object.entries(document.profiles)){
    const owned=value.ownedWidgetIds.filter(id=>id!==widgetId);
    const nextOwned=key===targetProfileKey?[...owned,widgetId]:owned;
    let sourceLayout=key===targetProfileKey&&value.layout===null?seedLayout:value.layout;
    if(key===targetProfileKey&&record(sourceLayout)&&Array.isArray(sourceLayout.widgets)&&!sourceLayout.widgets.some(widget=>record(widget)&&widget.id===widgetId)){
      const added=newPaletteWidget(widgetId)??layoutWidgets(seedLayout).find(widget=>widget.id===widgetId);
      if(added)sourceLayout={...sourceLayout,widgets:[...sourceLayout.widgets,added]};
    }
    if(key===targetProfileKey&&widgetId==='widget-monthly-calendar'&&record(sourceLayout)&&Array.isArray(sourceLayout.widgets)){
      const previouslyOwned=Object.values(document.profiles).some(profileValue=>profileValue.ownedWidgetIds.includes(widgetId));
      if(!previouslyOwned)sourceLayout={...sourceLayout,widgets:sourceLayout.widgets.map(widget=>record(widget)&&widget.id===widgetId?{...widget,w:4,h:5}:widget)};
    }
    if(key===targetProfileKey&&widgetId===schoolSystemsWidget.id){
      const saved=layoutWidgets(value.layout).find(widget=>widget.id===widgetId)??
        layoutWidgets(seedLayout).find(widget=>widget.id===widgetId)??schoolSystemsWidget;
      const placed=placeSchoolSystems(sourceLayout,{...saved,visible:true});
      if(placed===sourceLayout)throw new Error('No free school systems widget slot');
      sourceLayout=placed;
    }
    const widgets=layoutWidgets(sourceLayout),visible=new Set(widgets.filter(widget=>widget.visible&&widget.id!==widgetId).map(widget=>widget.id));
    if(key===targetProfileKey)visible.add(widgetId);
    profiles[key]={...value,ownedWidgetIds:nextOwned,layout:withVisibility(sourceLayout,visible),updatedAt:key===targetProfileKey||owned.length!==value.ownedWidgetIds.length?updatedAt:value.updatedAt};
  }
  return{...document,profiles};
}

export function setWidgetVisible(document:DesktopSurfaceDocument,profileKeyValue:string,widgetId:string,visible:boolean,updatedAt:string):DesktopSurfaceDocument{
  const current=document.profiles[profileKeyValue];if(!current)throw new Error('Unknown monitor profile');
  if(!current.ownedWidgetIds.includes(widgetId))throw new Error('Widget is not owned by this monitor');
  if(!record(current.layout)||!Array.isArray(current.layout.widgets))return document;
  let layout:unknown={...current.layout,widgets:current.layout.widgets.map(widget=>record(widget)&&widget.id===widgetId?{...widget,visible}:widget)};
  if(widgetId===schoolSystemsWidget.id&&visible){
    const saved=layoutWidgets(layout).find(widget=>widget.id===widgetId)??schoolSystemsWidget;
    const placed=placeSchoolSystems(layout,saved);
    if(placed===layout)throw new Error('No free school systems widget slot');
    layout=placed;
  }
  return{...document,profiles:{...document.profiles,[profileKeyValue]:{...current,layout,updatedAt}}};
}

export function writeProfileLayout(document:DesktopSurfaceDocument,profileKeyValue:string,layout:unknown,updatedAt:string):DesktopSurfaceDocument{
  const current=document.profiles[profileKeyValue];if(!current)throw new Error('Unknown monitor profile');
  const hasOwner=Object.values(document.profiles).some(profileValue=>profileValue.ownedWidgetIds.length>0);
  const initialize=document.dockProfileKey===profileKeyValue&&!hasOwner&&Object.values(document.profiles).every(value=>value.layout===null);
  let owned=initialize?starterWidgetIds(layout):current.ownedWidgetIds;
  let sourceLayout=initialize?starterLayout(layout):layout;
  if(initialize&&record(sourceLayout)&&Array.isArray(sourceLayout.widgets)&&layoutWidgets(layout).some(widget=>widget.id===schoolSystemsWidget.id)){
    const shifted={...sourceLayout,widgets:sourceLayout.widgets.map(widget=>record(widget)&&widget.visible===true?{...widget,y:Number(widget.y)+schoolSystemsWidget.h}:widget)};
    sourceLayout=placeSchoolSystems(shifted);
    owned=[...owned,schoolSystemsWidget.id];
  }
  return{...document,profiles:{...document.profiles,[profileKeyValue]:{...current,ownedWidgetIds:owned,layout:maskVisibility(sourceLayout,new Set(owned)),updatedAt}}};
}

export function applyPaletteStarter(document:DesktopSurfaceDocument,key:string,updatedAt:string):DesktopSurfaceDocument {
  const current=document.profiles[key];
  if(!current)throw new Error('Unknown monitor profile');
  const ids=starterWidgetIds(current.layout);
  if(ids.length!==paletteStarterWidgetIds.length)throw new Error('Starter widgets unavailable');
  let next=document;
  for(const id of ids){
    if(!next.profiles[key]?.ownedWidgetIds.includes(id))next=moveWidgetOwnership(next,id,key,updatedAt);
  }
  const layout=starterLayout(current.layout);
  if(!record(layout)||!Array.isArray(layout.widgets))throw new Error('Starter layout unavailable');
  const widgets=layout.widgets.map(widget=>{
    if(!record(widget)||typeof widget.id!=='string'||!getPaletteStarterGeometry(widget.id))return widget;
    const owner=Object.values(document.profiles).find(value=>value.ownedWidgetIds.includes(String(widget.id)));
    const previous=owner?.layout;
    if(!record(previous)||!Array.isArray(previous.widgets))return widget;
    const saved=previous.widgets.find(value=>record(value)&&value.id===widget.id);
    return record(saved)?{...widget,settings:saved.settings}:widget;
  });
  let nextLayout:unknown={...layout,widgets};
  const shortcuts=layoutWidgets(current.layout).find(widget=>widget.id===schoolSystemsWidget.id&&widget.visible);
  if(shortcuts&&current.ownedWidgetIds.includes(shortcuts.id)){
    const shifted=widgets.map(widget=>record(widget)&&widget.visible===true?{...widget,y:Number(widget.y)+schoolSystemsWidget.h}:widget);
    nextLayout=placeSchoolSystems({...layout,widgets:shifted});
  }
  return writeProfileLayout(next,key,nextLayout,updatedAt);
}

export function selectDockProfile(input:Readonly<{preferredProfileKey:string|null;connectedProfileKeys:readonly string[];primaryProfileKey:string|null}>):Readonly<{activeProfileKey:string|null;preferredProfileKey:string|null}>{
  const active=input.preferredProfileKey&&input.connectedProfileKeys.includes(input.preferredProfileKey)?input.preferredProfileKey:input.primaryProfileKey&&input.connectedProfileKeys.includes(input.primaryProfileKey)?input.primaryProfileKey:input.connectedProfileKeys[0]??null;
  return{activeProfileKey:active,preferredProfileKey:input.preferredProfileKey};
}

export function projectLayoutInsideWorkArea<T extends LayoutWidget>(widgets:readonly T[],input:Readonly<{maxRows:number;dockRows:number}>):readonly T[]{
  const available=Math.max(1,input.maxRows-input.dockRows);
  return widgets.map(widget=>({...widget,x:Math.max(0,Math.min(12-widget.w,widget.x)),y:Math.max(0,Math.min(available-widget.h,widget.y))}));
}
