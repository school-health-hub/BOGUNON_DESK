// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,fireEvent,waitFor} from '@testing-library/react';
import {useState} from 'react';
import {SurfaceDialog} from '../renderer/SurfaceDialog';
import {readFileSync} from 'node:fs';
import {DesktopSurfaceController} from '../main/desktop-surface-controller';
vi.mock('electron',()=>({}));
afterEach(()=>{cleanup();vi.restoreAllMocks();for(const el of document.body.children)(el as HTMLElement).inert=false;});
it('keeps modal content interactive while the background remains inert and restores its prior state',()=>{
 const root=document.createElement('div');document.body.append(root);
 const outside=document.createElement('button');outside.textContent='Dock';root.append(outside);outside.focus();
 const close=vi.fn();const view=render(<SurfaceDialog title="우리 보건실" onClose={close}><input aria-label="합성 입력"/><button>계정 연결</button></SurfaceDialog>,{container:root});
 const dialog=screen.getByRole('dialog',{name:'우리 보건실'});
 expect(root.inert).toBe(true);expect(dialog.closest('[inert]')).toBeNull();
 const input=screen.getByLabelText('합성 입력');fireEvent.change(input,{target:{value:'학교'}});expect((input as HTMLInputElement).value).toBe('학교');
 fireEvent.keyDown(document,{key:'Escape'});expect(close).toHaveBeenCalledOnce();
 view.unmount();expect(root.inert).toBe(false);root.remove();
});
it('focuses lazy workspace content without leaving focus in an inert background',async()=>{
 function Harness(){const[ready,setReady]=useState(false);return <><button onClick={()=>setReady(true)}>준비</button><SurfaceDialog title="우리 보건실" hideCloseButton initialFocus="[data-workspace] button" onClose={()=>{}}>{ready?<div data-workspace><button>보건 업무로</button></div>:<p>불러오는 중</p>}</SurfaceDialog></>;}
 const view=render(<Harness/>);const dialog=screen.getByRole('dialog',{name:'우리 보건실'});expect(document.activeElement).toBe(dialog);
 // Resolve the lazy branch without forcing focus on the modal's background.
 fireEvent.click(screen.getByText('준비'));await waitFor(()=>expect(document.activeElement).toBe(screen.getByRole('button',{name:'보건 업무로'})));view.unmount();
});
it('does not steal focus from another modal control when lazy content arrives',async()=>{
 const view=render(<SurfaceDialog title="우리 보건실" initialFocus="[data-workspace] button" onClose={()=>{}}><input aria-label="기존 입력"/></SurfaceDialog>);
 screen.getByLabelText('기존 입력').focus();
 view.rerender(<SurfaceDialog title="우리 보건실" initialFocus="[data-workspace] button" onClose={()=>{}}><input aria-label="기존 입력"/><div data-workspace><button>보건 업무로</button></div></SurfaceDialog>);
 await new Promise(r=>setTimeout(r,0));expect(document.activeElement).toBe(screen.getByLabelText('기존 입력'));
});
it('wires the single native shortcut end-to-end and prevents the initial-setup shadow modal',async()=>{
 const read=(p:string)=>readFileSync(p,'utf8');
 expect(read('electron-p0/palette-protocol.ts')).toContain("PaletteToolId='school-health-room'|");
 expect(read('electron-p0/main/desktop-surface-controller.ts')).toContain("paletteTools:readonly PaletteToolId[]=['school-health-room',");
 expect(read('electron-p0/preload/palette-preload.cts')).toContain("call<void>('p0:palette:open-tool',tool)");
 const palette=read('electron-p0/renderer/palette/PaletteApp.tsx');expect(palette).toContain("openTool('school-health-room')");expect(palette.indexOf('우리 보건실 열기')).toBeLessThan(palette.indexOf('일정 관리 열기'));
 const source=read('electron-p0/renderer/P0App.tsx');
 expect(source).toContain("suspended={workspaceOpen||");expect(source).not.toContain('<div inert={workspaceOpen}');
 // Evaluate the actual renderer predicate, rather than freezing its old spelling.
 const expression=source.match(/\bconst paletteToolOpen=([^;\r\n]+);/);
 expect(expression,'actual renderer readiness predicate must remain discoverable').not.toBeNull();
 const names=['paletteTool','officialCaptureOpen','workspaceOpen','inventoryOpen','newsletterOpen','officialDocumentOpen','purchaseOpen','recordOpen','taskRequest','active'];
 const evaluate=new Function(...names,`return (${expression![1]});`) as (...values:unknown[])=>boolean;
 const open=(tool:string,state:Record<string,unknown>={})=>{
  const defaults:Record<string,unknown>={paletteTool:tool,officialCaptureOpen:false,workspaceOpen:false,inventoryOpen:false,newsletterOpen:false,officialDocumentOpen:false,purchaseOpen:false,recordOpen:false,taskRequest:null,active:''};
  const values={...defaults,...state};return evaluate(...names.map(name=>values[name]));
 };
 for(const tool of ['school-health-room','inventory-local']){
  expect(open(tool)).toBe(false);
  expect(open(tool,{workspaceOpen:true})).toBe(true);
  expect(open(tool,{inventoryOpen:true})).toBe(true);
  expect(open(tool,{newsletterOpen:true})).toBe(false);
  // Closing both surfaces must release readiness; switching between them must not.
  expect(open(tool,{workspaceOpen:false,inventoryOpen:true})).toBe(true);
  expect(open(tool,{workspaceOpen:false,inventoryOpen:false})).toBe(false);
 }
 for(const [tool,flag] of [['official-capture','officialCaptureOpen'],['newsletter','newsletterOpen'],['official-document','officialDocumentOpen'],['purchase-helper','purchaseOpen'],['record-helper','recordOpen']]){
  expect(open(tool)).toBe(false);expect(open(tool,{[flag]:true})).toBe(true);
  expect(open(tool,{workspaceOpen:true,inventoryOpen:true})).toBe(false);
 }
 expect(open('local-tasks',{taskRequest:{}})).toBe(true);
 expect(open('work-folder',{active:'work-folder'})).toBe(true);
 // Exercise the actual Main startup guard while readiness is pending and resolves.
 for(const disposition of ['school-health-room','inventory-local','settings','other-tool','quitting','idle']){
  const hide=vi.fn();let ready!:()=>void;let quitting=false;
  const barrier=new Promise<void>(resolve=>{ready=resolve;});
  const controller=Object.assign(Object.create(DesktopSurfaceController.prototype),{
   ports:{quitting:()=>quitting,workspace:{hide}},reconcile:async()=>{},
   waitUntilReady:()=>barrier,toolHandoff:null,settingsHandoff:null,
  });
  const activation=controller.activatePalette();await Promise.resolve();
  expect(hide,'workspace must remain visible before readiness').not.toHaveBeenCalled();
  if(disposition==='settings')controller.settingsHandoff={};
  else if(disposition==='quitting')quitting=true;
  else if(disposition!=='idle')controller.toolHandoff={tool:disposition==='other-tool'?'official-document':disposition};
  ready();await activation;
  expect(hide).toHaveBeenCalledTimes(disposition==='idle'?1:0);
 }
 expect(source).toContain('overlayClassName="school-workspace-surface"');
 expect(source).not.toContain('<div className="s05-overlay"');
});
