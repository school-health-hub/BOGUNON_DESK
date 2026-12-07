import {it,expect} from 'vitest';
import {createDefaultDashboardLayout} from '../../src/dashboard/layouts';
import {getPaletteStarterGeometry} from '../desktop-surface-protocol';
import {projectStarterWidgets,starterGridMetrics} from '../renderer/palette/palette-ux-layout';
const starter=()=>createDefaultDashboardLayout().widgets.map(w=>{const g=getPaletteStarterGeometry(w.id);return g?{...w,...g,visible:true}:{...w,visible:false};});
it('projects the untouched starter into the actual narrow board without overlap or mutation',()=>{
 for(const [width,height]of [[768,720],[675,680],[1024,720],[1440,900]]){
  const widgets=starter(),copy=structuredClone(widgets),rows=projectStarterWidgets(widgets,width,height).filter(w=>w.visible);
  expect(widgets).toEqual(copy);
  for(const a of rows){expect(a.x+a.w).toBeLessThanOrEqual(12);expect(a.y+a.h).toBeLessThanOrEqual(10);
   for(const b of rows)if(a.id!==b.id)expect(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y).toBe(false);
  }
  const m=starterGridMetrics(height,true,10);expect(58+m.contentHeight+112).toBeLessThanOrEqual(height);
 }
});
it('retains large starter geometry and all saved custom geometry',()=>{
 const widgets=starter();expect(projectStarterWidgets(widgets,1440,900)).toBe(widgets);
 const custom=widgets.map(w=>w.id==='widget-clock'?{...w,x:0}:w);
 expect(projectStarterWidgets(custom,768,720)).toBe(custom);
});
