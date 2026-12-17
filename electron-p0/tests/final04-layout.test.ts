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
it('projects the untouched large starter without saving it and retains all saved custom geometry',()=>{
 const widgets=starter(),saved=structuredClone(widgets);
 // The approved responsive projection is presentation-only, not a write to saved layout.
 for(const [width,height] of [[1440,900],[1920,1080]]){
  const projected=projectStarterWidgets(widgets,width,height);
  expect(projected.find(w=>w.id==='widget-monthly-calendar')).toMatchObject({x:4,y:2,w:5,h:7});
  expect(projected.find(w=>w.id==='widget-clock')).toMatchObject({x:9,y:0,w:3,h:2});
  expect(projected.find(w=>w.id==='widget-today-summary')).toMatchObject({x:4,y:0,w:5,h:2});
  expect(projected.find(w=>w.id==='widget-today-tasks')).toMatchObject({x:9,y:2,w:3,h:4});
  expect(projected.map(w=>w.id)).toEqual(saved.map(w=>w.id));
  const withoutGeometry=({x:_x,y:_y,w:_w,h:_h,...rest}:typeof widgets[number])=>rest;
  expect(projected.map(withoutGeometry)).toEqual(saved.map(withoutGeometry));
  expect(widgets).toEqual(saved);
 }
 const custom=widgets.map(w=>w.id==='widget-clock'?{...w,x:0}:w);
 expect(projectStarterWidgets(custom,768,720)).toBe(custom);
 expect(projectStarterWidgets(custom,1440,900)).toBe(custom);
});
