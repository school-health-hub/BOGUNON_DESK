import {getPaletteStarterGeometry,paletteStarterWidgetIds,schoolSystemsWidget} from '../../desktop-surface-protocol';
import {widgetRegistry} from '../../../src/dashboard/widgetRegistry';
import type {DashboardLayout,WidgetSize} from '../../../src/dashboard/types';

type Rect=Readonly<{x:number;y:number;width:number;height:number}>;
type Viewport=Readonly<{width:number;height:number}>;

/** Grid edits must retain the independent launcher and its per-monitor settings. */
export function withPaletteGrid(layout:DashboardLayout,widgets:DashboardLayout['widgets']):DashboardLayout {
 const byId=new Map(widgets.map(widget=>[widget.id,widget]));
 return {...layout,widgets:layout.widgets.map(widget=>widget.type==='school-systems'?widget:byId.get(widget.id)??widget)};
}

export function positionPaletteWidgetMenu(card:Rect,menu:Readonly<{width:number;height:number}>,viewport:Viewport):Readonly<{left:number;top:number}>{
  const margin=12;
  const right=card.x+card.width+margin;
  const left=card.x-menu.width-margin;
  const bottom=card.y+card.height+margin;
  const top=card.y-menu.height-margin;
  const maxLeft=Math.max(margin,viewport.width-menu.width-margin);
  const maxTop=Math.max(margin,viewport.height-menu.height-margin);
  const cardTop=Math.max(margin,Math.min(card.y,maxTop));
  if(right<=maxLeft)return {left:right,top:cardTop};
  if(left>=margin)return {left,top:cardTop};

  // Narrow views may have no side wide enough. Keep the card's drag and
  // settings controls exposed by placing the menu above or below the card.
  const alignedLeft=Math.max(margin,Math.min(card.x,maxLeft));
  if(bottom<=maxTop)return {left:alignedLeft,top:bottom};
  if(top>=margin)return {left:alignedLeft,top};
  return {left:alignedLeft,top:maxTop};
}

export function resizePaletteWidget(layout:DashboardLayout,widgetId:string,size:WidgetSize,maxRows:number,preventCollision=false):DashboardLayout{
  let changed=false;
  const widgets=layout.widgets.map(widget=>{
    if(widget.id!==widgetId)return widget;
    const definition=widgetRegistry[widget.type];
    const w=Math.max(definition.minW,Math.min(definition.maxW??12,size.w));
    const h=Math.max(definition.minH,Math.min(definition.maxH??maxRows,size.h,maxRows));
    const x=Math.max(0,Math.min(12-w,widget.x));
    const y=Math.max(0,Math.min(maxRows-h,widget.y));
    changed=w!==widget.w||h!==widget.h||x!==widget.x||y!==widget.y;
    return changed?{...widget,x,y,w,h}:widget;
  });
  if(preventCollision&&changed){const target=widgets.find(widget=>widget.id===widgetId)!;if(widgets.some(other=>other.id!==target.id&&other.visible&&target.x<other.x+other.w&&target.x+target.w>other.x&&target.y<other.y+other.h&&target.y+target.h>other.y))return layout;}
  return changed?{...layout,widgets}:layout;
}

export function visibleStarterLayout(widgets:DashboardLayout['widgets']):boolean {
  const visible=widgets.filter(widget=>widget.visible);
  const shortcuts=visible.find(widget=>widget.id===schoolSystemsWidget.id);
  if(shortcuts&&(shortcuts.x!==0||shortcuts.y!==0||shortcuts.w!==12||shortcuts.h!==2))return false;
  return [0,shortcuts?.h??0].some(offset=>visible.length===paletteStarterWidgetIds.length+Number(!!shortcuts)&&visible.every(widget=>{
    if(widget.id===schoolSystemsWidget.id)return true;
    const geometry=getPaletteStarterGeometry(widget.id);
    if(widget.id==='widget-monthly-calendar'&&widget.x===4&&widget.y===2+offset&&widget.w===5&&widget.h===5)return true;
    return geometry&&widget.x===geometry.x&&widget.y===geometry.y+offset&&widget.w===geometry.w&&widget.h===geometry.h;
  }));
}

/** Project into the current work-area viewport without rewriting stored geometry. */
export function fitPaletteWidgets(widgets:DashboardLayout['widgets'],maxRows:number):DashboardLayout['widgets']{
 return widgets.map(widget=>!widget.visible?widget:{...widget,h:Math.min(widget.h,maxRows),x:Math.max(0,Math.min(12-widget.w,widget.x)),y:Math.max(0,Math.min(maxRows-Math.min(widget.h,maxRows),widget.y))});
}
export function starterGridMetrics(height:number,dockVisible:boolean,rows=10,additionalTop=0){
 const margin=height<640?8:12;
 // Native Palette bounds are already monitor workArea DIP coordinates.
 // Reserve top controls, Dock, container padding, and the bottom resize handle.
 const available=Math.max(1,height-72-additionalTop-(dockVisible?112:24));
 const rowHeight=Math.max(1,Math.min(72,Math.floor((available-(rows+1)*margin)/rows)));
 return {rowHeight,margin,contentHeight:rows*rowHeight+(rows+1)*margin};
}

/** Only the unedited starter is projected. Persisted custom geometry is never rewritten. */
export function projectStarterWidgets(widgets:DashboardLayout['widgets'],width:number,height:number):DashboardLayout['widgets']{
 if(!visibleStarterLayout(widgets))return widgets;
 const compact:Record<string,{x:number;y:number;w:number;h:number}>={
  'widget-monthly-calendar':{x:0,y:0,w:7,h:9},
  'widget-clock':{x:7,y:0,w:5,h:2},
  'widget-today-summary':{x:7,y:2,w:5,h:3},
  'widget-today-tasks':{x:7,y:5,w:5,h:4},
 };
 return widgets.map(widget=>{
  const desktop:Record<string,{x:number;y:number;w:number;h:number}>={
   'widget-monthly-calendar':{x:4,y:2,w:5,h:7},
   'widget-clock':{x:9,y:0,w:3,h:2},
   'widget-today-summary':{x:4,y:0,w:5,h:2},
   'widget-today-tasks':{x:9,y:2,w:3,h:4},
  };
  const geometry=width>=1100&&height>=840?desktop[widget.id]:compact[widget.id];
  return geometry?{...widget,...geometry}:widget;
 });
}
