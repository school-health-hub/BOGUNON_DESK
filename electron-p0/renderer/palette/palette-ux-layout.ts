import {getPaletteStarterGeometry,paletteStarterWidgetIds} from '../../desktop-surface-protocol';
import {widgetRegistry} from '../../../src/dashboard/widgetRegistry';
import type {DashboardLayout,WidgetSize} from '../../../src/dashboard/types';

type Rect=Readonly<{x:number;y:number;width:number;height:number}>;
type Viewport=Readonly<{width:number;height:number}>;

export function positionPaletteWidgetMenu(card:Rect,menu:Readonly<{width:number;height:number}>,viewport:Viewport):Readonly<{left:number;top:number}>{
  const margin=12;
  const right=card.x+card.width+margin;
  const left=right+menu.width+margin<=viewport.width?right:card.x-menu.width-margin;
  return {
    left:Math.max(margin,Math.min(left,viewport.width-menu.width-margin)),
    top:Math.max(margin,Math.min(card.y,viewport.height-menu.height-margin)),
  };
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
  return visible.length===paletteStarterWidgetIds.length&&visible.every(widget=>{
    const geometry=getPaletteStarterGeometry(widget.id);
    if(widget.id==='widget-monthly-calendar'&&widget.x===4&&widget.y===2&&widget.w===5&&widget.h===5)return true;
    return geometry&&widget.x===geometry.x&&widget.y===geometry.y&&widget.w===geometry.w&&widget.h===geometry.h;
  });
}

/** Project into the current work-area viewport without rewriting stored geometry. */
export function fitPaletteWidgets(widgets:DashboardLayout['widgets'],maxRows:number):DashboardLayout['widgets']{
 return widgets.map(widget=>!widget.visible?widget:{...widget,h:Math.min(widget.h,maxRows),x:Math.max(0,Math.min(12-widget.w,widget.x)),y:Math.max(0,Math.min(maxRows-Math.min(widget.h,maxRows),widget.y))});
}
export function starterGridMetrics(height:number,dockVisible:boolean,rows=10){
 const margin=height<640?8:12;
 // Native Palette bounds are already monitor workArea DIP coordinates.
 // Reserve top controls, Dock, container padding, and the bottom resize handle.
 const available=Math.max(1,height-72-(dockVisible?112:24));
 const rowHeight=Math.max(1,Math.min(72,Math.floor((available-(rows+1)*margin)/rows)));
 return {rowHeight,margin,contentHeight:rows*rowHeight+(rows+1)*margin};
}
