import {expect,it} from 'vitest';
import {createDefaultDashboardLayout} from '../../src/dashboard/layouts';
import {parseDashboardLayoutValue} from '../../src/dashboard/storage';
import {mergeRenderedGridLayout} from '../../src/dashboard/deskGeometry';
import {modernRoseStarterGeometry,schoolSystemsWidget} from '../desktop-surface-protocol';
import {launcherGeometry} from '../school-launcher-position';
import {reconcileDesktopProfiles,applyPaletteStarter} from '../main/desktop-surface-domain';
import {isModernRoseStarter,projectModernRoseStarter,modernRoseGridMetrics,modernRoseGridWidth,modernRoseLauncherPosition} from '../renderer/palette/modern-rose-layout';
import type {DashboardLayout} from '../../src/dashboard/types';
const displays=[{id:1,label:'QA',primary:true,workArea:{x:0,y:0,width:1440,height:900},scaleFactor:1}];
const create=()=>reconcileDesktopProfiles({version:2 as const,mode:'palette' as const,profiles:{},dockProfileKey:null},displays,createDefaultDashboardLayout(),'2026-12-14T00:00:00.000Z');
it('expands the Modern Rose grid beyond the former 1050 DIP ceiling',()=>expect(modernRoseGridWidth(1440)).toBe(1408));
it('seeds a C profile once with existing registry sizes and parses without resetting',()=>{const r=create(),p=r.displayProfiles.get(1)!;const layout=parseDashboardLayoutValue(p.layout)!;expect(layout.gridProfile).toBe('modern-rose-c');expect(isModernRoseStarter(layout)).toBe(true);for(const [id,g]of Object.entries(modernRoseStarterGeometry))expect(layout.widgets.find(w=>w.id===id)).toMatchObject({...g,y:g.y+2});expect(layout.widgets.find(w=>w.id===schoolSystemsWidget.id)).toMatchObject(schoolSystemsWidget);expect(parseDashboardLayoutValue(JSON.parse(JSON.stringify(layout)))).toEqual(layout);});
it('leaves old profiles and their stored geometry intact during reconcile',()=>{const first=create(),key=first.displayProfiles.get(1)!.profileKey,old=createDefaultDashboardLayout();const document={...first.document,profiles:{...first.document.profiles,[key]:{...first.document.profiles[key],layout:old}}};const before=structuredClone(document);const next=reconcileDesktopProfiles(document,displays,old,'2026-12-14T01:00:00.000Z');expect(next.document.profiles[key].layout).toEqual(before.profiles[key].layout);expect(document).toEqual(before);expect(projectModernRoseStarter(old)).toBe(old.widgets);});
it('retains C density after a deliberate edit and round-trip, with no custom projection',()=>{const layout=parseDashboardLayoutValue(create().displayProfiles.get(1)!.layout)!;const projected=projectModernRoseStarter(layout),before=structuredClone(layout);const rendered=projected.filter(w=>w.visible&&w.type!=='school-systems');const next=mergeRenderedGridLayout(layout,projected,rendered.map(w=>({i:w.id,x:w.type==='clock'?0:w.x,y:w.y,w:w.w,h:w.h})));expect(next.gridProfile).toBe('modern-rose-c');expect(next.widgets.find(w=>w.type==='clock')?.x).toBe(0);expect(isModernRoseStarter(next)).toBe(false);expect(projectModernRoseStarter(next)).toBe(next.widgets);expect(parseDashboardLayoutValue(JSON.parse(JSON.stringify(next)))).toEqual(next);expect(layout).toEqual(before);});
it('an explicit reset preserves appearance and does not run automatically',()=>{const r=create(),key=r.displayProfiles.get(1)!.profileKey;const original=structuredClone(r.document);const reset=applyPaletteStarter(r.document,key,'2026-12-14T01:00:00.000Z');expect((reset.profiles[key].layout as DashboardLayout).gridProfile).toBe('modern-rose-c');expect((reset.profiles[key].layout as DashboardLayout).appearance).toEqual((original.profiles[key].layout as DashboardLayout).appearance);expect(r.document).toEqual(original);});
it.each([[1440,900],[1024,720],[980,700],[960,640]])('keeps C cards in a %ix%i logical work-area without rewriting source',(width,height)=>{const layout=parseDashboardLayoutValue(create().displayProfiles.get(1)!.layout)!;const before=structuredClone(layout),widgets=projectModernRoseStarter(layout).filter(w=>w.visible&&w.type!=='school-systems');const rows=Math.max(...widgets.map(w=>w.y+w.h)),m=modernRoseGridMetrics(height,true,rows),gw=modernRoseGridWidth(width),pitch=(gw-m.margin)/12;for(const w of widgets){const right=m.margin+(w.x+w.w)*pitch-m.margin,bottom=m.top+m.margin+w.y*(m.rowHeight+m.margin)+w.h*m.rowHeight+(w.h-1)*m.margin;expect(right).toBeLessThanOrEqual(gw);expect(bottom).toBeLessThanOrEqual(height-96);}expect(layout).toEqual(before);});
it.each([[1920,1080],[1440,900],[1280,720],[1024,720],[960,640],[900,680]])('aligns the default launcher with the C group in %ix%i logical pixels without saving',(width,height)=>{
 const layout=parseDashboardLayoutValue(create().displayProfiles.get(1)!.layout)!;const before=structuredClone(layout),viewport={width,height};
 const position=modernRoseLauncherPosition(layout,viewport,true);expect(position).toBeDefined();
 const actual=launcherGeometry(position!,viewport),widgets=projectModernRoseStarter(layout).filter(w=>w.visible&&w.type!=='school-systems');
 const rows=Math.max(...widgets.map(w=>w.y+w.h)),m=modernRoseGridMetrics(height,true,rows),gridWidth=modernRoseGridWidth(width);
 const firstLeft=width-gridWidth-16+m.margin+Math.min(...widgets.map(w=>w.x))*(gridWidth-m.margin)/12;
 const firstTop=m.top+m.margin+Math.min(...widgets.map(w=>w.y))*(m.rowHeight+m.margin);
 expect(actual.left).toBeCloseTo(firstLeft);expect(actual.top+40+12).toBeCloseTo(firstTop);
 expect(actual.left+196).toBeLessThanOrEqual(width-12);expect(layout).toEqual(before);
});
it('preserves saved launcher positions, including zero, until an explicit default reset',()=>{
 const r=create(),key=r.displayProfiles.get(1)!.profileKey;const layout=parseDashboardLayoutValue(r.document.profiles[key].layout)!;
 for(const position of [{x:0,y:0},{x:.3,y:.6}]){
  const custom={...layout,widgets:layout.widgets.map(w=>w.type==='school-systems'?{...w,settings:{launcherPosition:position}}:w)};
  expect(modernRoseLauncherPosition(custom,{width:1440,height:900},true)).toEqual(position);
  const document={...r.document,profiles:{...r.document.profiles,[key]:{...r.document.profiles[key],layout:custom}}},before=structuredClone(document);
  const reset=applyPaletteStarter(document,key,'2026-12-12T00:00:00.000Z');
  expect(modernRoseLauncherPosition(reset.profiles[key].layout as DashboardLayout,{width:1440,height:900},true)).not.toEqual(position);
  expect(document).toEqual(before);
 }
 expect(modernRoseLauncherPosition(createDefaultDashboardLayout(),{width:1440,height:900},true)).toBeUndefined();
});
