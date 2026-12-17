import {starterGridMetrics} from '../renderer/palette/palette-ux-layout';
import {expect,it} from 'vitest';
import {createDefaultDashboardLayout} from '../../src/dashboard/layouts';
import {positionPaletteWidgetMenu,resizePaletteWidget,projectStarterWidgets,withPaletteGrid} from '../renderer/palette/palette-ux-layout';
import {getPaletteStarterGeometry,schoolSystemsWidget} from '../desktop-surface-protocol';

it('preserves launcher visibility, position and ownership metadata through grid resizing and arranging',()=>{
 const base=createDefaultDashboardLayout();
 const layout={...base,widgets:base.widgets.map(widget=>widget.type==='school-systems'?{...widget,visible:true,settings:{launcherPosition:{x:.4,y:.8}}}:widget)};
 const grid=layout.widgets.filter(widget=>widget.type!=='school-systems');
 const resized=resizePaletteWidget({...layout,widgets:grid},'widget-monthly-calendar',{w:4,h:5},12);
 const next=withPaletteGrid(layout,resized.widgets);
 expect(next.widgets).toHaveLength(layout.widgets.length);
 expect(next.widgets.find(widget=>widget.type==='school-systems')).toEqual(layout.widgets.find(widget=>widget.type==='school-systems'));
 expect(next.widgets.find(widget=>widget.type==='monthly-calendar')).toMatchObject({w:4,h:5});
});

it('removes the legacy wide bar offset in presentation without rewriting saved geometry',()=>{
 const original=createDefaultDashboardLayout().widgets.map(widget=>{
  if(widget.id===schoolSystemsWidget.id)return schoolSystemsWidget;
  const geometry=getPaletteStarterGeometry(widget.id);
  return geometry?{...widget,...geometry,y:geometry.y+2,visible:true}:{...widget,visible:false};
 });
 const snapshot=structuredClone(original);
 for(const [width,height] of [[1440,1032],[900,680]]){
  const projected=projectStarterWidgets(original,width,height);
  expect(projected.find(widget=>widget.type==='clock')?.y).toBe(0);
  const grid=projected.filter(widget=>widget.visible&&widget.type!=='school-systems');
  for(const widget of grid)expect(grid.filter(other=>other.id!==widget.id&&widget.x<other.x+other.w&&widget.x+widget.w>other.x&&widget.y<other.y+other.h&&widget.y+widget.h>other.y)).toEqual([]);
 }
 expect(original).toEqual(snapshot);
});

it('keeps the widget menu inside a small display work area',()=>{
  expect(positionPaletteWidgetMenu({x:760,y:620,width:180,height:70},{width:250,height:300},{width:980,height:700})).toEqual({left:498,top:388});
});

it.each([
  [150, 262],
  [500, 228],
])('keeps the Compact card controls exposed with the card at y=%i',(y,expectedTop)=>{
  const placement=positionPaletteWidgetMenu({x:32,y,width:130,height:100},{width:260,height:260},{width:410,height:720});
  expect(placement).toEqual({left:32,top:expectedTop});
});

it('changes a selected widget size without changing other saved widget geometry',()=>{
  const layout=createDefaultDashboardLayout();
  const before=layout.widgets.find(widget=>widget.id==='widget-monthly-calendar');
  const next=resizePaletteWidget(layout,'widget-monthly-calendar',{w:4,h:5},8);
  const after=next.widgets.find(widget=>widget.id==='widget-monthly-calendar');
  expect(before?.w).toBe(8);
  expect(after).toMatchObject({w:4,h:5});
  expect(next.widgets.filter(widget=>widget.id!=='widget-monthly-calendar')).toEqual(layout.widgets.filter(widget=>widget.id!=='widget-monthly-calendar'));
});
it('does not shrink a memo below its minimum height',()=>{
  const base=createDefaultDashboardLayout();
  const memo=base.widgets.find(widget=>widget.type==='quick-memo')!;
  const layout={...base,widgets:[{...memo,x:0,y:0,w:4,h:2,visible:true}]};
  expect(resizePaletteWidget(layout,memo.id,{w:4,h:1},8,true)).toBe(layout);
});

it('clamps an oversized memo and keeps it inside the grid at its bottom-right edge',()=>{
  const base=createDefaultDashboardLayout();
  const memo=base.widgets.find(widget=>widget.type==='quick-memo')!;
  const layout={...base,widgets:[{...memo,x:8,y:6,w:4,h:2,visible:true}]};
  const next=resizePaletteWidget(layout,memo.id,{w:8,h:5},8,true);
  expect(next.widgets[0]).toMatchObject({x:6,y:4,w:6,h:4});
});

it.each([420, 540, 728, 1040])('keeps the initial grid above the Dock at %i CSS pixels',height=>{
  const metrics=starterGridMetrics(height,true);
  expect(metrics.rowHeight).toBeGreaterThan(0);
  expect(56+metrics.contentHeight+2*metrics.margin).toBeLessThanOrEqual(height-96);
});
