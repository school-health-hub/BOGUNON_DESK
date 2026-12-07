import {expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {createPaletteFailureGate,DesktopPaletteLifecycle,desktopPaletteOptions} from '../main/desktop-palette';
import {clipPaletteRegions} from '../main/desktop-surface-controller';

it('creates a transparent frameless non-taskbar palette without WorkerW attachment',()=>{
  expect(desktopPaletteOptions({x:-1920,y:0,width:1920,height:1040})).toMatchObject({x:-1920,y:0,width:1920,height:1040,transparent:true,frame:false,skipTaskbar:true,alwaysOnTop:false,show:false});
});

it('keeps the Palette canvas and inherited Workspace material fully transparent',()=>{
  const stylesheet=readFileSync('electron-p0/renderer/palette/palette.css','utf8');
  expect(stylesheet).toMatch(/body\.desktop-palette-root\s+\.desktop-palette\.workspace-shell[^{}]*\{[^{}]*background\s*:\s*transparent\s*!important/);
  expect(stylesheet).toMatch(/body\.desktop-palette-root\s+\.desktop-palette\.workspace-shell::before\s*,\s*body\.desktop-palette-root\s+\.desktop-palette\.workspace-shell::after[^{}]*\{[^{}]*content\s*:\s*none\s*!important/);
});

it('clicks through empty space and enables input only for declared regions',()=>{
  const setIgnoreMouseEvents=vi.fn();
  const window={isDestroyed:()=>false,isVisible:()=>false,showInactive:vi.fn(),hide:vi.fn(),destroy:vi.fn(),setIgnoreMouseEvents};
  const lifecycle=new DesktopPaletteLifecycle(window);
  lifecycle.nativeReady();lifecycle.rendererReady();lifecycle.show();
  lifecycle.setInteractive(true);
  lifecycle.setInteractive(false);
  expect(setIgnoreMouseEvents.mock.calls).toEqual([[true,{forward:true}],[false],[true,{forward:true}]]);
});

it('clips partially visible hit regions and ignores fully off-screen widgets',()=>{
  expect(clipPaletteRegions([{x:-10,y:5,width:30,height:20},{x:0,y:120,width:20,height:20}],{width:100,height:100})).toEqual([{x:0,y:5,width:20,height:20}]);
});

it('injects one Palette creation failure only for an explicit QA profile',()=>{
  const gate=createPaletteFailureGate({qa:true,value:'once'});
  expect(gate.consume()).toBe(true);
  expect(gate.consume()).toBe(false);
  expect(createPaletteFailureGate({qa:false,value:'once'}).consume()).toBe(false);
  expect(createPaletteFailureGate({qa:true,value:'1'}).consume()).toBe(false);
});

it('does not expose the native window until both compositor readiness and renderer paint acknowledgement',()=>{
 let visible=false;
 const window={isDestroyed:()=>false,isVisible:()=>visible,showInactive:vi.fn(()=>{visible=true}),hide:vi.fn(()=>{visible=false}),destroy:vi.fn(),setIgnoreMouseEvents:vi.fn()};
 const lifecycle=new DesktopPaletteLifecycle(window);lifecycle.show();lifecycle.nativeReady();
 expect(window.showInactive).not.toHaveBeenCalled();expect(lifecycle.isReady()).toBe(false);
 lifecycle.rendererReady();expect(window.showInactive).toHaveBeenCalledOnce();expect(lifecycle.isReady()).toBe(true);
 lifecycle.rendererReady();lifecycle.show();expect(window.showInactive).toHaveBeenCalledOnce();
 lifecycle.hide();lifecycle.show();expect(window.showInactive).toHaveBeenCalledTimes(2);
 lifecycle.beginQuit();lifecycle.show();expect(window.showInactive).toHaveBeenCalledTimes(2);
});
