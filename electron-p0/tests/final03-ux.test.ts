import {getPaletteStarterGeometry} from '../desktop-surface-protocol';
import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {fitPaletteWidgets,starterGridMetrics,resizePaletteWidget} from '../renderer/palette/palette-ux-layout';
import {createDefaultDashboardLayout} from '../../src/dashboard/layouts';
import {formatCalendarTimestamp} from '../renderer/local-calendar/calendarPresentation';
it('projects an oversized widget into workArea without mutating its stored geometry and bounds explicit resizes',()=>{
 const layout=createDefaultDashboardLayout(),original=structuredClone(layout);
 const projected=fitPaletteWidgets(layout.widgets.map(row=>({...row,visible:true,y:30,h:20})),10);
 for(const row of projected){expect(row.y+row.h).toBeLessThanOrEqual(10);expect(row.x+row.w).toBeLessThanOrEqual(12);}
 expect(layout).toEqual(original);
 const resized=resizePaletteWidget(layout,'widget-monthly-calendar',{w:12,h:40},10).widgets.find(row=>row.id==='widget-monthly-calendar')!;
 expect(resized.y+resized.h).toBeLessThanOrEqual(10);
 for(const height of [680,800,900]){const metrics=starterGridMetrics(height,true,10);expect(72+metrics.contentHeight+112).toBeLessThanOrEqual(height);}
});
it('formats audit timestamps without exposing raw ISO while leaving source values intact',()=>{
 const value='2026-12-07T03:00:00.000Z',copy=value;
 expect(formatCalendarTimestamp(value)).not.toContain(value);expect(formatCalendarTimestamp(value)).not.toContain('T03:00');expect(value).toBe(copy);
 expect(formatCalendarTimestamp('invalid')).toBe('시각 확인 필요');
});
it('keeps transparent desktop overlays scoped and installs critical transparent CSS before scripts',()=>{
 const css=readFileSync('electron-p0/renderer/palette/palette.css','utf8'),html=readFileSync('electron-p0/renderer/palette/index.html','utf8');
 expect(css).toMatch(/body\.desktop-palette-root\.electron-soft-rose \.rose-overlay\s*\{[^}]*background:transparent!important/);
 expect(html.indexOf('background:transparent!important')).toBeLessThan(html.indexOf('<script'));
 const source=readFileSync('electron-p0/renderer/palette/PaletteApp.tsx','utf8');
 expect(source).toContain('document.fonts.ready');expect(source).toContain('window.electronPalette.ready()');
});

it('does not push adjacent widgets off the work area when a requested expansion has no room',()=>{
 const base=createDefaultDashboardLayout();
 const layout={...base,widgets:base.widgets.map(widget=>{const starter=getPaletteStarterGeometry(widget.id);return starter?{...widget,...starter,visible:true}:{...widget,visible:false};})};
 expect(resizePaletteWidget(layout,'widget-monthly-calendar',{w:6,h:9},10,true)).toBe(layout);
 const smaller=resizePaletteWidget(layout,'widget-monthly-calendar',{w:6,h:7},10,true);
 expect(smaller.widgets.find(widget=>widget.id==='widget-monthly-calendar')?.h).toBe(7);
 expect(smaller.widgets.filter(widget=>widget.id!=='widget-monthly-calendar')).toEqual(layout.widgets.filter(widget=>widget.id!=='widget-monthly-calendar'));
});
