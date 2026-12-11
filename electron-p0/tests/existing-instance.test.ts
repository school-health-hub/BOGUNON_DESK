import {expect,it,vi} from 'vitest';
import {activateExistingInstance,createInstanceActivationQueue} from '../main/existing-instance';
function fixture(palette=true,visible=false,onboarding=true){
 const window={isDestroyed:()=>false,isVisible:()=>visible,isMinimized:()=>false,restore:vi.fn(),show:vi.fn(),focus:vi.fn()};
 const ports={window,quitting:()=>false,onboardingComplete:()=>onboarding,paletteMode:()=>palette,restorePalette:vi.fn(async()=>{})};
 return {window,ports};
}
it('restores only Desktop Surface on a hidden Palette re-launch',async()=>{
 const {ports,window}=fixture();await activateExistingInstance(ports);
 expect(ports.restorePalette).toHaveBeenCalledOnce();expect(window.show).not.toHaveBeenCalled();expect(window.focus).not.toHaveBeenCalled();
});
it('keeps an open tool/settings screen and only focuses that existing window',async()=>{
 const {ports,window}=fixture(true,true);await activateExistingInstance(ports);
 expect(window.focus).toHaveBeenCalledOnce();expect(window.show).not.toHaveBeenCalled();expect(ports.restorePalette).not.toHaveBeenCalled();
});
it('does not open a hidden/minimized Home in Palette mode',async()=>{
 const {ports,window}=fixture();window.isMinimized=()=>true;await activateExistingInstance(ports);
 expect(window.restore).not.toHaveBeenCalled();expect(window.show).not.toHaveBeenCalled();expect(ports.restorePalette).toHaveBeenCalledOnce();
});
it.each([[false,true],[true,false]])('preserves an explicit window mode or onboarding (%s,%s)',async(palette,onboarding)=>{
 const {ports,window}=fixture(palette,false,onboarding);window.isMinimized=()=>true;await activateExistingInstance(ports);
 expect(window.restore).toHaveBeenCalledOnce();expect(window.show).toHaveBeenCalledOnce();expect(window.focus).toHaveBeenCalledOnce();expect(ports.restorePalette).not.toHaveBeenCalled();
});
it('does not revive a quitting or destroyed instance',async()=>{
 for(const destroyed of [true,false]){const {ports,window}=fixture();window.isDestroyed=()=>destroyed;ports.quitting=()=>!destroyed;await activateExistingInstance(ports);expect(window.show).not.toHaveBeenCalled();expect(ports.restorePalette).not.toHaveBeenCalled();}
});
it('coalesces requests received before async startup and serializes later requests',async()=>{
 const onError=vi.fn(),queue=createInstanceActivationQueue(onError);
 queue.request();queue.request();
 let finish!:()=>void;const activate=vi.fn(()=>new Promise<void>(resolve=>{finish=resolve;}));
 queue.ready(activate);expect(activate).toHaveBeenCalledOnce();queue.request();queue.request();expect(activate).toHaveBeenCalledOnce();
 finish();await new Promise(resolve=>setTimeout(resolve,0));expect(activate).toHaveBeenCalledTimes(2);finish();await new Promise(resolve=>setTimeout(resolve,0));expect(onError).not.toHaveBeenCalled();
});
it('reports activation failure without showing or resetting Home',async()=>{
 const error=vi.fn(),queue=createInstanceActivationQueue(error);queue.ready(async()=>{throw Error('synthetic');});queue.request();await new Promise(resolve=>setTimeout(resolve,0));expect(error).toHaveBeenCalledOnce();
});
