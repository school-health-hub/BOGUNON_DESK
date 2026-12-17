// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {CompactSchoolLauncher} from '../renderer/school-profile/CompactSchoolLauncher';
import {launcherGeometry,parseLauncherSettings} from '../school-launcher-position';
import {emptyAdmin} from '../admin-protocol';
import {shortcutState} from '../school-launcher';
import {parseDashboardLayoutValue} from '../../src/dashboard/storage';
import {createDefaultDashboardLayout} from '../../src/dashboard/layouts';

afterEach(()=>{cleanup();vi.unstubAllGlobals();});
const view=shortcutState(null,{...emptyAdmin(),systems:{portal:'https://gbe.eduptl.kr/',neis:'',edufine:''}},false);
const fixture=()=>({api:{load:async()=>({ok:true as const,data:view}),open:vi.fn(async()=>({ok:true as const,data:{status:'launched'}}))},onConfigure:vi.fn(async()=>{}),onPositionChange:vi.fn(async()=>{}),viewport:{width:900,height:680}});
it('starts collapsed, opens three systems and folds only after a successful launch',async()=>{
 const props=fixture();render(<CompactSchoolLauncher {...props}/>);
 expect(screen.queryByRole('button',{name:'업무포털'})).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'학교 업무 시스템'}));
 fireEvent.click(await screen.findByRole('button',{name:'업무포털'}));
 await waitFor(()=>expect(props.api.open).toHaveBeenCalledWith('portal',view.revision));
 await waitFor(()=>expect(screen.queryByRole('button',{name:'업무포털'})).toBeNull());
});
it('routes an unconfigured address to existing settings instead of opening a URL',async()=>{
 const props=fixture();render(<CompactSchoolLauncher {...props}/>);
 fireEvent.click(screen.getByRole('button',{name:'학교 업무 시스템'}));
 fireEvent.click(await screen.findByRole('button',{name:/나이스/}));
 await waitFor(()=>expect(props.onConfigure).toHaveBeenCalledOnce());
 expect(props.api.open).not.toHaveBeenCalled();
});
it('closes on Escape and outside input without saving position',async()=>{
 const props=fixture();render(<CompactSchoolLauncher {...props}/>);
 const toggle=screen.getByRole('button',{name:'학교 업무 시스템'});
 fireEvent.click(toggle);await screen.findByRole('button',{name:'업무포털'});
 fireEvent.keyDown(document,{key:'Escape'});
 expect(toggle.getAttribute('aria-expanded')).toBe('false');
 fireEvent.click(toggle);fireEvent.pointerDown(document.body);
 expect(toggle.getAttribute('aria-expanded')).toBe('false');
 expect(props.onPositionChange).not.toHaveBeenCalled();
});
it('keeps the popup within each viewport and flips above a bottom anchor',()=>{
 for(const viewport of [{width:900,height:680},{width:1440,height:835},{width:320,height:220}]){
  const g=launcherGeometry({x:1,y:1},viewport);
  expect(g.popup.left).toBeGreaterThanOrEqual(12);
  expect(g.popup.left+g.popup.width).toBeLessThanOrEqual(viewport.width-12);
  expect(g.popup.top+g.popup.height).toBeLessThanOrEqual(g.top);
 }
});
it('validates only bounded normalized positions without widening widget settings',()=>{
 expect(parseLauncherSettings({launcherPosition:{x:.5,y:1}})).toEqual({launcherPosition:{x:.5,y:1}});
 for(const value of [{launcherPosition:{x:NaN,y:0}},{launcherPosition:{x:2,y:0}},{url:'https://example.com'}])expect(parseLauncherSettings(value)).toBeNull();
});
it('round trips a launcher position while preserving all other widget data',()=>{
 const original=createDefaultDashboardLayout();
 const saved={...original,widgets:original.widgets.map(widget=>widget.type==='school-systems'?{...widget,settings:{launcherPosition:{x:.8,y:.2}}}:widget)};
 const restored=parseDashboardLayoutValue(JSON.parse(JSON.stringify(saved)));
 expect(restored?.widgets.find(widget=>widget.type==='school-systems')?.settings).toEqual({launcherPosition:{x:.8,y:.2}});
 expect(restored?.widgets.filter(widget=>widget.type!=='school-systems')).toEqual(original.widgets.filter(widget=>widget.type!=='school-systems'));
});
it('keeps canceled launches open and reports errors without success',async()=>{
 const props=fixture();props.api.open.mockResolvedValue({ok:true,data:{status:'canceled'}});
 render(<CompactSchoolLauncher {...props}/>);fireEvent.click(screen.getByRole('button',{name:'학교 업무 시스템'}));
 fireEvent.click(await screen.findByRole('button',{name:'업무포털'}));
 expect(await screen.findByText('열기를 취소했습니다.')).toBeDefined();
 expect(screen.getByRole('button',{name:'학교 업무 시스템'}).getAttribute('aria-expanded')).toBe('true');
});
it('preserves initial setup visibility and the existing environment revision contract',async()=>{
 const props=fixture();
 const current={...view,visibility:{...view.visibility,neis:false}};
 const environment=vi.fn(async()=>({ok:true as const,data:{...current,environment:'evpn' as const,revision:4}}));
 render(<CompactSchoolLauncher {...props} api={{...props.api,load:async()=>({ok:true,data:current}),environment}}/>);
 fireEvent.click(screen.getByRole('button',{name:'학교 업무 시스템'}));
 fireEvent.click(await screen.findByRole('button',{name:'외부 · eVPN'}));
 await waitFor(()=>expect(environment).toHaveBeenCalledWith('evpn',view.revision));
 expect(screen.queryByRole('button',{name:/나이스/})).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'업무포털'}));
 await waitFor(()=>expect(props.api.open).toHaveBeenCalledWith('portal',4));
});
it('saves a completed drag once and ignores late pointer events after cancellation',async()=>{
 class Pointer extends MouseEvent {readonly pointerId:number;constructor(type:string,init:MouseEventInit&{pointerId?:number}={}){super(type,init);this.pointerId=init.pointerId??1;}}
 vi.stubGlobal('PointerEvent',Pointer);
  const props=fixture();render(<CompactSchoolLauncher {...props}/>);
  const toggle=screen.getByRole('button',{name:'학교 업무 시스템'});
  fireEvent.pointerDown(toggle,{button:0,pointerId:1,clientX:20,clientY:20});
  fireEvent.pointerMove(toggle,{pointerId:1,clientX:200,clientY:100});
  fireEvent.keyDown(document,{key:'Escape'});
  fireEvent.pointerUp(toggle,{pointerId:1,clientX:200,clientY:100});
  expect(props.onPositionChange).not.toHaveBeenCalled();
  fireEvent.pointerDown(toggle,{button:0,pointerId:2,clientX:20,clientY:20});
  fireEvent.pointerMove(toggle,{pointerId:2,clientX:220,clientY:120});
  fireEvent.pointerUp(toggle,{pointerId:2,clientX:220,clientY:120});
  fireEvent.pointerUp(toggle,{pointerId:2,clientX:220,clientY:120});
  await waitFor(()=>expect(props.onPositionChange).toHaveBeenCalledOnce());
});
