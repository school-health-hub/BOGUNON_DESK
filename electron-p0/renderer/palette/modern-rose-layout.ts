import {getModernRoseStarterGeometry,schoolSystemsWidget,paletteStarterWidgetIds} from '../../desktop-surface-protocol';
import type {DashboardLayout} from '../../../src/dashboard/types';
import {launcherPositionAt,launcherSize,parseLauncherSettings} from '../../school-launcher-position';
/** Exact C default only: never reinterpret a custom profile or legacy default as a new preset. */
export function isModernRoseStarter(layout:DashboardLayout):boolean{
 if(layout.gridProfile!=='modern-rose-c')return false;
 const visible=layout.widgets.filter(w=>w.visible&&w.type!=='school-systems');
 if(visible.length!==paletteStarterWidgetIds.length)return false;
 return [0,schoolSystemsWidget.h].some(offset=>visible.every(w=>{const expected=getModernRoseStarterGeometry(w.id);return expected&&w.type===w.id.slice(7)&&w.x===expected.x&&w.y===expected.y+offset&&w.w===expected.w&&w.h===expected.h;}));
}
export function projectModernRoseStarter(layout:DashboardLayout):DashboardLayout['widgets']{
 if(!isModernRoseStarter(layout))return layout.widgets;
 return layout.widgets.map(w=>{const geometry=w.visible?getModernRoseStarterGeometry(w.id):undefined;return geometry?{...w,...geometry}:w;});
}
export function modernRoseGridMetrics(height:number,dockVisible:boolean,rows:number,minimumTop=0){
 const margin=height<640?8:height<760?12:16,top=Math.max(minimumTop,height>=840?74:60);
 const available=Math.max(1,height-top-(dockVisible?96:24));
 const rowHeight=Math.max(1,Math.min(42,Math.floor((available-(rows+1)*margin)/rows)));
 return {rowHeight,margin,contentHeight:rows*rowHeight+(rows+1)*margin,top};
}
export const modernRoseGridWidth=(width:number)=>Math.max(1,width-32);

/** View-only default. Explicitly saved positions always win, even {x:0,y:0}. */
export function modernRoseLauncherPosition(layout:DashboardLayout,viewport:Readonly<{width:number;height:number}>,dockVisible:boolean,rendered=projectModernRoseStarter(layout)){
 const school=layout.widgets.find(w=>w.type==='school-systems'&&w.visible);
 const saved=parseLauncherSettings(school?.settings)?.launcherPosition;
 if(saved)return saved;
 if(!school||layout.gridProfile!=='modern-rose-c')return undefined;
 const widgets=rendered.filter(w=>w.visible&&w.type!=='school-systems');
 if(!widgets.length)return undefined;
 const rows=Math.max(...widgets.map(w=>w.y+w.h));
 const metrics=modernRoseGridMetrics(viewport.height,dockVisible,rows),width=modernRoseGridWidth(viewport.width);
 // Match the right-aligned workspace (16px edge) and RGL container margin.
 const left=viewport.width-width-16+metrics.margin+Math.min(...widgets.map(w=>w.x))*(width-metrics.margin)/12;
 const top=metrics.top+metrics.margin+Math.min(...widgets.map(w=>w.y))*(metrics.rowHeight+metrics.margin)-launcherSize.height-12;
 return launcherPositionAt(left,top,viewport);
}
