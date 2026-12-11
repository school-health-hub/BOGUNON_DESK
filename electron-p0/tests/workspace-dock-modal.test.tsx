// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,fireEvent,waitFor} from '@testing-library/react';
import {useState} from 'react';
import {SurfaceDialog} from '../renderer/SurfaceDialog';
import {readFileSync} from 'node:fs';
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
it('wires the single native shortcut end-to-end and prevents the initial-setup shadow modal',()=>{
 const read=(p:string)=>readFileSync(p,'utf8');
 expect(read('electron-p0/palette-protocol.ts')).toContain("PaletteToolId='school-health-room'|");
 expect(read('electron-p0/main/desktop-surface-controller.ts')).toContain("paletteTools:readonly PaletteToolId[]=['school-health-room',");
 expect(read('electron-p0/preload/palette-preload.cts')).toContain("call<void>('p0:palette:open-tool',tool)");
 const palette=read('electron-p0/renderer/palette/PaletteApp.tsx');expect(palette).toContain("openTool('school-health-room')");expect(palette.indexOf('우리 보건실 열기')).toBeLessThan(palette.indexOf('일정 관리 열기'));
 const source=read('electron-p0/renderer/P0App.tsx');
 expect(source).toContain("suspended={workspaceOpen||");expect(source).not.toContain('<div inert={workspaceOpen}');
 expect(source).toContain("paletteTool==='school-health-room'?workspaceOpen:");
 expect(source).toContain('overlayClassName="school-workspace-surface"');
 expect(source).not.toContain('<div className="s05-overlay"');
});
