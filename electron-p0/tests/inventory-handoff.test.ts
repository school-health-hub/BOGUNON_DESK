import {expect,it,vi} from 'vitest';
import {DesktopSurfaceController} from '../main/desktop-surface-controller';
vi.mock('electron',()=>({}));

it.each(['inventory-local','school-health-room','settings','idle'])('respects %s when Palette readiness completes after a Dock click',async kind=>{
 const hide=vi.fn();
 const controller=Object.assign(Object.create(DesktopSurfaceController.prototype),{
  ports:{quitting:()=>false,workspace:{hide}},
  reconcile:async()=>{},
  waitUntilReady:async()=>{
   await Promise.resolve();
   if(kind==='settings')controller.settingsHandoff={};
   else if(kind!=='idle')controller.toolHandoff={tool:kind};
  },
 });
 await controller.activatePalette();
 expect(hide).toHaveBeenCalledTimes(kind==='idle'?1:0);
});
