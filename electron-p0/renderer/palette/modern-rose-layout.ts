import {getModernRoseStarterGeometry,schoolSystemsWidget,paletteStarterWidgetIds} from '../../desktop-surface-protocol';
import type {DashboardLayout} from '../../../src/dashboard/types';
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
export function modernRoseGridMetrics(height:number,dockVisible:boolean,rows:number){
 const margin=height<640?8:height<760?12:16,top=height>=840?74:60;
 const available=Math.max(1,height-top-(dockVisible?96:24));
 const rowHeight=Math.max(1,Math.min(42,Math.floor((available-(rows+1)*margin)/rows)));
 return {rowHeight,margin,contentHeight:rows*rowHeight+(rows+1)*margin,top};
}
export const modernRoseGridWidth=(width:number)=>Math.max(1,Math.min(1050,width-32));
