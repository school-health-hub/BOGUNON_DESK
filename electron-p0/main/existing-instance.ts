type ExistingWindow=Readonly<{isDestroyed:()=>boolean;isVisible:()=>boolean;isMinimized:()=>boolean;restore:()=>void;show:()=>void;focus:()=>void}>;
/** Re-launch is not a Home command. Preserve the current screen and saved mode. */
export async function activateExistingInstance(ports:Readonly<{window:ExistingWindow;quitting:()=>boolean;onboardingComplete:()=>boolean;paletteMode:()=>boolean;restorePalette:()=>Promise<void>}>):Promise<void>{
 if(ports.quitting()||ports.window.isDestroyed())return;
 if(!ports.onboardingComplete()||!ports.paletteMode()){
  if(ports.window.isMinimized())ports.window.restore();
  ports.window.show();ports.window.focus();return;
 }
 if(ports.window.isVisible()){
  if(ports.window.isMinimized())ports.window.restore();
  ports.window.focus();return;
 }
 await ports.restorePalette();
}

/** Install the single-instance listener before async stores/Renderer startup. */
export function createInstanceActivationQueue(onError:()=>void){
 let activate:(()=>Promise<void>)|undefined,pending=false,running=false;
 const drain=()=>{
  if(!activate||running)return;
  running=true;
  void activate().catch(onError).finally(()=>{running=false;if(pending){pending=false;drain();}});
 };
 return {
  request(){if(!activate||running){pending=true;return;}drain();},
  ready(handler:()=>Promise<void>){activate=handler;if(pending){pending=false;drain();}}
 };
}
